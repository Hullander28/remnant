# Customize Controls panel test. Writes shots/custom_panel_*.png
import os, json, threading, http.server, functools, time, sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
SH=os.path.join(ROOT,'shots'); errors=[]; rep={}; fails=[]
UA='Mozilla/5.0 (Linux; Android 14; SM-S928U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
CTRL={'stick':'#stick','attack':'#tb-attack','dodge':'#tb-dodge','bomb':'#tb-bomb','potion':'#tb-potion','pause':'#tb-pause','inv':'#tb-inv','stats':'#tb-stats'}
def T(cdp,typ,pts): cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
def ctr(pg,sel): b=pg.locator(sel).bounding_box(); return (b['x']+b['width']/2,b['y']+b['height']/2)
def box(pg,sel='#cc-panel'):
    if sel=='#cc-panel': settle(pg)
    return pg.locator(sel).bounding_box()
def settle(pg):  # the panel glides to its spot (left/top .28s transition); headless frames are slow, so wait until it has arrived
    try: pg.wait_for_function("(()=>{const p=document.getElementById('cc-panel'); if(!p||!p.classList.contains('show')) return false; const b=p.getBoundingClientRect(); const l=parseFloat(p.style.left), t=parseFloat(p.style.top); return isNaN(l)||(Math.abs(b.left-l)<1&&Math.abs(b.top-t)<1);})()",timeout=15000)
    except Exception: pass
def drag(cdp,pg,a,b,steps=10,mid=None):
    T(cdp,'touchStart',[a]); pg.wait_for_timeout(50)
    for k in range(1,steps+1):
        T(cdp,'touchMove',[(a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps)]); pg.wait_for_timeout(30)
        if mid and k==steps//2: mid()
    T(cdp,'touchEnd',[]); pg.wait_for_timeout(700)
def pdrag(pg,dx,dy):  # drag panel by its title bar (pointer events) using touch via CDP won't emit pointer? Chrome does emit pointer for touch; use mouse for determinism
    tb=box(pg,'#cc-title'); t0=(tb['x']+30,tb['y']+tb['height']/2)
    pg.mouse.move(*t0); pg.mouse.down(); pg.mouse.move(t0[0]+dx,t0[1]+dy,steps=8); pg.mouse.up(); pg.wait_for_timeout(500)
def covered(pg):  # controls whose centre lies under the visible panel
    pb=box(pg); out=[]
    if pg.evaluate("getComputedStyle(document.getElementById('cc-panel')).opacity")<'0.5': return out
    for k,s in CTRL.items():
        b=pg.locator(s).bounding_box()
        if not b or not pg.locator(s).is_visible(): continue
        cx,cy=b['x']+b['width']/2,b['y']+b['height']/2; r=min(b['width'],b['height'])/2
        # circle vs rect
        nx=min(max(cx,pb['x']),pb['x']+pb['width']); ny=min(max(cy,pb['y']),pb['y']+pb['height'])
        if (cx-nx)**2+(cy-ny)**2 < r*r: out.append(k)
    return out
def check(name,cond,msg):
    if not cond: fails.append(f'{name}: {msg}')
def open_cust(pg):
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&skipsafe=1&seed=7',timeout=120000); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1800)
    pg.locator('#title [data-key=Customize]').tap(); pg.wait_for_timeout(700)
    try: pg.wait_for_selector('#cc-panel',state='visible',timeout=8000); pg.wait_for_timeout(300)  # slow frames
    except Exception: pass
