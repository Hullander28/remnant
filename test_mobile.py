# Mobile emulation test: touch joystick + buttons at phone landscape viewports. Writes shots/mobile_*.png
import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
SH=os.path.join(ROOT,'shots'); errors=[]; rep={}
UA='Mozilla/5.0 (Linux; Android 14; SM-S928U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
def touch(cdp,typ,pts): cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
def tap(cdp,x,y,hold=60):
    touch(cdp,'touchStart',[(x,y)]); cdp.send('Runtime.evaluate',{'expression':'1'}); import time; time.sleep(hold/1000); touch(cdp,'touchEnd',[])
def center(pg,sel): b=pg.locator(sel).bounding_box(); return (b['x']+b['width']/2,b['y']+b['height']/2)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (W,H,name) in [(844,390,'844x390'),(915,412,'915x412')]:
        ctx=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True,device_scale_factor=2,user_agent=UA)
        pg=ctx.new_page(); pg.on('console',lambda m: errors.append(name+': '+m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append(name+' PAGEERROR '+str(e)))
        cdp=ctx.new_cdp_session(pg)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&skipsafe=1&seed=7',timeout=120000); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(2000)
        r={'touch':pg.evaluate('window.__game.touch')}
        if name=='844x390': pg.screenshot(path=f'{SH}/mobile_title.png')
        tap(cdp,W/2,H/2); pg.wait_for_timeout(700); r['state_after_tap']=pg.evaluate('window.__game.state')
        pg.evaluate('window.__game.god(true)')
        # joystick drag
        p0=pg.evaluate('[window.__game.H.x,window.__game.H.z]')
        sx,sy=130,H-110; touch(cdp,'touchStart',[(sx,sy)]); 
        for k in range(1,9): touch(cdp,'touchMove',[(sx+k*6,sy-k*5)]); pg.wait_for_timeout(30)
        pg.wait_for_timeout(1600)
        if name=='844x390': pg.screenshot(path=f'{SH}/mobile_explore_joystick.png')
        else: pg.screenshot(path=f'{SH}/mobile_915x412.png')
        touch(cdp,'touchEnd',[]); pg.wait_for_timeout(300)
        p1=pg.evaluate('[window.__game.H.x,window.__game.H.z]'); r['joystick_moved_m']=round(((p1[0]-p0[0])**2+(p1[1]-p0[1])**2)**0.5,2)
        # combat with attack button (auto-aim)
        pg.evaluate("(()=>{ const g=window.__game, H=g.H; g.spawn('ghoul',H.x+1.6,H.z-0.4); g.spawn('skitter',H.x-1.2,H.z+1.3); })()")
        hp0=pg.evaluate('window.__game.enemies.filter(e=>!e.dead).reduce((s,e)=>s+e.hp,0)')
        ax,ay=center(pg,'#tb-attack')
        for i in range(10):
            tap(cdp,ax,ay,40); pg.wait_for_timeout(150)
            if i==3 and name=='844x390': pg.screenshot(path=f'{SH}/mobile_combat.png')
        r['attack_button_dmg']=round(hp0-pg.evaluate('window.__game.enemies.filter(e=>!e.dead).reduce((s,e)=>s+e.hp,0)'))
        bx,by=center(pg,'#tb-dodge'); tap(cdp,bx,by); pg.wait_for_timeout(150); r['dodge_btn']=pg.evaluate('window.__game.H.st')
        bx,by=center(pg,'#tb-bomb'); tap(cdp,bx,by); pg.wait_for_timeout(900)
        if name=='844x390':
            px,py=center(pg,'#tb-pause'); tap(cdp,px,py); pg.wait_for_timeout(400); r['pause']=pg.evaluate('window.__game.state'); pg.screenshot(path=f'{SH}/mobile_pause.png')
            pg.locator('#pause [data-key=Escape]').tap(); pg.wait_for_timeout(300); r['resume']=pg.evaluate('window.__game.state')
            pg.evaluate('window.__game.xp(3000)'); pg.wait_for_timeout(900); r['lvl']=pg.evaluate('window.__game.state'); pg.screenshot(path=f'{SH}/mobile_levelup.png')
            st0=pg.evaluate('window.__game.H.str'); pg.locator('#lvlup .row').first.tap(); pg.wait_for_timeout(300); r['lvl_tap_str']=pg.evaluate('window.__game.H.str')-st0
            pg.locator('#lvlup .ub[data-key=Escape]').tap(); pg.wait_for_timeout(300)
            for k in range(3):
                if pg.evaluate('window.__game.state')=='levelup' and pg.is_visible('#lvlup .ub[data-key=Escape]'): pg.locator('#lvlup .ub[data-key=Escape]').tap(force=True,timeout=5000); pg.wait_for_timeout(300)  # panel may already be closing on a slow frame
            px,py=center(pg,'#tb-inv'); tap(cdp,px,py); pg.wait_for_timeout(300); r['inv']=pg.evaluate('window.__game.state'); pg.locator('#inv .ub').tap(); pg.wait_for_timeout(200)
            # boss with touch
            pg.evaluate("window.__game.teleport('boss')"); pg.wait_for_timeout(3000)
            for i in range(6): tap(cdp,ax,ay,40); pg.wait_for_timeout(150)
            pg.wait_for_timeout(800); pg.screenshot(path=f'{SH}/mobile_boss.png')
            pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(800); pg.screenshot(path=f'{SH}/mobile_portrait_rotate.png'); r['portrait_overlay']=pg.evaluate("getComputedStyle(document.getElementById('rotate')).display"); r['portrait_state']=pg.evaluate('window.__game.state')
        r['perf']=pg.evaluate('window.__game.perfStats()'); r['px']=pg.evaluate('window.__game.pxScale')
        rep[name]=r; ctx.close()
    b.close()
srv.shutdown(); print(json.dumps(rep,indent=1)); print('ERRORS',len(errors)); [print(' ',e[:300]) for e in errors[:12]]
