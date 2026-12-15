# Map size (+25% area), mini map and phone draw calls on floors 1-10.
# usage: python3 test_mapsize.py [desktop|844]
import os, sys, time, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else '844'
W,H,MOB={'desktop':(1600,900,False),'844':(844,390,True),'667':(667,375,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; fails=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:300],flush=True)
    if not ok: fails.append(name)
g='window.__game'
def ov(a,b): return not (a['x']+a['w']<=b['x'] or b['x']+b['w']<=a['x'] or a['y']+a['h']<=b['y'] or b['y']+b['h']<=a['y'])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    pg.evaluate(g+(os.environ.get('DSC')=='1' and '.newRunOpt({descent:true})' or '.start()')); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    import os
    FL=[int(x) for x in os.environ.get("FL","1,2,3,4,5,6,7,8,9,10").split(",")]
    for n in FL:
        t0=time.time(); pg.evaluate(f'{g}.buildLevel({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000); bt=time.time()-t0
        pg.wait_for_timeout(1200)
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
        info=pg.evaluate("(()=>{ const L=window.__game.L; let a=0; for(const v of L.grid) if(v) a++; return {rooms:L.rooms.length,area:a,boss:[L.stairs.w,L.stairs.h],enemies:window.__game.enemies.length,traps:(window.__game.traps||[]).length}; })()")
        mm=pg.evaluate(g+'.minimap')
        chk(f'f{n}_minimap_visible', mm and mm['visible'] and mm['seen']>0, mm)
        d=mm and mm.get('dot'); r_=mm and mm['rect']
        chk(f'f{n}_minimap_dot_opaque_inside', d and d['shown'] and float(d['opacity'])==1 and r_['x']-2<=d['x']<=r_['x']+r_['w']+2 and r_['y']-2<=d['y']<=r_['y']+r_['h']+2, d)
        chk(f'f{n}_minimap_faint', mm and 0.6<=float(mm['opacity'])<=0.7, mm and mm['opacity'])
        rects=pg.evaluate("[...document.querySelectorAll('#floor,#hpwrap,#hud .bar,#stick,#touch button,.tbtn,#btnPause,#bossbar,#toasts')].filter(e=>{const s=getComputedStyle(e); return s.display!=='none'&&s.visibility!=='hidden'}).map(e=>{const r=e.getBoundingClientRect(); return {id:e.id||e.className,x:r.x,y:r.y,w:r.width,h:r.height}}).filter(r=>r.w>0&&r.h>0)")
        hits=[r['id'] for r in rects if ov(mm['rect'],r)]
        chk(f'f{n}_minimap_no_overlap', not hits and mm['rect']['x']+mm['rect']['w']<=W and mm['rect']['y']+mm['rect']['h']<=H, {'hits':hits,'rect':mm['rect']})
        chk(f'f{n}_boss_room_same_size', info['boss'][0]<=16 and info['boss'][1]<=15, info['boss'])
        calls=[]
        rooms=pg.evaluate("window.__game.L.rooms.filter(r=>r!==window.__game.L.stairs).map(r=>[r.cx,r.cz]).concat([[window.__game.L.stairs.cx,window.__game.L.stairs.cz]])")
        pg.evaluate("window.__home=window.__game.enemies.map(e=>[e,e.x,e.z])")
        for (x,z) in rooms:
            # put every enemy back at its spawn point so samples measure the floor as a player meets it (god-mode hero would otherwise drag the whole floor along)
            pg.evaluate(f"(()=>{{ for(const [e,ex,ez] of window.__home){{ e.x=ex; e.z=ez; e.vx=0; e.vz=0; }} const H=window.__game.H; H.x={x}; H.z={z}; }})()")
            try: pg.wait_for_function("(([x,z])=>{ const c=window.__game.camDbg; return Math.hypot(c[5]-x,c[6]-z)<1.5; })",arg=[x,z],timeout=30000)  # let the eased camera arrive before sampling
            except Exception: pass
            pg.wait_for_timeout(900)
            bad=pg.evaluate("(()=>{ const G=window.__game,H=G.H; const c=G.cam3.position; if(isFinite(c.x)) return null; const nanH=Object.entries(H).filter(([k,v])=>typeof v==='number'&&!isFinite(v)).map(([k])=>k); const tr=(G.traps||[]).filter(t=>Math.hypot(t.x-H.x,t.z-H.z)<10).map(t=>t.kind+'@'+t.x.toFixed(1)+','+t.z.toFixed(1)); const en=G.enemies.filter(e=>!isFinite(e.x)||!isFinite(e.vx)).map(e=>e.type); return {nanH,tr,en,H:[H.x,H.z,H.st],boss:[G.boss.x,G.boss.z]}; })()")
            if bad: print('NAN',x,z,json.dumps(bad),flush=True); fails.append('nan_f%d'%n); continue
            dc=pg.evaluate(g+".drawCalls")
            if dc>=430:
                print('BIG',dc,pg.evaluate("(()=>{ const G=window.__game,H=G.H,sc=G.scene; const cam=G.cam3; const fr=new cam.constructor().constructor; let en=0,enm=0,oth=0; const kinds={}; for(const o of sc.children){ if(!o.visible) continue; const d=Math.hypot(o.position.x-H.x,o.position.z-H.z); const e=G.enemies.find(e=>e.root===o); let n=0; o.traverseVisible(c=>{ if(c.isMesh) n++; }); if(d<16){ if(e){ en++; enm+=n; kinds[e.type]=(kinds[e.type]||0)+n; } else oth+=n; } } return {en,enm,oth,kinds}; })()"),flush=True)
            calls.append((dc,0))
        print("CALLS",calls,pg.evaluate("[window.__game.renderer&&window.__game.renderer.info.render.calls, window.__game.state, window.__game.boss&&window.__game.boss.active, window.__game.inSafe]"),flush=True)
        print('TOP',pg.evaluate("(()=>{ const G=window.__game, sc=G.scene, H=G.H; const out=[]; for(const o of sc.children){ if(!o.visible) continue; let n=0; o.traverseVisible(c=>{ if(c.isMesh) n++; }); if(n>5) out.push([n,o.type,Math.round(o.position.x),Math.round(o.position.z),G.enemies.some(e=>e.root===o)?'E:'+G.enemies.find(e=>e.root===o).type+(G.enemies.find(e=>e.root===o).dead?'(dead)':''):'']); } out.sort((a,b)=>b[0]-a[0]); return ['H',Math.round(H.x),Math.round(H.z),'cam',Math.round(G.cam3.position.x),Math.round(G.cam3.position.z),out.length,out.slice(0,12)]; })()"),flush=True)
        pg.wait_for_timeout(500); print('NOSHADOW',pg.evaluate(g+'.drawCalls'),flush=True); pg.evaluate(g+'.rdr.shadowMap.enabled=true')
        mm2=pg.evaluate(g+'.minimap')
        print('FLOOR',n,json.dumps(info),'build_s=%.1f'%bt,'calls_max',max(c[0] for c in calls),'seen',mm2['seen'],'stairSeen',mm2['stairSeen'],flush=True)
        chk(f'f{n}_drawcalls_le_500', max(c[0] for c in calls)<=500 if MOB else True, max(c[0] for c in calls))
        if MOB: pg.screenshot(path=f'shots/floors/mapsize_f{n}_minimap.png')
    pg.evaluate(f'{g}.buildLevel(10)'); pg.wait_for_timeout(500)
    chk('no_console_errors', not errs, errs[:5])
    b.close()
print('FAILS',len(fails),fails); print('ALL_OK' if not fails else 'SOME_FAIL')
