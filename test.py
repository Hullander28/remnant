# Headless test for REMNANT game slice. Usage: python3 test.py  (writes shots/ and prints a report)
import os, json, threading, http.server, functools, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__)); PORT=0
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
SH=os.path.join(ROOT,'shots'); os.makedirs(SH,exist_ok=True)
errors=[]; report={}
MOVEW="""(w)=>{ const g=window.__game, y=g.cam.yaw; if(w===null){ g.setMove(null); return; } const rx=Math.cos(y), rz=-Math.sin(y), fx=-Math.sin(y), fz=-Math.cos(y); g.setMove(rx*w[0]+rz*w[1], fx*w[0]+fz*w[1]); }"""
REC="""()=>{ window.__rec=[]; const f=()=>{ const H=window.__game.H; window.__rec.push([performance.now(),H.x,H.z,H.speed]); if(window.__rec.length<100000) requestAnimationFrame(f); }; requestAnimationFrame(f); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport={'width':1280,'height':800})
    pg.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errors.append('PAGEERROR '+str(e)))
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&skipsafe=1&seed=7',timeout=120000); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(2500)
    pg.screenshot(path=f'{SH}/title.png')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(800)
    report['state_after_enter']=pg.evaluate('window.__game.state')
    pg.evaluate('window.__game.god(true)')
    # real keyboard movement
    x0=pg.evaluate('[window.__game.H.x,window.__game.H.z]'); pg.keyboard.down('KeyW'); pg.wait_for_timeout(900); pg.keyboard.up('KeyW'); pg.wait_for_timeout(300)
    x1=pg.evaluate('[window.__game.H.x,window.__game.H.z]'); report['keyboard_W_moved_m']=round(((x1[0]-x0[0])**2+(x1[1]-x0[1])**2)**0.5,2)
    # circles + perf
    pg.evaluate('window.__game.resetPerf()'); pg.evaluate(REC)
    pg.evaluate("""()=>{ const g=window.__game; let a=0; window.__circ=setInterval(()=>{ a+=0.06; g.setMove(Math.cos(a),Math.sin(a)); },16); }""")
    pg.wait_for_timeout(4000); pg.screenshot(path=f'{SH}/gameplay_exploring.png'); pg.wait_for_timeout(1500)
    pg.evaluate('clearInterval(window.__circ); window.__game.setMove(null)')
    rec=pg.evaluate('window.__rec'); report['perf_circles']=pg.evaluate('window.__game.perfStats()'); report['cpu']=pg.evaluate('window.__game.cpu()'); report['heap_MB']=pg.evaluate('performance.memory?[performance.memory.usedJSHeapSize/1e6]:null'); report['max_sim_steps_per_frame']=pg.evaluate('window.__game.perf.maxSteps')
    report['calls_tris']=pg.evaluate('[window.__game.perf.calls,window.__game.perf.tris]')
    # smoothness: speed should stay near run speed while circling (no stalls / spikes)
    sp=[r[3] for r in rec[20:]]; report['circle_speed_min_max']=[round(min(sp),2),round(max(sp),2)] if sp else None
    # accel / decel timing (sim-time based)
    pg.wait_for_timeout(500)
    acc=pg.evaluate("""async()=>{ const g=window.__game; const y=g.cam.yaw; const out={}; const t0=performance.now(); g.setMove(1,0); let tA=null; await new Promise(r=>{ const f=()=>{ if(g.H.speed>=0.9*g.T.run&&tA===null){ tA=performance.now()-t0; r(); } else if(performance.now()-t0>3000) r(); else requestAnimationFrame(f); }; f(); });
      out.accel90_ms_wall=tA; await new Promise(r=>setTimeout(r,300)); const t1=performance.now(); g.setMove(0,0); let tD=null; await new Promise(r=>{ const f=()=>{ if(g.H.speed<0.1*g.T.run&&tD===null){ tD=performance.now()-t1; r(); } else if(performance.now()-t1>3000) r(); else requestAnimationFrame(f); }; f(); }); out.decel90_ms_wall=tD; g.setMove(null); return out; }""")
    report['accel_decel']=acc
    # wall slide: start room, push into the west wall at a shallow angle
    st=pg.evaluate('(()=>{ const r=window.__game.L.start; return [r.x,r.z,r.w,r.h]; })()')
    pg.evaluate(f'window.__game.teleport({{x:{st[0]+st[2]/2},z:{st[1]+st[3]-2}}})'); pg.wait_for_timeout(300)
    pg.evaluate(MOVEW,[-0.94,-0.34]); pg.wait_for_timeout(1400); a=pg.evaluate('[window.__game.H.x,window.__game.H.z]'); pg.wait_for_timeout(900); bpos=pg.evaluate('[window.__game.H.x,window.__game.H.z,window.__game.H.speed]')
    pg.evaluate(MOVEW,None)
    report['wall_slide']={'room_west_x':st[0],'pos_a':[round(v,2) for v in a],'pos_b':[round(v,2) for v in bpos],'slid_along_z_m':round(a[1]-bpos[1],2)}
    # dodge
    pg.evaluate(f'window.__game.teleport({{x:{st[0]+st[2]/2},z:{st[1]+st[3]/2}}})'); pg.wait_for_timeout(200)
    d0=pg.evaluate('[window.__game.H.x,window.__game.H.z]'); pg.evaluate(MOVEW,[1,0]); pg.keyboard.press('Space'); pg.wait_for_timeout(120)
    report['dodge_state_mid']=pg.evaluate('[window.__game.H.st,window.__game.H.iframe>0]'); pg.wait_for_timeout(500); pg.evaluate(MOVEW,None); d1=pg.evaluate('[window.__game.H.x,window.__game.H.z]')
    report['dodge_dist_incl_walk']=round(((d1[0]-d0[0])**2+(d1[1]-d0[1])**2)**0.5,2)
    # combat: spawn a pack in front and attack
    cx,cz=st[0]+st[2]/2,st[1]+st[3]/2
    pg.evaluate(f'window.__game.teleport({{x:{cx},z:{cz}}})')
    pg.evaluate(f"""()=>{{ const g=window.__game; g.spawn('ghoul',{cx+1.6},{cz-0.6}); g.spawn('skitter',{cx+1.4},{cz+1.2}); g.spawn('brute',{cx+2.6},{cz-2.4}); }}""")
    pg.mouse.move(640,300); pg.wait_for_timeout(300)
    hp0=pg.evaluate('window.__game.enemies.filter(e=>!e.dead).reduce((s,e)=>s+e.hp,0)')
    shot=False
    for i in range(14):
        pg.evaluate("window.__game.press('Digit1')"); pg.wait_for_timeout(140)
        if i==4 and not shot: pg.screenshot(path=f'{SH}/combat.png'); shot=True
    pg.wait_for_timeout(400)
    report['combat_enemy_hp_before_after']=[round(hp0),round(pg.evaluate('window.__game.enemies.filter(e=>!e.dead).reduce((s,e)=>s+e.hp,0)'))]
    report['kills']=pg.evaluate('window.__game.enemies.filter(e=>e.dead).length')
    pg.evaluate("window.__game.press('Digit2')"); pg.wait_for_timeout(1200)
    # level up panel
    pg.evaluate('window.__game.xp(5000)'); pg.wait_for_timeout(900); report['state_levelup']=pg.evaluate('window.__game.state'); pg.screenshot(path=f'{SH}/levelup.png')
    pg.keyboard.press('Digit1'); pg.keyboard.press('Digit3'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    for k in range(4):
        if pg.evaluate('window.__game.state')=='levelup': pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    # pause screen
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300); pg.screenshot(path=f'{SH}/pause.png'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    # boss fight
    pg.evaluate("window.__game.teleport('boss')"); pg.wait_for_timeout(3500); report['boss_wake']=pg.evaluate('window.__game.boss.st')
    for i in range(10):
        pg.evaluate("window.__game.press('Digit1')"); pg.wait_for_timeout(150)
    pg.wait_for_timeout(1200); pg.screenshot(path=f'{SH}/boss_fight.png')
    report['boss']=pg.evaluate('(()=>{ const b=window.__game.boss; return {active:b.active,hp:Math.round(b.hp),st:b.st}; })()')
    for k in range(4):
        if pg.evaluate('window.__game.state')=='levelup': pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    # floor 2
    pg.evaluate('window.__game.killBoss()'); pg.wait_for_timeout(500)
    for k in range(4):
        if pg.evaluate('window.__game.state')=='levelup': pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.evaluate("window.__game.teleport('stairs')"); pg.wait_for_timeout(2500)
    report['floor_after_stairs']=pg.evaluate('window.__game.floor')
    pg.evaluate(MOVEW,[0.3,1]); pg.wait_for_timeout(1500); pg.evaluate(MOVEW,None); pg.wait_for_timeout(800)
    pg.screenshot(path=f'{SH}/floor2.png')
    pg.evaluate("window.__game.teleport('boss')"); pg.wait_for_timeout(3500)
    for i in range(8):
        pg.evaluate("window.__game.press('Digit1')"); pg.wait_for_timeout(150)
    pg.wait_for_timeout(900); pg.screenshot(path=f'{SH}/floor2_boss.png'); report['floor2_boss']=pg.evaluate('(()=>{ const b=window.__game.boss; return {variant:b.variant,active:b.active,hp:Math.round(b.hp),st:b.st}; })()')
    for k in range(4):
        if pg.evaluate('window.__game.state')=='levelup': pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    report['perf_total']=pg.evaluate('window.__game.perfStats(1200)')
    # death screen
    pg.evaluate('window.__game.god(false)'); pg.evaluate("(()=>{ const g=window.__game; g.H.iframe=0; g.H.hp=1; })()")
    pg.evaluate("window.__game.hurt(999)"); pg.wait_for_timeout(1500)
    report['state_end']=pg.evaluate('window.__game.state')
    if report['state_end']=='dead': pg.screenshot(path=f'{SH}/death.png')
    # frame-pacing pass at a small viewport (less SwiftShader fill cost) to check loop/sim stability
    pg2=b.new_page(viewport={'width':480,'height':300}); pg2.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&skipsafe=1&seed=7',timeout=120000); pg2.wait_for_function('window.__ready===true',timeout=180000); pg2.wait_for_timeout(1500)
    pg2.keyboard.press('Enter'); pg2.evaluate('window.__game.god(true)'); pg2.wait_for_timeout(500); pg2.evaluate('window.__game.resetPerf()')
    pg2.evaluate("""()=>{ const g=window.__game; let a=0; window.__circ=setInterval(()=>{ a+=0.06; g.setMove(Math.cos(a),Math.sin(a)); },16); }"""); pg2.wait_for_timeout(5000)
    report['perf_small_viewport']=pg2.evaluate('window.__game.perfStats()'); report['cpu_small']=pg2.evaluate('window.__game.cpu()')
    b.close()
srv.shutdown()
print(json.dumps(report,indent=1)); print('ERRORS',len(errors)); [print(' ',e[:300]) for e in errors[:15]]