def panel_over(pg,cdp,k):
    # move the panel (by its title) so that its centre sits on control k
    c=ctr(pg,CTRL[k]); pb=box(pg); pc=(pb['x']+pb['width']/2,pb['y']+pb['height']/2)
    tb=box(pg,'#cc-title'); t0=(tb['x']+30,tb['y']+tb['height']/2)
    pg.mouse.move(*t0); pg.mouse.down(); pg.mouse.move(t0[0]+c[0]-pc[0],t0[1]+c[1]-pc[1],steps=8); pg.mouse.up(); pg.wait_for_timeout(500)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (W,H,name) in [(844,390,'844x390'),(915,412,'915x412'),(667,375,'667x375')]:
        ctx=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True,device_scale_factor=2,user_agent=UA)
        pg=ctx.new_page(); pg.on('console',lambda m: errors.append(name+': '+m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append(name+' PAGEERROR '+str(e)))
        cdp=ctx.new_cdp_session(pg); r={}
        open_cust(pg); r['state']=pg.evaluate('window.__game.state'); check(name,r['state']=='custom','not in customize')
        pb=box(pg); r['panel_box']=[round(pb[k]) for k in ('x','y','width','height')]
        r['covered_at_open']=covered(pg); check(name,not r['covered_at_open'],'panel covers controls at open')
        r['hint_fits']=pg.evaluate("(()=>{const s=document.querySelector('#cc-title small');return s.scrollWidth<=s.clientWidth+1})()"); check(name,r['hint_fits'],'hint text truncated')
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_panel_open.png')
        # collapse / expand
        pg.locator('#cc-fold').tap(); pg.wait_for_timeout(500)
        r['collapsed_after_hide']=pg.evaluate("document.getElementById('cc-panel').classList.contains('collapsed')"); check(name,r['collapsed_after_hide'],'HIDE did not collapse')
        cb=box(pg); r['collapsed_box']=[round(cb[k]) for k in ('x','y','width','height')]
        r['covered_when_collapsed']=covered(pg); check(name,not r['covered_when_collapsed'],'collapsed tab covers controls')
        check(name,cb['width']<170 and cb['height']<50,'collapsed tab not small')
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_panel_collapsed.png')
        # while collapsed every control can still be dragged (tab is small, but check a drag works)
        pg.locator('#cc-show').tap(); pg.wait_for_timeout(500)
        r['expanded_after_show']=not pg.evaluate("document.getElementById('cc-panel').classList.contains('collapsed')"); check(name,r['expanded_after_show'],'SETTINGS tab did not expand')
        # ---- core case: put EVERY control under the panel, then drag it out from under the panel ----
        res={}
        for k in CTRL:
            pg.locator('#cc-reset').tap(); pg.wait_for_timeout(600)
            panel_over(pg,cdp,k)
            c0=ctr(pg,CTRL[k]); pb=box(pg)
            under = pb['x']<=c0[0]<=pb['x']+pb['width'] and pb['y']<=c0[1]<=pb['y']+pb['height']
            top=pg.evaluate(f"(()=>{{const e=document.elementFromPoint({c0[0]},{c0[1]}); return e? (e.closest('#cc-panel')?'panel':(e.id||e.className)):null}})()")
            if name=='844x390' and k=='attack': pg.screenshot(path=f'{SH}/custom_panel_button_under.png')
            # drag toward screen centre, away from edges
            tx,ty=W*0.5,H*0.55
            if abs(tx-c0[0])<40 and abs(ty-c0[1])<40: tx,ty=W*0.5,H*0.3
            mid={}
            def snap():
                mid['opacity']=pg.evaluate("getComputedStyle(document.getElementById('cc-panel')).opacity"); mid['pe']=pg.evaluate("getComputedStyle(document.getElementById('cc-panel')).pointerEvents")
                if name=='844x390' and k=='attack': pg.screenshot(path=f'{SH}/custom_panel_dragging.png')
            drag(cdp,pg,c0,(tx,ty),mid=snap); c1=ctr(pg,CTRL[k])
            moved=round(((c1[0]-c0[0])**2+(c1[1]-c0[1])**2)**0.5)
            res[k]={'under_panel':under,'top_element':top,'moved_px':moved,'mid_opacity':mid.get('opacity'),'mid_pe':mid.get('pe'),'covered_after_drop':covered(pg)}
            check(name,under,f'{k}: setup failed, panel not over control')
            check(name,moved>40,f'{k}: could not drag out from under panel (moved {moved})')
            check(name,mid.get('pe')=='none',f'{k}: panel not pass-through mid-drag')
            check(name,not res[k]['covered_after_drop'],f"{k}: panel covers {res[k]['covered_after_drop']} after drop")
        r['under_panel_drags']=res
        # sliders still usable after all that: panel widgets must not be forwarded
        pg.locator('#cc-reset').tap(); pg.wait_for_timeout(600)
        # sliders still work when no control is under them
        tr=pg.locator('.trk').first.bounding_box(); v0=pg.locator('.cs b').first.text_content()
        x=tr['x']+tr['width']*0.5; y=tr['y']+tr['height']/2
        top=pg.evaluate(f"(()=>{{const e=document.elementFromPoint({x},{y}); return e.className}})()"); r['slider_top']=top
        T(cdp,'touchStart',[(x,y)]); pg.wait_for_timeout(40); T(cdp,'touchMove',[(tr['x']+tr['width']*0.25,y)]); pg.wait_for_timeout(60); T(cdp,'touchEnd',[]); pg.wait_for_timeout(300)
        v1=pg.locator('.cs b').first.text_content(); r['slider_change']=[v0,v1]; check(name,v0!=v1,'slider did not respond')
        # panel title drag by touch
        tb=box(pg,'#cc-title'); gp=box(pg,'#cc-title .cc-grip'); g=(gp['x']+gp['width']/2,gp['y']+gp['height']/2); p0=box(pg)
        T(cdp,'touchStart',[g]); pg.wait_for_timeout(40)
        for j in range(1,7): T(cdp,'touchMove',[(g[0]+50*j/6,g[1]+30*j/6)]); pg.wait_for_timeout(30)
        T(cdp,'touchEnd',[]); pg.wait_for_timeout(500); p1=box(pg); r['title_touch_drag_px']=[round(p1['x']-p0['x']),round(p1['y']-p0['y'])]
        check(name,abs(p1['x']-p0['x'])+abs(p1['y']-p0['y'])>30,'title touch drag did not move panel')
        pg.locator('#cc-reset').tap(); pg.wait_for_timeout(300)
        # collapse while a control sits where the tab would be: tab must avoid controls
        pg.locator('#cc-fold').tap(); pg.wait_for_timeout(500); r['covered_collapsed_after_moves']=covered(pg); check(name,not r['covered_collapsed_after_moves'],'tab covers controls after moves')
        pg.locator('#cc-show').tap(); pg.wait_for_timeout(500)
        # move a control, save, reload, persist; then reopen customize
        p0=ctr(pg,'#tb-potion'); drag(cdp,pg,p0,(W*0.62,H*0.3)); saved=ctr(pg,'#tb-potion')
        r['covered_before_save']=covered(pg)
        if name=='844x390': pg.screenshot(path=f'{SH}/custom_panel_moved.png')
        pg.locator('#cc-save').tap(); pg.wait_for_timeout(400); r['state_after_save']=pg.evaluate('window.__game.state')
        pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1500)
        af=ctr(pg,'#tb-potion'); r['persist_ok']=abs(af[0]-saved[0])<2 and abs(af[1]-saved[1])<2; check(name,r['persist_ok'],'layout not persisted')
        pg.locator('#title [data-key=Customize]').tap(); pg.wait_for_timeout(700)
        r['covered_on_reopen']=covered(pg); check(name,not r['covered_on_reopen'],'panel covers controls on reopen')
        pg.locator('#cc-cancel').tap(); pg.wait_for_timeout(400); r['state_after_cancel']=pg.evaluate('window.__game.state')
        rep[name]=r; ctx.close()
    # left-handed layout
    ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=2,user_agent=UA)
    pg=ctx.new_page(); pg.on('console',lambda m: errors.append('lefty: '+m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append('lefty PAGEERROR '+str(e)))
    cdp=ctx.new_cdp_session(pg); open_cust(pg)
    pg.locator('.ctg',has_text='LEFT-HANDED').tap(); pg.wait_for_timeout(800)
    r={'covered_at_open':covered(pg)}; check('lefty',not r['covered_at_open'],'panel covers controls (left-handed)')
    pg.locator('#cc-fold').tap(); pg.wait_for_timeout(500); r['covered_collapsed']=covered(pg); check('lefty',not r['covered_collapsed'],'tab covers controls (left-handed)')
    pg.screenshot(path=f'{SH}/custom_panel_lefthanded_collapsed.png')
    pg.locator('#cc-show').tap(); pg.wait_for_timeout(500); pg.screenshot(path=f'{SH}/custom_panel_lefthanded_open.png')
    for k in ['stick','attack','pause']:
        panel_over(pg,cdp,k); c0=ctr(pg,CTRL[k]); drag(cdp,pg,c0,(422,215)); c1=ctr(pg,CTRL[k]); mv=round(((c1[0]-c0[0])**2+(c1[1]-c0[1])**2)**0.5)
        r[k+'_moved']=mv; check('lefty',mv>40,f'{k} stuck under panel'); r[k+'_covered_after']=covered(pg); check('lefty',not covered(pg),'panel covers controls after drop')
    rep['lefty_844x390']=r; ctx.close()
    b.close()
srv.shutdown(); print(json.dumps(rep,indent=1)); print('ERRORS',len(errors)); [print(' ',e[:300]) for e in errors[:12]]
print('FAILS',len(fails)); [print(' ',f) for f in fails]
