# PERFECT DODGE toast vs the broadcast notification: no overlap; streak below the toast. usage: python3 test_toast.py [844|667|desktop]
import sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
W,H,MOB={'desktop':(1280,800,False),'844':(844,390,True),'667':(667,375,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; fails=[]
def chk(n,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+n+' '+json.dumps(info,default=str)[:400],flush=True)
    if not ok: fails.append(n)
g='window.__game'
R="""(()=>{ const R=e=>{ const r=e.getBoundingClientRect(); return {t:r.top,b:r.bottom,l:r.left,r:r.right,vis:getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'&&parseFloat(getComputedStyle(e).opacity)>0.2,show:e.classList.contains('show')}; }; return {achv:R(document.getElementById('achv')),toast:R(document.getElementById('toast-msg')),streak:R(document.getElementById('streak')),tt:document.getElementById('toast-msg').textContent}; })()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB); pg=ctx.new_page()
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut&skipsafe=1',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(2500)
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    # notification + toast together: kills raise a broadcast moment, then a perfect dodge
    pg.evaluate("(()=>{ const G=window.__game; let k=0; for(const e of G.enemies){ if(!e.dead&&k<6){ G.killEnemy(e); k++; } } })()")
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    pg.evaluate("(()=>{ const G=window.__game,H=G.H; H.st='dodge'; H.dodgeT=0.05; H.perfect=false; G.perfectDodge(); H.st='free'; })()")
    for _ in range(80):
        if pg.evaluate("parseFloat(getComputedStyle(document.getElementById('toast-msg')).opacity)>0.9 && document.getElementById('achv').getBoundingClientRect().left>=9"): break
        pg.wait_for_timeout(100)
    pg.wait_for_timeout(300)
    m=pg.evaluate(R); a,t,st=m['achv'],m['toast'],m['streak']
    pg.screenshot(path=f'{ROOT}/shots/features/toast_perfect_{SIZE}.png')
    chk(f'{SIZE}_toast_visible', t['vis'] and 'PERFECT' in m['tt'], m)
    if a['show']:
        chk(f'{SIZE}_toast_below_notification', t['t']>=a['b']+2, [a,t])
    else:
        print('NOTE notification not showing', json.dumps(a),flush=True)
    if st['show'] and st['vis']:
        chk(f'{SIZE}_streak_clear_of_toast', st['t']>=t['b']+2, [t,st])
    # streak + toast: build a streak, then perfect dodge
    pg.evaluate("(()=>{ const G=window.__game; let k=0; for(const e of G.enemies){ if(!e.dead&&k<8){ G.killEnemy(e); k++; } } })()")
    pg.wait_for_timeout(6000)
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    pg.evaluate("(()=>{ const G=window.__game,H=G.H; H.st='dodge'; H.dodgeT=0.05; H.perfect=false; G.perfectDodge(); H.st='free'; })()")
    pg.wait_for_timeout(900)
    m=pg.evaluate(R); a,t,st=m['achv'],m['toast'],m['streak']; print('S2',json.dumps(m),flush=True)
    pg.screenshot(path=f'{ROOT}/shots/features/toast_streak_{SIZE}.png')
    if st['show'] and t['vis']: chk(f'{SIZE}_streak_below_toast2', st['t']>=t['b']+2 and (not a['show'] or t['t']>=a['b']+2), [a,t,st])
    chk(f'{SIZE}_no_console_errors', not errs, errs[:3])
    b.close()
print('FAILS',len(fails),fails); print('ALL_OK' if not fails else 'SOME_FAIL')
