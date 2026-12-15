# GD-6 pause menu: RESUME / RESTART FLOOR / QUIT TO TITLE. usage: python3 test_gd6.py [desktop|844]
import sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
W,H,MOB={'desktop':(1280,800,False),'844':(844,390,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; fails=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:360],flush=True)
    if not ok: fails.append(name)
g='window.__game'
def ev(pg,x): return pg.evaluate(x)
def st(pg): return ev(pg,g+'.state')
def pui(pg): return ev(pg,g+'.pui')
def hs(pg): return ev(pg,g+'.hs')
def key(pg,k,w=250):
    pg.keyboard.press(k)
    try: pg.wait_for_function(g+'.edgeN===0',timeout=8000)
    except Exception: pass
    pg.wait_for_timeout(w)
def pad(pg,c,w=250):
    ev(pg,g+".press('"+c+"')")
    try: pg.wait_for_function(g+'.edgeN===0',timeout=8000)
    except Exception: pass
    pg.wait_for_timeout(w)
def closelv(pg):
    for _ in range(6):
        if st(pg)=='levelup': ev(pg,g+'.closeLevel()'); pg.wait_for_timeout(300)
def tap(pg,sel):
    b=pg.evaluate("(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})('"+sel+"')")
    if MOB: pg.touchscreen.tap(b[0],b[1])
    else: pg.mouse.click(b[0],b[1])
    try: pg.wait_for_function(g+'.edgeN===0',timeout=8000)
    except Exception: pass
    pg.wait_for_timeout(350)
