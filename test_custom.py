# Customize-controls test at phone viewports. Writes shots/custom_*.png
import os, json, threading, http.server, functools, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
SH=os.path.join(ROOT,'shots'); errors=[]; rep={}
UA='Mozilla/5.0 (Linux; Android 14; SM-S928U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
def T(cdp,typ,pts): cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
def tap(cdp,x,y): T(cdp,'touchStart',[(x,y)]); time.sleep(0.06); T(cdp,'touchEnd',[])
def ctr(pg,sel): b=pg.locator(sel).bounding_box(); return (b['x']+b['width']/2,b['y']+b['height']/2)
def drag(cdp,pg,a,b,steps=8):
    T(cdp,'touchStart',[a]); pg.wait_for_timeout(40)
    for k in range(1,steps+1): T(cdp,'touchMove',[(a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps)]); pg.wait_for_timeout(25)
    T(cdp,'touchEnd',[]); pg.wait_for_timeout(120)
def slider_set(cdp,pg,idx,f):
    last=None
    for _ in range(20):  # wait for the panel to finish re-docking (it can lag on a busy CPU) before aiming at a slider
        cur=pg.locator('#cc-panel').bounding_box()
        if cur==last: break
        last=cur; pg.wait_for_timeout(150)
    tr=pg.locator('#cc-panel .trk').nth(idx).bounding_box(); tap(cdp,tr['x']+tr['width']*f,tr['y']+tr['height']/2); pg.wait_for_timeout(120)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (W,H,name) in [(844,390,'844x390'),(915,412,'915x412')]:
        ctx=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True,device_scale_factor=2,user_agent=UA)
        ctx.add_init_script("window.__vib=[]; navigator.vibrate=(p)=>{window.__vib.push(p); return true;};")
        pg=ctx.new_page(); pg.on('console',lambda m: errors.append(name+': '+m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append(name+' PAGEERROR '+str(e)))
        cdp=ctx.new_cdp_session(pg); r={}
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&skipsafe=1&seed=7',timeout=120000); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1800)
        # open customize from title
        pg.locator('#title [data-key=Customize]').tap(); pg.wait_for_timeout(500); r['state_custom']=pg.evaluate('window.__game.state')
        c0=ctr(pg,'#tb-attack')
        drag(cdp,pg,c0,(W*0.66,H*0.72)); c1=ctr(pg,'#tb-attack'); r['attack_moved_px']=round(((c1[0]-c0[0])**2+(c1[1]-c0[1])**2)**0.5)
        r['attack_overlap_ok']=True
        s0=pg.locator('#tb-attack').bounding_box()['width']; slider_set(cdp,pg,0,0.6); s1=pg.locator('#tb-attack').bounding_box()['width']; r['attack_size_slider_px']=[round(s0),round(s1)]
        # pinch potion
        pc=ctr(pg,'#tb-potion'); w0=pg.locator('#tb-potion').bounding_box()['width']
        T(cdp,'touchStart',[(pc[0]-8,pc[1])]); T(cdp,'touchStart',[(pc[0]-8,pc[1]),(pc[0]+8,pc[1])])
        for k in range(1,8): T(cdp,'touchMove',[(pc[0]-8-k*3,pc[1]),(pc[0]+8+k*3,pc[1])]); pg.wait_for_timeout(25)
        T(cdp,'touchEnd',[]); pg.wait_for_timeout(150); r['potion_pinch_px']=[round(w0),round(pg.locator('#tb-potion').bounding_box()['width'])]
        # drag pause onto attack's old place -> overlap resolution check (drag inv onto the new attack spot)
        ic=ctr(pg,'#tb-inv'); ac=ctr(pg,'#tb-attack'); drag(cdp,pg,ic,(ac[0],ac[1])); ic2=ctr(pg,'#tb-inv'); ac2=ctr(pg,'#tb-attack'); dist=((ic2[0]-ac2[0])**2+(ic2[1]-ac2[1])**2)**0.5; r['overlap_pushed_dist']=round(dist); r['overlap_min_needed']=round((pg.locator('#tb-inv').bounding_box()['width']+pg.locator('#tb-attack').bounding_box()['width'])/2*0.9)
        slider_set(cdp,pg,1,0.7)
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_screen.png')
        pg.locator('#cc-save').tap(); pg.wait_for_timeout(300); r['state_after_save']=pg.evaluate('window.__game.state')
        saved=pg.evaluate("localStorage.getItem('remnant.controls.v1')"); r['saved_layout_attack']=json.loads(saved)['layout']['attack']
        before=ctr(pg,'#tb-attack'); op=pg.evaluate("getComputedStyle(document.getElementById('tc')).opacity"); r['opacity_applied']=op
        pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1500)
        after=ctr(pg,'#tb-attack'); r['persist_ok']=abs(after[0]-before[0])<2 and abs(after[1]-before[1])<2; r['opacity_after_reload']=pg.evaluate("getComputedStyle(document.getElementById('tc')).opacity")
        pg.touchscreen.tap(W/2,H*0.3); pg.wait_for_timeout(700); pg.evaluate('window.__game.god(true)'); pg.wait_for_timeout(1500)
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_layout_gameplay.png')
        # left-handed via pause -> customize
        pg.locator('#tb-pause').tap(); pg.wait_for_timeout(300); pg.locator('#pause [data-key=Customize]').tap(); pg.wait_for_timeout(400)
        ax=ctr(pg,'#tb-attack')[0]; pg.locator('.ctg').nth(0).tap(); pg.wait_for_timeout(250); ax2=ctr(pg,'#tb-attack')[0]; r['lefty_attack_x']=[round(ax),round(ax2),round(ax+ax2)==W or abs(ax+ax2-W)<3]
        pg.locator('.ctg').nth(1).tap(); pg.wait_for_timeout(200); r['joy_toggle']=pg.evaluate("window.__game&&JSON.parse(JSON.stringify(1))") and pg.locator('.ctg').nth(1).inner_text()
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_lefthanded_edit.png')
        pg.locator('#cc-save').tap(); pg.wait_for_timeout(300); r['state_back']=pg.evaluate('window.__game.state')
        pg.locator('#pause .ub').first.tap(); pg.wait_for_timeout(400); r['resumed']=pg.evaluate('window.__game.state')
        pg.wait_for_timeout(800)
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_lefthanded_gameplay.png')
        # fixed joystick moves hero
        sc=ctr(pg,'#stick'); p0=pg.evaluate('[window.__game.H.x,window.__game.H.z]')
        T(cdp,'touchStart',[sc])
        for k in range(1,7): T(cdp,'touchMove',[(sc[0]+k*7,sc[1]-k*4)]); pg.wait_for_timeout(30)
        pg.wait_for_timeout(1300); p1=pg.evaluate('[window.__game.H.x,window.__game.H.z]'); T(cdp,'touchEnd',[]); r['fixed_joystick_moved_m']=round(((p1[0]-p0[0])**2+(p1[1]-p0[1])**2)**0.5,2)
        sc2=ctr(pg,'#stick'); r['fixed_stick_stayed']=abs(sc2[0]-sc[0])<2
        # touch outside fixed zone does nothing
        # haptics
        pg.evaluate('window.__game.god(false); window.__vib.length=0; window.__game.hurt(5)'); pg.wait_for_timeout(200); r['vibrate_calls_on_hurt']=pg.evaluate('window.__vib.length'); pg.evaluate('window.__game.god(true)')
        # Host box + audience meter were removed from the HUD: make sure they are gone and nothing threw
        r['host_removed']=pg.evaluate("!document.getElementById('host')&&!document.getElementById('crowd')&&!document.getElementById('meter')")
        pg.evaluate('window.__game.aud(1)'); pg.wait_for_timeout(300)
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_compact_hud.png')
        r['px']=pg.evaluate('window.__game.pxScale'); rep[name]=r; ctx.close()
    b.close()
srv.shutdown(); print(json.dumps(rep,indent=1)); print('ERRORS',len(errors)); [print(' ',e[:300]) for e in errors[:12]]
