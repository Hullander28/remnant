# Mini map v2: bigger (x1.5), opacity .65, mid-right between floor info and the right-hand buttons; no overlaps. usage: python3 test_minimap_v2.py
import sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
fails=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:300],flush=True)
    if not ok: fails.append(name)
SIZES=sys.argv[1].split(',') if len(sys.argv)>1 else ['844','915','667','deck','desktop']
VP={'844':(844,390,True),'915':(915,412,True),'667':(667,375,True),'deck':(1280,800,True),'desktop':(1280,800,False)}
OLD={'844':72,'915':72,'667':72,'deck':84,'desktop':118}
g='window.__game'
def ov(a,b): return not (a['x']+a['w']<=b['x'] or b['x']+b['w']<=a['x'] or a['y']+a['h']<=b['y'] or b['y']+b['h']<=a['y'])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for S in SIZES:
        W,H,MOB=VP[S]; errs=[]
        ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB); pg=ctx.new_page()
        pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut&skipsafe=1',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000)
        pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
        pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(2500)
        mm=pg.evaluate(g+'.minimap'); r=mm['rect']
        rects=pg.evaluate("[...document.querySelectorAll('#floor,#touch button,.tbtn,[id^=tb-],#bossbar,#achv,#streak,#toast-msg')].filter(e=>{const s=getComputedStyle(e); const r=e.getBoundingClientRect(); return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0}).map(e=>{const r=e.getBoundingClientRect(); return {id:e.id||e.className,x:r.x,y:r.y,w:r.width,h:r.height}})")
        hits=[q['id'] for q in rects if ov(r,q)]
        fl=next((q for q in rects if q['id']=='floor'),None)
        chk(f'{S}_bigger', r['w']>=OLD[S]*1.38 and abs(r['w']-r['h'])<1, [r['w'],OLD[S]])
        chk(f'{S}_opacity_065', 0.6<=float(mm['opacity'])<=0.7, mm['opacity'])
        chk(f'{S}_no_overlap', not hits and r['x']+r['w']<=W and r['y']+r['h']<=H and r['x']>=W*0.6, {'hits':hits,'rect':r})
        chk(f'{S}_below_floor_info', fl is None or r['y']>=fl['y']+fl['h'], [r['y'], fl and fl['y']+fl['h']])
        btn=[q for q in rects if q['id']!='floor' and q['x']+q['w']>W-r['w']-40 and q['y']>r['y']]
        if btn:
            top=min(q['y'] for q in btn); gapA=r['y']-(fl['y']+fl['h']); gapB=top-(r['y']+r['h'])
            chk(f'{S}_centred_between', abs(gapA-gapB)<=12 and gapB>=4, [gapA,gapB])
        d=mm['dot']; chk(f'{S}_dot_inside', d and d['shown'] and float(d['opacity'])==1 and r['x']-2<=d['x']<=r['x']+r['w']+2 and r['y']-2<=d['y']<=r['y']+r['h']+2, d)
        chk(f'{S}_no_console_errors', not errs, errs[:3])
        for k in range(1,5):
            pg.evaluate(f"(()=>{{ const g=window.__game; const r=g.Lrooms[{k}]; if(r) g.teleport({{x:r.cx+0.5,z:r.cz+0.5}}); }})()"); pg.wait_for_timeout(700)
        pg.evaluate("(()=>{ const g=window.__game; const r=g.Lrooms[2]; g.teleport({x:r.cx+0.5,z:r.cz+0.5}); })()"); pg.wait_for_timeout(2500)
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(800)
        mm=pg.evaluate(g+'.minimap'); r=mm['rect']; d=mm['dot']; chk(f'{S}_dot_inside_after_explore', d and d['shown'] and r['x']-2<=d['x']<=r['x']+r['w']+2 and r['y']-2<=d['y']<=r['y']+r['h']+2, [d,mm['seen']])
        pg.screenshot(path=f'{ROOT}/shots/features/minimap_v2_{S}.png'); ctx.close()
    b.close()
print('FAILS',len(fails),fails); print('ALL_OK' if not fails else 'SOME_FAIL')