def boxes(pg,sel): return pg.evaluate("(s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null).map(e=>{const r=e.getBoundingClientRect();return [e.id,Math.round(r.width),Math.round(r.height),Math.round(r.top),Math.round(r.bottom)]}))('"+sel+"')")
KEYS=['gold','xp','lvl','pts','potions','bombs','w','a','bag','kills','fc']
def same(a,b): return {k:(a[k],b[k]) for k in KEYS if a[k]!=b[k]}
def mutate(pg,h0):
    ev(pg,g+".setH({gold:"+str(h0['gold']+500)+",potions:0,bombs:0,hp:15,en:5})"); ev(pg,g+".giveBag({kind:'armor',rarity:'rare',name:'Junk',val:3,lvl:1,aff:[]})")
    ev(pg,g+'.xp(5)'); pg.wait_for_timeout(300)
    ev(pg,g+".setH({weapon:{name:'Grave Saw',kind:'weapon',rarity:'epic',val:99,lvl:3,aff:[]}})"); closelv(pg)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def newpage(q):
        ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
        pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&{q}',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
        return pg
    pg=newpage('seed=777&nocut')
    ev(pg,g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); ev(pg,g+'.god(true)'); pg.wait_for_timeout(800)
    # --- safe house: restart hidden, default focus RESUME, ENTER resumes
    key(pg,'Escape',500); u=pui(pg)
    chk('pause_opens_safe', st(pg)=='pause' and u['paused'] and u['acts'], u)
    chk('safehouse_restart_hidden', u['rst'] is False, u)
    chk('default_focus_resume', u['sel']==['pa-res'], u)
    if MOB: bb=boxes(pg,'#pause .pa'); chk('actions_ge_44_safe', bb and min(x[2] for x in bb)>=44 and len(bb)==2, bb)
    pg.screenshot(path=ROOT+f'/shots/features/gd6_pause_safe_{SIZE}.png')
    key(pg,'Enter',400); chk('enter_resumes', st(pg)=='play' and not pui(pg)['paused'], st(pg))
    # --- floor 1 restart via keyboard
    ev(pg,g+'.buildLevel(1)'); pg.wait_for_function(g+".floor===1&&!"+g+".inSafe",timeout=60000); pg.wait_for_timeout(800)
    h0=hs(pg); n0=ev(pg,g+'.floor'); calls=[]; geo=[]; tex=[]; aud=[]
    key(pg,'Escape',500); u=pui(pg)
    chk('floor_pause_shows_three', u['rst'] and u['acts'] and u['snapN']==1, u)
    if MOB:
        bb=boxes(pg,'#pause .pa'); chk('actions_ge_44_floor', len(bb)==3 and min(x[2] for x in bb)>=44, bb)
        pb=boxes(pg,'#pause .ub')+boxes(pg,'#pause .snd input'); tb=ev(pg,"(()=>{const r=document.querySelector('#pause .tbox').getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})()")
        chk('pause_fits_screen_gd6', max(x[4] for x in pb)<=H+1 and tb[1]<=H+1, [tb,pb])
    pg.screenshot(path=ROOT+f'/shots/features/gd6_pause_{SIZE}.png')
    key(pg,'Escape',400); chk('esc_resumes', st(pg)=='play')
    for i in range(5):
        mutate(pg,h0); pg.wait_for_timeout(200)
        h1=hs(pg); chk(f'mutated_{i}', h1['gold']==h0['gold']+500 and h1['potions']==0, h1) if i==0 else None
        key(pg,'Escape',400)
        key(pg,'ArrowRight'); chk(f'nav_to_restart_{i}', pui(pg)['sel']==['pa-rst'], pui(pg))
        key(pg,'Enter'); u=pui(pg); chk(f'confirm_shown_default_no_{i}', u['conf']=='restart' and u['sel']==['pc-no'] and u['confVis'], u)
        if i==0:
            pg.screenshot(path=ROOT+f'/shots/features/gd6_confirm_{SIZE}.png')
            key(pg,'Enter'); chk('no_cancels', pui(pg)['conf'] is None and pui(pg)['paused'] and st(pg)=='pause')
            key(pg,'ArrowRight'); key(pg,'Enter'); key(pg,'Escape'); chk('esc_in_confirm_cancels', pui(pg)['conf'] is None and st(pg)=='pause', pui(pg))
            key(pg,'Enter'); 
        key(pg,'ArrowLeft'); chk(f'yes_focus_{i}', pui(pg)['sel']==['pc-yes'])
        key(pg,'Enter',1200); closelv(pg)
        h2=hs(pg); chk(f'restored_{i}', st(pg)=='play' and not same(h0,h2) and h2['hp']<=h0['hp']+0.5 and ev(pg,g+'.floor')==n0 and not ev(pg,g+'.inSafe'), [same(h0,h2),h2['hp'],h0['hp'],st(pg)])
        pg.wait_for_timeout(900); ri=ev(pg,g+'.rinfo'); calls.append(ri['calls']); geo.append(ri['geo']); tex.append(ri['tex']); aud.append(ev(pg,g+'.audN'))
    chk('no_growth_after_5_restarts', max(geo)-min(geo)<=40 and max(tex)-min(tex)<=4 and max(calls)<=min(calls)*1.25+20, {'calls':calls,'geo':geo,'tex':tex,'aud':aud})
    chk('audio_nodes_not_growing', max(aud)-min(aud)<=25, aud)
    chk('audio_mode_floor_music', ev(pg,g+'.audMode') not in ('none',), ev(pg,g+'.audMode'))
    # --- pad flow: Start pause, D-pad, A; B resumes
    pad(pg,'Pad9',400); chk('pad_start_pauses', st(pg)=='pause')
    pad(pg,'Pad1',300); chk('pad_B_resumes', st(pg)=='play')
    mutate(pg,h0); pad(pg,'Pad9',400); pad(pg,'Pad15'); chk('pad_dpad_right', pui(pg)['sel']==['pa-rst'], pui(pg)); pad(pg,'Pad0'); pad(pg,'Pad14'); pad(pg,'Pad0',1200); closelv(pg)
    chk('pad_restart_works', st(pg)=='play' and not same(h0,hs(pg)), same(h0,hs(pg)))
    # --- pointer / touch path
    mutate(pg,h0); key(pg,'Escape',500); tap(pg,'#pa-rst'); chk('tap_restart_confirm', pui(pg)['conf']=='restart', pui(pg)); tap(pg,'#pc-no'); chk('tap_no', pui(pg)['conf'] is None and st(pg)=='pause')
    tap(pg,'#pa-rst'); tap(pg,'#pc-yes'); pg.wait_for_timeout(1000); closelv(pg); chk('tap_restart_works', st(pg)=='play' and not same(h0,hs(pg)), same(h0,hs(pg)))
    key(pg,'Escape',500); tap(pg,'#pa-res'); chk('tap_resume', st(pg)=='play')
    # --- quit to title (mid-floor): saves the floor-entry state, Continue resumes in the safe house
    mutate(pg,h0); key(pg,'Escape',500); key(pg,'ArrowRight'); key(pg,'ArrowRight'); chk('nav_to_quit', pui(pg)['sel']==['pa-quit'])
    key(pg,'Enter'); chk('quit_confirm', pui(pg)['conf']=='quit'); key(pg,'ArrowLeft'); key(pg,'Enter',1200)
    chk('quit_goes_title', st(pg)=='title' and ev(pg,"document.getElementById('title').classList.contains('show')") and not pui(pg)['paused'], st(pg))
    sv=json.loads(ev(pg,g+'.saveRaw') or 'null')
    chk('quit_saved_entry_state', sv and sv['depth']==n0 and sv['H']['gold']==h0['gold'] and sv['H']['potions']==h0['potions'], sv and [sv['depth'],sv['H']['gold'],sv['H']['potions']])
    chk('title_continue_visible', ev(pg,"getComputedStyle(document.getElementById('t-cont')).display")!='none')
    chk('title_audio_silent', ev(pg,g+'.audMode')=='none', ev(pg,g+'.audMode'))
    chk('title_bossbar_hidden', ev(pg,"getComputedStyle(document.getElementById('bossbar')).display")=='none')
    pg.screenshot(path=ROOT+f'/shots/features/gd6_title_after_quit_{SIZE}.png')
    tap(pg,'#t-cont'); pg.wait_for_function(g+".state==='play'",timeout=30000); pg.wait_for_timeout(800)
    h3=hs(pg); chk('continue_resumes_safe', ev(pg,g+'.inSafe') and ev(pg,g+'.depth')==n0 and h3['gold']==h0['gold'], [h3['gold'],ev(pg,g+'.depth')])
    ev(pg,g+'.god(true)'); chk('continue_audio_safe', ev(pg,g+'.audMode')=='safe', ev(pg,g+'.audMode'))
    # quit from safe house (saves as is), then NEW RUN from the title
    ev(pg,g+".setH({gold:777})"); key(pg,'Escape',500); tap(pg,'#pa-quit'); tap(pg,'#pc-yes'); pg.wait_for_timeout(900)
    sv=json.loads(ev(pg,g+'.saveRaw')); chk('quit_in_safe_saves_current', st(pg)=='title' and sv['H']['gold']==777, [st(pg),sv['H']['gold']])
    ev(pg,g+".press('NewRun')"); pg.wait_for_timeout(300); chk('newrun_needs_confirm', st(pg)=='title'); ev(pg,g+".press('NewRun')"); pg.wait_for_function(g+".state==='play'",timeout=30000); pg.wait_for_timeout(800)
    h4=hs(pg); chk('new_run_fresh', h4['gold']==0 and h4['lvl']==1 and ev(pg,g+'.inSafe') and ev(pg,g+'.depth')==1, h4)
    ev(pg,g+'.god(true)'); ev(pg,g+'.buildLevel(1)'); pg.wait_for_timeout(900)
    r=ev(pg,g+'.rinfo'); chk('draw_calls_after_cycle', r['calls']<=500, r)
    # 3 quits + new runs: no growth, no duplicate audio
    base=None; series=[]
    for i in range(3):
        key(pg,'Escape',400); tap(pg,'#pa-quit'); tap(pg,'#pc-yes'); pg.wait_for_timeout(700)
        ev(pg,g+".press('NewRun')"); pg.wait_for_timeout(200); ev(pg,g+".press('NewRun')"); pg.wait_for_function(g+".state==='play'",timeout=30000); pg.wait_for_timeout(500)
        ev(pg,g+'.god(true)'); ev(pg,g+'.buildLevel(1)'); pg.wait_for_timeout(900); ri=ev(pg,g+'.rinfo'); series.append([ri['geo'],ri['tex'],ri['calls'],ev(pg,g+'.audN')])
    chk('quit_newrun_cycles_stable', max(x[0] for x in series)-min(x[0] for x in series)<=40 and max(x[1] for x in series)-min(x[1] for x in series)<=4 and max(x[3] for x in series)-min(x[3] for x in series)<=25, series)
    # --- hardcore: restart disabled with a reason
    ev(pg,g+".newRunOpt({hc:true})"); pg.wait_for_timeout(800); ev(pg,g+'.god(true)'); ev(pg,g+'.buildLevel(2)'); pg.wait_for_timeout(900)
    key(pg,'Escape',500); u=pui(pg); chk('hardcore_restart_disabled_shown', u['rst'] and u['rstDis'], u)
    txt=ev(pg,"document.querySelector('#pa-rst small').textContent"); chk('hardcore_reason_text', 'HARDCORE' in txt, txt)
    if MOB: bb=boxes(pg,'#pause .pa'); chk('hardcore_buttons_ge_44', min(x[2] for x in bb)>=44, bb); pb=boxes(pg,'#pause .ub')+boxes(pg,'#pause .snd input'); chk('hardcore_pause_fits', max(x[4] for x in pb)<=H+1, pb)
    pg.screenshot(path=ROOT+f'/shots/features/gd6_pause_hardcore_{SIZE}.png')
    key(pg,'ArrowRight'); key(pg,'Enter'); chk('hardcore_restart_blocked', pui(pg)['conf'] is None and st(pg)=='pause', pui(pg))
    h5=hs(pg); tap(pg,'#pa-rst'); chk('hardcore_click_blocked', pui(pg)['conf'] is None, pui(pg))
    key(pg,'ArrowRight'); key(pg,'Enter'); key(pg,'ArrowLeft'); key(pg,'Enter',1200); chk('hardcore_quit_ok', st(pg)=='title' and not ev(pg,g+'.hardcore'), st(pg))
    sv=json.loads(ev(pg,g+'.saveRaw') or 'null'); chk('hardcore_save_mode_kept', sv and sv['mode']['hc'] is True, sv and sv['mode'])
    tap(pg,'#t-cont'); pg.wait_for_function(g+".state==='play'",timeout=30000); pg.wait_for_timeout(600); chk('hardcore_continue', ev(pg,g+'.hardcore') is True)
    # --- NG+: restart + quit/continue keep the mode
    ev(pg,g+".newRunOpt({ng:1})"); pg.wait_for_timeout(800); ev(pg,g+'.god(true)'); ev(pg,g+'.buildLevel(2)'); pg.wait_for_timeout(900); h0=hs(pg); n0=2
    mutate(pg,h0); key(pg,'Escape',500); key(pg,'ArrowRight'); key(pg,'Enter'); key(pg,'ArrowLeft'); key(pg,'Enter',1200); closelv(pg)
    chk('ngplus_restart', st(pg)=='play' and ev(pg,g+'.ngLvl')==1 and not same(h0,hs(pg)) and ev(pg,g+'.floor')==2, [same(h0,hs(pg)),ev(pg,g+'.ngLvl')])
    key(pg,'Escape',500); tap(pg,'#pa-quit'); tap(pg,'#pc-yes'); pg.wait_for_timeout(800); chk('ngplus_quit_title', st(pg)=='title', st(pg)); tap(pg,'#t-cont'); pg.wait_for_function(g+".state==='play'",timeout=30000); pg.wait_for_timeout(600)
    chk('ngplus_continue_mode', ev(pg,g+'.ngLvl')==1 and ev(pg,g+'.depth')==2, [ev(pg,g+'.ngLvl'),ev(pg,g+'.depth')])
    # --- boss fight (floor 3 boss active): restart resets it, quit clears the boss bar
    ev(pg,g+".newRunOpt({})"); pg.wait_for_timeout(800); ev(pg,g+'.god(true)'); ev(pg,g+'.buildLevel(3)'); pg.wait_for_timeout(900); h0=hs(pg)
    ev(pg,g+'.actBoss()'); pg.wait_for_timeout(700); chk('boss_active_bar', ev(pg,"getComputedStyle(document.getElementById('bossbar')).display")=='block')
    key(pg,'Escape',500); key(pg,'ArrowRight'); key(pg,'Enter'); key(pg,'ArrowLeft'); key(pg,'Enter',1300)
    chk('boss_restart', st(pg)=='play' and pui(pg)['boss'] and ev(pg,"getComputedStyle(document.getElementById('bossbar')).display")=='none' and ev(pg,g+'.audMode')!='boss', [st(pg),ev(pg,g+'.audMode')])
    ev(pg,g+'.actBoss()'); pg.wait_for_timeout(700); key(pg,'Escape',500); tap(pg,'#pa-quit'); tap(pg,'#pc-yes'); pg.wait_for_timeout(900)
    chk('boss_quit_clean', st(pg)=='title' and ev(pg,"getComputedStyle(document.getElementById('bossbar')).display")=='none' and ev(pg,g+'.audMode')=='none', [st(pg),ev(pg,g+'.audMode')])
    pg.close()
    # --- cutscene: stairwell cutscene runs (cutscenes ON); pause is not reachable mid-scene, restart/quit afterwards are clean
    pg=newpage('seed=777&cutscenes')
    ev(pg,g+'.start()'); pg.wait_for_timeout(1500)
    for _ in range(12):
        if st(pg)=='cutscene': key(pg,'Escape',500)
    pg.wait_for_function(g+".state==='play'",timeout=60000); ev(pg,g+'.god(true)'); pg.wait_for_timeout(800)
    ev(pg,g+'.descend()'); pg.wait_for_function(g+".state==='cutscene'",timeout=20000); key(pg,'Escape',200); pad(pg,'Pad9',200)
    chk('no_pause_during_cutscene', not pui(pg)['paused'])
    pg.wait_for_function(g+".state==='play'&&!"+g+".inSafe",timeout=60000); pg.wait_for_timeout(1000)
    key(pg,'Escape',500); chk('pause_after_cutscene', st(pg)=='pause'); key(pg,'ArrowRight'); key(pg,'Enter'); key(pg,'ArrowLeft'); key(pg,'Enter',1500)
    cs=ev(pg,g+'.cutsceneState()'); chk('cutscene_restart_clean', st(pg)=='play' and not cs['playing'], cs)
    key(pg,'Escape',500); tap(pg,'#pa-quit'); tap(pg,'#pc-yes'); pg.wait_for_timeout(900); cs=ev(pg,g+'.cutsceneState()'); chk('cutscene_quit_clean', st(pg)=='title' and not cs['playing'], cs)
    pg.close(); b.close()
real=[e for e in errs if 'favicon' not in e]
print('ERRORS',len(real),real[:5]); print('FAILS',len(fails),fails)
