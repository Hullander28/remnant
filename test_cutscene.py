# Cutscene + boss bar test. Usage: python3 test_cutscene.py [desktop|deck|667|844|915]
import os, sys, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
VP={'desktop':(1280,800,False),'deck':(1280,800,True),'667':(667,375,True),'844':(844,390,True),'915':(915,412,True)}
name=sys.argv[1] if len(sys.argv)>1 else 'desktop'; W,Hh,mob=VP[name]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
R={}; errors=[]; fails=[]; vids=[]
def chk(k,cond,val=None):
    R[k]=val if val is not None else bool(cond)
    if not cond: fails.append(k)
g='window.__game'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    ctx=b.new_context(viewport={'width':W,'height':Hh},is_mobile=mob,has_touch=mob)
    pg=ctx.new_page(); pg.on('console',lambda m: errors.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append('PAGEERROR '+str(e)))
    pg.on('request',lambda r: vids.append(r.url) if '.mp4' in r.url else None)
    base=f'http://127.0.0.1:{PORT}/index.html?test=1&seed=7&cutscenes=1'
    pg.goto(base); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(800)
    chk('no_video_downloaded_before_play', len(vids)==0, len(vids))
    chk('watch_intro_button', pg.is_visible('#t-intro'))
    CS=lambda: pg.evaluate(g+'.cutsceneState()')
    def skip_and_wait():
        pg.keyboard.press('Escape'); wait_done()
    def wait_done(ms=8000):
        t=0
        while t<ms and CS()['playing']: pg.wait_for_timeout(200); t+=200
        pg.wait_for_timeout(300)
    def wait_state(st,ms=10000):
        t=0
        while t<ms and pg.evaluate(g+'.state')!=st: pg.wait_for_timeout(200); t+=200
    # intro on first new game
    if mob: pg.tap('#t-new')
    else: pg.keyboard.press('Enter')
    pg.wait_for_timeout(2500)
    s=CS(); chk('intro_on_first_new_game', s['playing'] and s['name']=='intro' and s['state']=='cutscene', s)
    src=pg.evaluate(g+'.Cutscene.debug().src'); chk('resolution_choice', ('720p' in src) if mob and Hh<600 else ('1080p' in src), src)
    chk('video_playsinline', pg.evaluate("document.getElementById('cs-video').hasAttribute('playsinline')"))
    if name in ('desktop','844'): pg.screenshot(path=os.path.join(ROOT,'shots',f'cutscene_{name}_intro.png'))
    # skip via button
    pg.click('#cs-skip'); wait_done()
    s=CS(); chk('skip_button_ends_intro', not s['playing'] and s['state']=='play', s)
    # music paused during cutscene? check audio mode none while playing: start watch intro from title
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(800)
    if mob: pg.tap('#t-intro')
    else: pg.click('#t-intro')
    pg.wait_for_timeout(2000)
    s=CS(); chk('watch_intro_from_menu', s['playing'] and s['name']=='intro', s)
    chk('music_silent_during_cutscene', pg.evaluate(g+'.Audio.debug().mode')=='none', pg.evaluate(g+'.Audio.debug().mode'))
    skip_and_wait(); s=CS(); chk('escape_skips_and_returns_to_title', not s['playing'] and s['state']=='title', s)
    # second new game: intro not repeated
    if mob:
        pg.tap('#t-new'); pg.wait_for_timeout(400)
        if pg.evaluate(g+'.state')=='title': pg.tap('#t-new')  # NEW RUN asks for a second tap to confirm when a save exists
    else: pg.keyboard.press('Enter')
    wait_state('play',8000); pg.wait_for_timeout(500)
    s=CS(); chk('intro_not_repeated_on_later_new_game', not s['playing'] and s['state'] in ('play','pause'), s)
    pg.evaluate(g+'.god(true)')
    # stairwell on first descent
    pg.evaluate(g+'.descend ? 0 : 0')
    pg.evaluate(g+'.teleport("stairs")'); pg.wait_for_timeout(2500)
    s=CS(); chk('stairwell_on_first_descent', s['playing'] and s['name']=='stairwell', s)
    pg.keyboard.press('Enter'); wait_done()
    for _ in range(60):  # slow frames under load
        if not pg.evaluate(g+'.inSafe'): break
        pg.wait_for_timeout(400)
    chk('descent_completes_after_stairwell', not pg.evaluate(g+'.inSafe'), {'inSafe':pg.evaluate(g+'.inSafe')})
    # boss cutscene before boss active
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_timeout(1200)
    pg.evaluate(g+'.teleport("boss")'); pg.wait_for_timeout(3000)
    s=CS(); chk('warden_cutscene_before_fight', s['playing'] and s['name']=='warden' and not pg.evaluate(g+'.boss.active'), [s, pg.evaluate(g+'.boss.active')])
    pg.keyboard.press('Space'); wait_done()
    chk('boss_active_after_cutscene', pg.evaluate(g+'.boss.active') and not CS()['playing'], [pg.evaluate(g+'.boss.active'), CS()])
    pg.wait_for_timeout(800)
    # boss bar position
    def rect(sel):
        return pg.evaluate("(()=>{const e=document.querySelector('"+sel+"'); if(!e) return null; const b=e.getBoundingClientRect(); return [b.left,b.top,b.right,b.bottom]})()")
    def overlap(a,c):
        return a and c and a[0]<c[2] and c[0]<a[2] and a[1]<c[3] and c[1]<a[3]
    try: pg.wait_for_function("getComputedStyle(document.getElementById('bossbar')).display!=='none'",timeout=8000)  # HUD updates on the next (slow) frame
    except Exception: pass
    bar=rect('#bossbar'); R['bossbar_rect']=[round(v) for v in bar] if bar else None
    chk('bossbar_visible', pg.evaluate("getComputedStyle(document.getElementById('bossbar')).display")!='none')
    chk('bossbar_top_area', bar and bar[1]<Hh*0.5, R['bossbar_rect'])
    for other in ['#floor','#mats','#tb-pause','#tb-inv','#tb-stats']:
        o=rect(other)
        if o and o[2]-o[0]>0 and pg.evaluate("(()=>{const e=document.querySelector('"+other+"'); return e?getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden':false})()"):
            chk('bossbar_no_overlap_'+other.strip('#'), not overlap(bar,o), [R['bossbar_rect'],[round(v) for v in o]])
    if mob:
        for other in ['#tb-attack','#tb-dodge','#tb-bomb','#tb-potion','#stick']:
            o=rect(other)
            if o: chk('bossbar_no_overlap_'+other.strip('#'), not overlap(bar,o))
    if name in ('desktop','844','deck'): pg.screenshot(path=os.path.join(ROOT,'shots',f'bossbar_after_{name}.png'))
    # drowned warden
    pg.evaluate(g+'.buildLevel(2)'); pg.wait_for_timeout(1200)
    pg.evaluate(g+'.teleport("boss")'); pg.wait_for_timeout(3000)
    s=CS(); chk('drowned_warden_cutscene', s['playing'] and s['name']=='drowned_warden', s)
    pg.keyboard.press('Escape'); wait_done()
    # death cutscene before death screen
    pg.evaluate(g+'.god(false)'); pg.wait_for_timeout(1500); print('PREDEATH', CS(), pg.evaluate(g+'.state')); pg.evaluate(g+'.hurt(9999)'); pg.wait_for_timeout(1500)
    s=CS(); chk('death_cutscene_before_death_screen', s['playing'] and s['name']=='death' and not pg.is_visible('#dead'), s)
    pg.keyboard.press('Escape'); wait_done()
    chk('death_screen_after_cutscene', pg.evaluate(g+'.state')=='dead' and pg.is_visible('#dead'), pg.evaluate(g+'.state'))
    # victory cutscene on the final win
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(800)
    pg.evaluate("localStorage.setItem('remnant.intro.seen','1')")
    pg.evaluate(g+'.start()'); pg.wait_for_timeout(1200); pg.evaluate(g+'.god(true)')
    pg.evaluate(g+'.buildLevel(15)'); pg.wait_for_timeout(1500)
    try: pg.wait_for_function(g+'.cutsceneState().playing',timeout=10000)   # the floor-intro Host card plays first; skip it
    except Exception: pass
    if CS()['playing']: skip_and_wait()  # floor 15 is the season finale (stale test used 10)
    pg.evaluate(g+'.descend()'); pg.wait_for_timeout(2500)
    s=CS(); chk('victory_cutscene_on_final_win', s['playing'] and s['name']=='victory' and pg.evaluate(g+'.state')=='cutscene' and not pg.is_visible('#win'), s)
    if name in ('desktop','844'): pg.screenshot(path=os.path.join(ROOT,'shots',f'cutscene_{name}_victory.png'))
    # skip button inside the viewport (and safe area)
    sb=rect('#cs-skip'); chk('skip_button_visible_in_view', sb and sb[0]>=0 and sb[1]>=0 and sb[2]<=W and sb[3]<=Hh and sb[3]-sb[1]>=40, [round(v) for v in sb] if sb else None)
    # gamepad skip: A / B / Start
    pg.evaluate("window.__pad={buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,0,0],connected:true,index:0,mapping:'standard'}; navigator.getGamepads=()=>[window.__pad]")
    pg.wait_for_timeout(300)
    pg.evaluate("window.__pad.buttons[0]={pressed:true}"); wait_done()
    pg.evaluate("window.__pad.buttons[0]={pressed:false}"); pg.wait_for_timeout(300)
    chk('gamepad_A_skips_victory', not CS()['playing'], CS())
    t=0
    while t<8000 and pg.evaluate(g+'.state')!='won': pg.wait_for_timeout(200); t+=200
    chk('win_screen_after_victory_cutscene', pg.evaluate(g+'.state')=='won' and pg.is_visible('#win'), pg.evaluate(g+'.state'))
    # volume follows the music slider; mute silences
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(800)
    pg.evaluate(g+'.Audio.setMusicVol(0.35)')
    if mob: pg.tap('#t-intro')
    else: pg.click('#t-intro')
    pg.wait_for_timeout(1500)
    try: pg.wait_for_function("window.__game.Cutscene.debug().volume!==null",timeout=10000)  # video element is built on first play; slow under load
    except Exception: pass
    v=pg.evaluate(g+'.Cutscene.debug()'); chk('volume_follows_music_slider', abs(v['volume']-0.35)<0.01 and not v['muted'], v)
    pg.keyboard.press('Escape'); wait_done()
    chk('watch_intro_skip_returns_title', pg.evaluate(g+'.state')=='title', pg.evaluate(g+'.state'))
    pg.evaluate(g+'.Audio.setMusicVol(0.6)')
    # timeout fallback: a video that never loads must not soft-lock
    pg.route('**/*.mp4', lambda route: None)
    res=pg.evaluate("new Promise(r=>{ const t0=performance.now(); window.__game.Cutscene.play('death', why=>r([why, Math.round(performance.now()-t0)]), {startTimeout:2500}); })")
    pg.wait_for_timeout(300)
    chk('missing_video_times_out', res[0] in ('timeout','error') and not pg.evaluate(g+'.Cutscene.playing'), res)
    pg.unroute('**/*.mp4')
    # setting toggle in the pause menu
    if pg.evaluate(g+'.state')=='title':
        if mob:
            pg.tap('#t-new'); pg.wait_for_timeout(400)
            if pg.evaluate(g+'.state')=='title': pg.tap('#t-new')
        else: pg.keyboard.press('Enter')
        wait_state('play',8000); pg.wait_for_timeout(500)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(800)
    try: pg.wait_for_function("window.__game.state==='pause'",timeout=8000)  # Esc is handled on the next (slow) frame
    except Exception: pass
    if pg.evaluate(g+'.state')=='pause':
        if mob: pg.tap('.cs-toggle')
        else: pg.click('.cs-toggle')
        pg.wait_for_timeout(400)
        chk('pause_toggle_turns_cutscenes_off', pg.evaluate(g+'.Cutscene.enabled')==False and 'OFF' in pg.inner_text('.cs-toggle'), pg.inner_text('.cs-toggle'))
        if mob: pg.tap('.cs-toggle')
        else: pg.click('.cs-toggle')
        pg.wait_for_timeout(400)
        chk('pause_toggle_turns_cutscenes_on', pg.evaluate(g+'.Cutscene.enabled')==True)
    else: chk('pause_toggle_turns_cutscenes_off', False, pg.evaluate(g+'.state'))
    # setting off
    pg.evaluate("localStorage.setItem('remnant.cutscenes.v1','off')")
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(800)
    chk('setting_persisted_off', pg.evaluate(g+'.Cutscene.enabled')==False)
    b.close()
srv.shutdown()
print(json.dumps(R,indent=1)); print('ERRORS',len(errors)); [print(' ',e[:300]) for e in errors[:8]]; print('FAILS',len(fails)); [print(' ',f) for f in fails]
