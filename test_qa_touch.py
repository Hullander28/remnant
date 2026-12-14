# Alfred QA fixes (Dec 14): touch targets >=44px, one-line XP label without [L] on touch, touch column in pause help,
# no THREE 'value of undefined' warnings on floors 1-15, props kept clear of the stairwell (seed 777 + 11) on floors 1-15.
# usage: python3 test_qa_touch.py [844|desktop]
import sys, time, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else '844'
W,H,MOB={'desktop':(1600,900,False),'844':(844,390,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; warns=[]; fails=[]; R={}
def chk(name,ok,info=None):
    R[name]=bool(ok); print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:300],flush=True)
    if not ok: fails.append(name)
g='window.__game'
def boxes(pg,sel): return pg.evaluate("(s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(e=>{ const r=e.getBoundingClientRect(); return [e.id||e.className||e.tagName,Math.round(r.width),Math.round(r.height),Math.round(r.top),Math.round(r.bottom)]; }).filter(b=>b[1]>0&&b[2]>0))",sel)
STAIR_CLEAR="(()=>{ const L=window.__game.L, P=L.pit, N=94; let bad=[]; for(let j=P.z0-2;j<P.z1+2;j++) for(let i=P.x0-2;i<P.x1+2;i++){ if(L.grid[j*N+i]===3) bad.push([i,j]); } return bad; })()"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
    def oncon(m):
        if m.type=='error': errs.append(m.text)
        if m.type=='warning' and 'value of undefined' in m.text: warns.append(m.text)
    pg.on('console',oncon)
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=777&nocut',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    if MOB:
        tb=boxes(pg,'#title .ub'); chk('title_buttons_ge_44', tb and min(x[2] for x in tb)>=44, tb)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)'); pg.wait_for_timeout(1200)
    if MOB:
        hb=pg.evaluate("[...document.querySelectorAll('#tc [id^=tb-]')].filter(e=>!/n$/.test(e.id)).map(e=>{ const r=e.getBoundingClientRect(); return [e.id,Math.round(r.width),Math.round(r.height)]; }).filter(b=>b[1]>0)")
        chk('hud_small_buttons_ge_44', hb and min(min(x[1],x[2]) for x in hb)>=44, hb)
    # XP label at a high level with unspent points
    pg.evaluate("(()=>{ const H=window.__game.H; H.lvl=10; H.xp=301; H.pts=27; })()"); pg.wait_for_timeout(1500)
    xt=pg.evaluate("(()=>{ const s=document.querySelector('#xp span'); const r=s.getBoundingClientRect(); return {t:s.textContent,h:r.height,lh:parseFloat(getComputedStyle(s).fontSize),w:s.scrollWidth,cw:s.clientWidth}; })()")
    one=xt['h']<=xt['lh']*1.6+2
    if MOB: chk('xp_label_one_line_no_L_hint', one and '[L]' not in xt['t'] and '27 PTS' in xt['t'], xt)
    else: chk('xp_label_desktop_keeps_L_hint', one and '[L]' in xt['t'], xt)
    pg.screenshot(path=f'{ROOT}/shots/features/qa_xp_{SIZE}.png')
    # level-up rows
    pg.evaluate(g+'.openLevel()'); pg.wait_for_timeout(600)
    lr=boxes(pg,'#lvlup .row'); chk('levelup_rows_ge_44' if MOB else 'levelup_rows_present', lr and (not MOB or min(x[2] for x in lr)>=44) and max(x[4] for x in lr)<=H, lr)
    lb=boxes(pg,'#lvlup .ub'); chk('levelup_fits_screen', lb and max(x[4] for x in lb)<=H+1, lb)
    pg.screenshot(path=f'{ROOT}/shots/features/qa_levelup_{SIZE}.png'); pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(400)
    # pause menu
    pg.evaluate(g+".press('Escape')"); pg.wait_for_timeout(800)
    pb=boxes(pg,'#pause .ub'); sl=boxes(pg,'#pause .snd input')
    tc=pg.evaluate("[...document.querySelectorAll('#pause .ctl .tcol')].filter(e=>getComputedStyle(e).display!=='none').length")
    tbox=pg.evaluate("(()=>{ const r=document.querySelector('#pause .tbox').getBoundingClientRect(); return [Math.round(r.top),Math.round(r.bottom)]; })()")
    if MOB:
        chk('pause_buttons_toggle_ge_44', pb and min(x[2] for x in pb)>=44, pb)
        chk('pause_sliders_ge_44', sl and min(x[2] for x in sl)>=44, sl)
        chk('pause_touch_column_shown', tc>=10, tc)
    else: chk('pause_touch_column_hidden_desktop', tc==0, tc)
    chk('pause_fits_screen', pb and max(x[4] for x in pb+sl)<=H+1, [tbox,pb,sl])
    pg.screenshot(path=f'{ROOT}/shots/features/qa_pause_{SIZE}.png'); pg.evaluate(g+".press('Escape')"); pg.wait_for_timeout(500)
    # floors 1-15: no 'undefined' material warnings; no blocking prop within 2 cells of the pit (seed 777, then seed 11 via reload)
    for seed in (777,11):
        if seed!=777:
            pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed={seed}&nocut',timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500)
            pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
        bad={}
        for n in range(1,16):
            pg.evaluate(f'{g}.buildLevel({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(400)
            bc=pg.evaluate(STAIR_CLEAR)
            if bc: bad[n]=bc
        chk(f'stairs_clear_of_props_seed{seed}', not bad, bad)
    chk('no_undefined_material_warnings', len(warns)==0, [len(warns)]+warns[:2])
    b.close()
print('ERRORS',len(errs),errs[:5]); print('FAILS',len(fails),fails); print('RESULT',json.dumps(R))
print('ALL_OK' if not fails and not errs else 'SOME_FAIL')
