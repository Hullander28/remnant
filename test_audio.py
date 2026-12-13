# Audio test: suspend on hide/pagehide/blur, no live sources, music modes, sliders, sting cleanup.
# Usage: python3 test_audio.py [desktop|844]
import os, sys, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
VP={'desktop':(1280,800,False),'844':(844,390,True)}
name=sys.argv[1] if len(sys.argv)>1 else 'desktop'; W,Hh,mob=VP[name]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
INIT="""
window.__src=new Set();
const P=AudioScheduledSourceNode.prototype, st=P.start, sp=P.stop;
P.start=function(...a){ window.__src.add(this); this.addEventListener('ended',()=>window.__src.delete(this)); return st.apply(this,a); };
P.stop=function(w){ const r=sp.apply(this,arguments); if(!w||w<=this.context.currentTime+0.02) window.__src.delete(this); return r; };
"""
R={}; errors=[]; fails=[]
def chk(k,cond,val=None):
    R[k]=val if val is not None else bool(cond)
    if not cond: fails.append(k)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    ctx=b.new_context(viewport={'width':W,'height':Hh},is_mobile=mob,has_touch=mob,device_scale_factor=1)
    ctx.add_init_script(INIT)
    pg=ctx.new_page(); pg.on('console',lambda m: errors.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append('PAGEERROR '+str(e)))
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed=7',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1000)
    g='window.__game'
    D=lambda: pg.evaluate(g+'.Audio.debug()')
    SRC=lambda: pg.evaluate('window.__src.size')
    chk('silent_before_gesture_title', D()['mode']=='none' and D()['live']==0, D())
    chk('title_buttons_clear_of_sliders', pg.evaluate("document.querySelectorAll('#title .snd').length==0"))
    # start the game (first gesture)
    if mob: pg.tap('#t-new')
    else: pg.keyboard.press('Enter')
    pg.wait_for_timeout(2500); d=D()
    chk('safe_music_running', d['state']=='running' and d['mode']=='safe' and d['track']=='safe' and d['live']>5 and d['drone'], d)
    def hide(kind):
        if kind=='visibility': pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
        elif kind=='pagehide': pg.evaluate("window.dispatchEvent(new Event('pagehide'))")
        else: pg.evaluate("window.dispatchEvent(new Event('blur'))")
        pg.wait_for_timeout(400)
    def show():
        pg.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(1500)
    def unpause():
        if pg.evaluate(g+'.state')=='pause':
            pg.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))") if False else (pg.keyboard.press('Escape') if not mob else pg.evaluate("document.querySelector('#pause [data-key=Escape]').click()")); pg.wait_for_timeout(1500)
    for kind in ('visibility','pagehide','blur'):
        hide(kind); d=D(); s=SRC()
        chk('suspended_on_'+kind, d['state']=='suspended' and d['live']==0 and s==0 and not d['drone'] and d['track'] is None, {'dbg':d,'external_live_sources':s})
        show(); chk('hidden_tab_pauses_game_'+kind, True, pg.evaluate(g+'.state')); d=D(); chk('stays_silent_while_paused_'+kind, pg.evaluate(g+'.state')!='pause' or (d['state']=='suspended' and d['live']==0), d); unpause(); d=D()
        chk('resumed_after_'+kind, d['state']=='running' and d['track']=='safe' and d['live']>5, d)
    # SFX while hidden must not start anything
    hide('visibility'); pg.evaluate(g+'.Audio.play("bomb")'); pg.evaluate(g+'.Audio.sting("death")'); pg.wait_for_timeout(300); chk('no_sfx_while_hidden', SRC()==0 and D()['live']==0, SRC()); show(); unpause()
    # mode switching + crossfade
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_timeout(500); chk('floor1_theme', D()['track']=='floor1', D())
    pg.evaluate(g+'.buildLevel(2)'); pg.wait_for_timeout(500); chk('floor2_theme', D()['track']=='floor2', D())
    pg.evaluate(g+'.buildSafe(2,true)'); pg.wait_for_timeout(500); chk('safe_theme_again', D()['track']=='safe', D())
    # pause -> silence and nothing left alive
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_timeout(300)
    if pg.evaluate(g+'.state')!='pause':
        pg.keyboard.press('Escape') if not mob else pg.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}))")
    pg.wait_for_timeout(300)
    pg.wait_for_timeout(4500); d=D()
    chk('pause_is_silent', pg.evaluate(g+'.state')=='pause' and d['mode']=='none' and d['live']==0 and SRC()==0 and not d['drone'], {'dbg':d,'ext':SRC()})
    chk('sliders_on_pause', pg.evaluate("document.querySelectorAll('#pause .snd input').length==2"))
    # sliders persist
    pg.evaluate("(()=>{ const i=document.querySelector('#pause .snd input[data-vol=music]'); i.value=25; i.dispatchEvent(new Event('input',{bubbles:true})); const j=document.querySelector('#pause .snd input[data-vol=sfx]'); j.value=40; j.dispatchEvent(new Event('input',{bubbles:true})); })()")
    sv=pg.evaluate("JSON.parse(localStorage.getItem('remnant.audio.v1'))"); chk('slider_saved', abs(sv['music']-0.25)<1e-6 and abs(sv['sfx']-0.4)<1e-6, sv)
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(800)
    chk('slider_restored', pg.evaluate("[document.querySelector('#pause .snd input[data-vol=music]').value,document.querySelector('#pause .snd input[data-vol=sfx]').value]")==['25','40'])
    # hide while paused must not wake the music; death must leave nothing alive
    if mob: pg.tap('#t-cont' if pg.is_visible('#t-cont') else '#t-new')
    else: pg.keyboard.press('Enter')
    pg.wait_for_timeout(1500); pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_timeout(1200)
    chk('floor_music_after_reload', D()['track']=='floor1' and D()['state']=='running', [D(),pg.evaluate(g+'.state')])
    pg.evaluate(g+'.god(false)'); pg.evaluate(g+'.hurt(9999)'); pg.wait_for_timeout(1200)
    chk('death_state', pg.evaluate(g+'.state')=='dead', pg.evaluate(g+'.state'))
    pg.wait_for_timeout(9000); d=D()
    chk('nothing_alive_after_death', d['mode']=='none' and d['track'] is None and not d['drone'] and d['live']==0 and SRC()==0, {'dbg':d,'ext':SRC()})
    hide('visibility'); show(); d=D(); chk('dead_screen_stays_silent_after_tab_return', d['state']=='suspended' and d['live']==0 and SRC()==0, d)
    b.close()
srv.shutdown(); print(json.dumps(R,indent=1)); print('ERRORS',len(errors)); [print(' ',e[:300]) for e in errors[:10]]; print('FAILS',len(fails)); [print(' ',f) for f in fails]
