# New minions: spawn plan, behaviours, bestiary, screenshots. usage: python3 test_minions.py [844|desktop]
import sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else '844'
W,H,MOB={'desktop':(1280,800,False),'844':(844,390,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; fails=[]
def chk(n,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+n+' '+json.dumps(info,default=str)[:400],flush=True)
    if not ok: fails.append(n)
g='window.__game'
def closelv(pg):
    for _ in range(6):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
CNT="(()=>{ const c={}; for(const e of window.__game.enemies){ c[e.variant]=(c[e.variant]||0)+1; } return c; })()"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB); pg=ctx.new_page()
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut&skipsafe=1&newfloors=1',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    plans={n:pg.evaluate(f'{g}.MINION_PLAN({n})') for n in [1,2,3,5,6,8,9,10,11,12]}
    chk('plan', plans[1]==['ossuarytick'] and plans[3]==['gloammoth','thurible'] and plans[6]==['shacklehound','gloammoth'] and plans[9]==['thurible','shacklehound'] and len(plans[12])==4, plans)
    allowed={1:{'ossuarytick'},2:{'ossuarytick'},3:{'gloammoth','thurible'},5:{'gloammoth','thurible'},6:{'shacklehound','gloammoth'},8:{'shacklehound','gloammoth'},9:{'thurible','shacklehound'},10:{'thurible','shacklehound'}}
    newk={'ossuarytick','gloammoth','thurible','shacklehound','mite'}
    for n in [1,2,3,5,6,8,9,10]:
        pg.evaluate(f'{g}.devFloor({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!'+g+'.inSafe',timeout=90000); pg.wait_for_timeout(1500); closelv(pg)
        c=pg.evaluate(CNT); got=set(c)&newk
        chk(f'f{n}_minions_spawned_per_plan', len(got)>0 and got<=allowed[n], c)
        if n in (1,3,6,9):
            pg.evaluate("(()=>{ const G=window.__game; const v="+json.dumps(sorted(allowed[n]))+"; const e=G.enemies.find(e=>v.includes(e.variant)); if(e){ G.teleport({x:e.x-2.5,z:e.z+2.5}); } })()")
            if n==1:
                for _ in range(30):
                    pg.wait_for_timeout(300)
                    if pg.evaluate("window.__game.enemies.some(e=>e.variant==='ossuarytick'&&!e.dead&&e.root.visible)"): break
            pg.wait_for_timeout(3500); closelv(pg)
            pg.screenshot(path=f'{ROOT}/shots/features/minions_f{n}_{SIZE}.png')
    # behaviours
    pg.evaluate(g+'.devFloor(3)'); pg.wait_for_function(g+'.floor===3&&!'+g+'.inSafe',timeout=90000); pg.wait_for_timeout(1200); closelv(pg)
    pg.evaluate("(()=>{ const G=window.__game; for(const e of G.enemies){ e.dead=true; e.root.visible=false; } const H=G.H; G.spawn('thurible',H.x+5,H.z); })()")
    sm=0; import time; t_end=time.time()+(150 if SIZE=='desktop' else 30)  # desktop SwiftShader sim runs ~0.15x real time
    while time.time()<t_end:
        pg.wait_for_timeout(300); closelv(pg); sm=max(sm,pg.evaluate(g+'.smokes'))
        if sm: break
    chk('imp_leaves_smoke', sm>0, sm)
    pg.evaluate(g+'.devFloor(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=90000); pg.wait_for_timeout(1200); closelv(pg)
    pg.evaluate("(()=>{ const G=window.__game; for(const e of G.enemies){ e.dead=true; } const H=G.H; G.spawn('ossuarytick',H.x+4,H.z); })()")
    seen=False; t_end=time.time()+(120 if SIZE=='desktop' else 30)
    while time.time()<t_end:
        pg.wait_for_timeout(200)
        if pg.evaluate("window.__game.enemies.some(e=>e.variant==='ossuarytick'&&e.st==='emerge')"): seen=True; break
    t_end=time.time()+(90 if SIZE=='desktop' else 20)
    while time.time()<t_end:
        pg.wait_for_timeout(300)
        if pg.evaluate("window.__game.enemies.some(e=>e.variant==='ossuarytick'&&!e.dead&&e.st!=='buried'&&e.st!=='emerge')"): break
    up=pg.evaluate("window.__game.enemies.some(e=>e.variant==='ossuarytick'&&!e.dead&&e.st!=='buried'&&e.st!=='emerge'&&e.root.visible)")
    chk('tick_burrows_then_emerges', seen and up, [seen,up])
    pg.evaluate("(()=>{ const G=window.__game; const e=G.enemies.find(e=>e.variant==='ossuarytick'&&!e.dead); if(e) G.killEnemy(e); })()")
    mites=pg.evaluate("window.__game.enemies.filter(e=>e.variant==='mite'&&!e.dead).length")
    chk('tick_splits_into_mites', mites==2, mites)
    best=pg.evaluate("Object.keys(window.__game.META.best)")
    chk('bestiary_logs_new_minions', any(k in best for k in ('ossuarytick','thurible','gloammoth','shacklehound')), best)
    chk('no_console_errors', not errs, errs[:5])
    b.close()
print('FAILS',len(fails),fails); print('ALL_OK' if not fails else 'SOME_FAIL')
