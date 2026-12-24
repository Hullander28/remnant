# Narrator voice test. usage: python3 test_voice.py [desktop|844] [base_url]
import sys, json, threading, http.server, functools, subprocess
SIZE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
BASE=sys.argv[2] if len(sys.argv)>2 else None
W,H,MOB={'desktop':(1600,900,False),'844':(844,390,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
from playwright.sync_api import sync_playwright
if not BASE:
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); BASE=f'http://127.0.0.1:{s.server_address[1]}/'
errs=[]; fails=[]; R={}; reqs=[]; bad=[]
def chk(name,ok,info=None):
    R[name]=info if info is not None else bool(ok)
    if not ok: fails.append(name)
g='window.__game'
def vinfo(n): return subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{ROOT}/media/voice/{n}.mp3'],capture_output=True,text=True).stdout.strip()
HUD_JS="""(()=>{ const vis=e=>{ const c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden'||+c.opacity<0.05) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0; };
 return [...document.querySelectorAll('#host,.host,#hostbox,.host-box,#audience,.audience,#aud,.aud-meter,[id*=host],[class*=host],[id*=audience],[class*=audience]')].filter(e=>!e.closest('.screen')&&!e.closest('#cutscene')&&!e.closest('#dres')).filter(vis).map(e=>e.id||e.className); })()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page()
    pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('response',lambda r: (reqs.append(r.url.split('/media/voice/')[1]) if '/media/voice/' in r.url and r.status in (200,206) else None, bad.append((r.url,r.status)) if r.status>=400 else None))
    pg.on('requestfailed',lambda r: (None if ('.mp4' in r.url and 'ABORTED' in str(r.failure)) else bad.append((r.url,'failed '+str(r.failure)))))
    def load(q):
        pg.goto(BASE+'index.html?'+q,timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    def V(): return pg.evaluate(g+'.voiceState()')
    def plays(): return [e['id'] for e in V()['log'] if e['ev']=='play']
    def wait_play(cid,ms=15000):
        t=0
        while t<ms:
            if cid in plays(): return True
            pg.wait_for_timeout(250); t+=250
        return False
    def wait_idle(ms=25000):
        t=0
        while t<ms and (V()['speaking'] or V()['queue']): pg.wait_for_timeout(250); t+=250
    def click(sel):
        if MOB: pg.tap(sel)
        else: pg.click(sel)
    # ---------- run A: cutscenes off (nocut) ----------
    load('test=1&seed=11&nocut')
    chk('voice_hook', pg.evaluate("!!(window.__game.Voice && window.__game.voiceState)"))
    chk('default_on', V()['enabled'] is True)
    chk('clip_count_64', V()['clipCount']==64, V()['clipCount'])
    chk('no_voice_download_before_play', len(reqs)==0, len(reqs))
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.mouse.click(W//2, H//2) if not MOB else pg.touchscreen.tap(W//2, H//2)
    pg.wait_for_timeout(500)
    chk('unlocked_after_gesture', V()['unlocked'] is True, V())
    floors={}
    for n in range(1,16):
        pg.evaluate(f'{g}.buildLevel({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000)
        cid='floor_%02d'%n; ok=wait_play(cid,12000); floors[n]=ok
        wait_idle()
    chk('floors_1_15_spoken', all(floors.values()), floors)
    # remainder depths
    pg.evaluate(g+'.newDescentRun()'); pg.wait_for_timeout(1500)
    rem={}
    for d,cid in ((16,'rem_1'),(17,'rem_2'),(20,'rem_1')):
        pg.evaluate(f'{g}.buildLevel({d})'); pg.wait_for_function(f'{g}.floor==={d}&&!{g}.inSafe',timeout=60000)
        rem[d]=wait_play(cid,12000); wait_idle()
    chk('remainder_descent_flag', pg.evaluate(g+'.descent') is True)
    chk('remainder_depths_spoken', all(rem.values()), rem)
    # boss intro / kill
    pg.evaluate(g+'.newRun()'); pg.wait_for_timeout(1200)
    pg.evaluate(g+'.buildLevel(4)'); pg.wait_for_function(f'{g}.floor===4&&!{g}.inSafe',timeout=60000); wait_play('floor_04'); wait_idle()
    pg.evaluate("(()=>{ const g=window.__game, b=g.bossPos, r=g.L.stairs; const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)); g.teleport({x:cl(Math.floor(b.x-b.dir*4)+0.5,r.x+1.5,r.x+r.w-1.5),z:cl(Math.floor(b.z)+0.5,r.z+1.5,r.z+r.h-1.5)}); })()"); pg.wait_for_function(g+'.bossSt.active',timeout=150000); chk('boss_intro_spoken', wait_play('boss_04',12000), plays()[-4:]); wait_idle()
    pg.evaluate(g+'.killBoss()'); chk('boss_kill_spoken', wait_play('dead_04',12000), plays()[-4:]); wait_idle()
    # ambient callouts via debug hook
    pg.evaluate(g+".Voice.say('lowhp_1','ambient')"); chk('ambient_lowhp_spoken', wait_play('lowhp_1',8000))
    r2=pg.evaluate(g+".Voice.say('timer_1','ambient')"); chk('ambient_cooldown_blocks_spam', r2 is False and V()['lastAmbientAgo']<15, V()['lastAmbientAgo'])
    # no overlap: high priority queues behind current high; ambient never overlaps
    wait_idle()
    pg.evaluate(g+".Voice.say('floor_09','high')"); pg.wait_for_timeout(600)
    pg.evaluate(g+".Voice.say('boss_09','high')"); st=V(); chk('second_high_queued_not_overlapped', st['current']=='floor_09' and st['queue']==['boss_09'], st)
    wait_idle(); chk('queued_line_played_after', 'boss_09' in plays())
    # ducking
    pg.evaluate(g+".Voice.say('floor_12','high')"); pg.wait_for_timeout(1500)
    dl=pg.evaluate(g+'.Audio && 0'); 
    duck_during=pg.evaluate("window.__game.voiceDuck ? window.__game.voiceDuck() : null")
    wait_idle(); pg.wait_for_timeout(2500)
    duck_after=pg.evaluate("window.__game.voiceDuck ? window.__game.voiceDuck() : null")
    chk('music_ducks_while_speaking', duck_during is not None and duck_during<0.6, duck_during)
    chk('music_restores_after', duck_after is not None and duck_after>0.9, duck_after)
    # HUD check
    hud=pg.evaluate(HUD_JS); chk('no_host_box_or_audience_meter_on_hud', len(hud)==0, hud)
    dc=pg.evaluate(g+'.drawCalls'); R['drawCalls_sample']=dc
    # pause toggle
    for _ in range(6):
        if pg.evaluate(g+".state")=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
        if pg.evaluate(g+".state")=='pause': break
    chk('pause_open', pg.evaluate(g+".state")=='pause', pg.evaluate(g+".state"))
    chk('toggle_visible_in_pause', pg.is_visible('#pause .voice-toggle'))
    chk('toggle_next_to_cutscenes', pg.evaluate("(()=>{const c=document.querySelector('#pause .cs-toggle'),v=document.querySelector('#pause .voice-toggle'); return !!(c&&v&&c.parentElement===v.parentElement&&c.nextElementSibling===v);})()"))
    chk('toggle_label_on', 'ON' in pg.inner_text('#pause .voice-toggle'), pg.inner_text('#pause .voice-toggle'))
    pg.screenshot(path=f'{ROOT}/shots/voice_pause_{SIZE}.png')
    click('#pause .voice-toggle'); pg.wait_for_timeout(300)
    chk('toggle_off', V()['enabled'] is False and 'OFF' in pg.inner_text('#pause .voice-toggle'), pg.inner_text('#pause .voice-toggle'))
    chk('toggle_persisted_off', pg.evaluate("localStorage.getItem('remnant.voice.v1')")=='off')
    pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    chk('toggle_off_after_reload', V()['enabled'] is False)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000)
    pg.mouse.click(W//2, H//2) if not MOB else pg.touchscreen.tap(W//2, H//2)
    n0=len(plays()); pg.evaluate(g+'.buildLevel(6)'); pg.wait_for_timeout(4000)
    chk('off_means_silent', len(plays())==n0 and not V()['speaking'], plays()[n0:])
    for _ in range(4):
        if pg.evaluate(g+".state")=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
        if pg.evaluate(g+".state")=='pause': break
    click('#pause .voice-toggle'); pg.wait_for_timeout(300)
    chk('toggle_back_on', V()['enabled'] is True and pg.evaluate("localStorage.getItem('remnant.voice.v1')")=='on')
    # leave pause via the RESUME button (Escape can be swallowed by a pending fade / confirm prompt)
    for _ in range(6):
        st=pg.evaluate(g+".state")
        if st=='play': break
        if st=='levelup': pg.evaluate(g+'.closeLevel()')
        elif st=='pause':
            if pg.evaluate("document.querySelector('#p-conf').classList.contains('on')"): pg.keyboard.press('Escape')
            else:
                try: pg.click('#pa-res',timeout=3000) if not MOB else pg.tap('#pa-res',timeout=3000)
                except Exception: pg.evaluate("document.querySelector('#pa-res').click()")  # button can read as not-visible to Playwright
        else: pg.keyboard.press('Escape')
        pg.wait_for_timeout(700)
    R['state_before_mute']=pg.evaluate(g+'.state'); chk('left_pause_before_mute', R['state_before_mute']=='play', R['state_before_mute'])
    for _ in range(4):
        if V()['muted']: break
        pg.keyboard.press('m'); pg.wait_for_timeout(400)
    R['voice_after_m']=V()['muted']
    nm=len(plays()); pg.evaluate(g+".Voice.say('floor_03','high')"); pg.wait_for_timeout(1500)
    chk('muted_master_silences_narrator', len(plays())==nm, plays()[nm:])
    for _ in range(4):
        if not V()['muted']: break
        pg.keyboard.press('m'); pg.wait_for_timeout(400)
    R['voice_after_unmute']=V()
    for _ in range(4):
        if pg.evaluate(g+".state")=='play': break
        if pg.evaluate(g+".state")=='pause': pg.evaluate("document.querySelector('#pa-res').click()")
        pg.wait_for_timeout(600)
    # death
    pg.evaluate(g+'.god(false)'); wait_idle(); R['state_before_die']=pg.evaluate(g+'.state'); R['voice_before_die']=V(); pg.evaluate(g+".die('death')"); pg.wait_for_timeout(2500); R['die_log']=[(e['ev'],e['id']) for e in V()['log']][-6:]; R['state_after_die']=pg.evaluate(g+'.state')
    dd=plays(); chk('death_spoken', ('death_1' in dd or 'death_2' in dd) or any(x in V()['queue'] for x in ('death_1','death_2')) or V()['current'] in ('death_1','death_2'), dd[-3:])
    pg.screenshot(path=f'{ROOT}/shots/voice_game_{SIZE}.png')
    # ---------- run B: cutscenes on, floor card + early skip ----------
    load('test=1&seed=11&cutscenes=1')
    pg.evaluate(g+'.start()'); pg.wait_for_timeout(1500)
    pg.mouse.click(W//2, H//2) if not MOB else pg.touchscreen.tap(W//2, H//2)
    cs=pg.evaluate(g+'.cutsceneState()'); R['intro_cs']=cs
    if cs['playing']:
        pg.wait_for_timeout(150 if MOB else 700)  # early skip (<2.5 s after cutscene start) triggers the narrator fallback
        if MOB and pg.is_visible('#cs-skip'): pg.tap('#cs-skip')  # phones skip via the SKIP button
        else: pg.keyboard.press('Escape')
        pg.wait_for_timeout(1500); R['intro_after_skip']=pg.evaluate(g+'.cutsceneState()')
    chk('intro_skip_narrated_or_intro_absent', (not cs['playing']) or 'intro_1' in plays() or V()['current']=='intro_1' or 'intro_1' in V()['queue'], {'cs':cs,'plays':plays()})
    pg.wait_for_function(g+".state==='play'",timeout=60000)
    pg.evaluate(g+'.buildLevel(3)'); pg.wait_for_function(f'{g}.floor===3&&!{g}.inSafe',timeout=60000)
    chk('floor3_spoken_with_cutscene_card', wait_play('floor_03',12000), plays())
    R['runB_log']=[(e['t'],e['ev'],e['id']) for e in V()['log']]; R['runB_state']=pg.evaluate(g+'.state')
    hud=pg.evaluate(HUD_JS); chk('no_host_box_hud_cutscenes_on', len(hud)==0, hud)
    chk('voice_files_http_ok', len(reqs)>0, sorted(set(reqs)))
    chk('no_failed_requests', len(bad)==0, bad[:5])
    chk('no_console_errors', len(errs)==0, errs[:6])
    b.close()
print(json.dumps(R,indent=1,default=str)); print('FAILS',fails)
