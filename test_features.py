# Feature batch tests (gear rarity + affixes, ...). usage: python3 test_features.py [desktop|844]
import sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
W,H,MOB={'desktop':(1280,800,False),'844':(844,390,True),'deck':(1280,800,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; fails=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:300],flush=True)
    if not ok: fails.append(name)
g='window.__game'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    # old save (pre-affix items) must still load
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut',timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(1000)
    # (a) rarity tiers + affixes
    R=pg.evaluate("(()=>{ const G=window.__game; const out={}; for(const r of ['common','rare','epic','legendary']){ const it=G.makeGear('weapon',r); out[r]={n:it.aff.length,txt:G.statTxt(it)}; } return out; })()")
    chk('affix_counts', [R[k]['n'] for k in ('common','rare','epic','legendary')]==[0,1,2,3], R)
    chk('relic_label', 'RELIC' in R['legendary']['txt'] and R['common']['txt'].startswith('COMMON'), R['legendary']['txt'])
    v=pg.evaluate("(()=>{ const G=window.__game,H=G.H; const base=G.affSum('fury'); const it=G.makeGear('armor','epic'); it.aff=[{k:'fury',v:20},{k:'vigor',v:30}]; const hp0=H.maxHp; H.armor=G.cleanItem(it); G.recalc(); const e=G.enemies.find(e=>!e.dead); const h0=e.hp; G.damageEnemy(e,10); return {fury:G.affSum('fury'),vigor:G.affSum('vigor'),dhp:H.maxHp-hp0,dealt:+(h0-e.hp).toFixed(2)}; })()")
    chk('affixes_apply', v['fury']==20 and v['vigor']==30 and v['dhp']==30 and abs(v['dealt']-12)<0.01, v)
    rt=pg.evaluate("(()=>{ const G=window.__game; const old={kind:'weapon',rarity:'rare',name:'Old Pipe',val:12,lvl:2}; const c=G.cleanItem(old); return [c.aff.length, G.statTxt(c)]; })()")
    chk('old_items_without_affixes_ok', rt[0]==0 and 'RARE' in rt[1], rt)
    # (b) perfect dodge: only a late roll (first ~0.22 s of the roll) counts; slow-mo + empowered next hit
    pd=pg.evaluate("(()=>{ const G=window.__game,H=G.H; H.st='dodge'; H.dodgeT=0.4; H.perfect=false; G.perfectDodge(); const early=[G.empowered,G.perfectN]; H.st='dodge'; H.dodgeT=0.1; H.perfect=false; G.perfectDodge(); const late=[G.empowered,G.slowMo>0,G.perfectN]; H.st='free'; return {early,late}; })()")
    chk('perfect_dodge_only_late_roll', pd['early']==[False,0] and pd['late']==[True,True,1], pd)
    def swing():
        return pg.evaluate("""(()=>new Promise(res=>{ const G=window.__game,H=G.H; H.dex=-100; let e=G.enemies.find(x=>x.hpProbe); if(!e){ e=G.spawn('brute',H.x+1.1,H.z); e.hpProbe=true; } e.hp=e.max=99999; e.x=H.x+1.1; e.z=H.z; e.vx=e.vz=0; H.st='free'; G.__lh=null; const h0=e.hp; const before=G.lastHit; G.press('KeyJ'); const t0=performance.now(); const f=()=>{ if((G.lastHit&&G.lastHit!==before)||performance.now()-t0>20000) res([G.lastHit?G.lastHit.amt:0,G.empowered,G.lastHit?G.lastHit.emp:null]); else setTimeout(f,30); }; f(); }))()""")
    pg.evaluate("window.__game.H.hp=window.__game.H.maxHp"); pg.wait_for_timeout(1500)
    swing(); pg.wait_for_timeout(2500)  # consumes the empowered hit left over from the check above
    e1=swing(); pg.wait_for_timeout(2500)
    pg.evaluate("(()=>{ const G=window.__game; const e=G.enemies.find(x=>x.hpProbe); if(e){ e.x+=8; } })()"); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{ const G=window.__game,H=G.H; H.st='dodge'; H.dodgeT=0.05; H.perfect=false; G.perfectDodge(); H.st='free'; })()")
    emp_before=pg.evaluate(g+'.empowered')
    e2=swing()
    chk('empowered_set_before_swing', emp_before, emp_before)
    chk('empowered_hit_big_and_consumed', e1[0]>0 and e1[2]==False and e2[2]==True and e2[0]>2.2*e1[0] and e2[1]==False, [e1,e2])
    pg.screenshot(path=f'{ROOT}/shots/features/perfect_dodge_{SIZE}.png')
    # (e) kill streak: +10% gold/XP per 5 kills without being hit, shown small top-left, resets on hit
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(800)
    st=pg.evaluate("(()=>{ const G=window.__game,H=G.H; const x0=H.xp; let n=0; for(const e of G.enemies){ if(n>=10) break; if(!e.dead){ G.killEnemy(e); n++; } } return {n,streak:G.streak,mul:G.streakMul}; })()")
    pg.wait_for_timeout(600)
    vis=pg.evaluate("(()=>{ const e=document.getElementById('streak'); const r=e.getBoundingClientRect(); return {cls:e.className,txt:e.textContent,x:r.x,y:r.y,w:r.width,h:r.height,op:getComputedStyle(e).opacity}; })()")
    chk('streak_counts_and_multiplies', st['streak']==st['n']==10 and abs(st['mul']-1.2)<1e-9, st)
    chk('streak_shown_top_left_small', 'show' in vis['cls'] and vis['x']<W*0.3 and vis['y']<H*0.4 and vis['h']<30, vis)
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    pg.wait_for_timeout(2500); pg.screenshot(path=f'{ROOT}/shots/features/streak_{SIZE}.png')
    sv=pg.evaluate("(()=>{ const e=document.getElementById('streak'); const r=e.getBoundingClientRect(); const a=document.getElementById('achv'); const ar=a.getBoundingClientRect(); return {vis:getComputedStyle(e).visibility,op:getComputedStyle(e).opacity,y:r.y,achv:a.classList.contains('show'),ab:ar.bottom}; })()")
    chk('streak_visible_not_under_notification', sv['vis']=='visible' and float(sv['op'])>0.9 and (not sv['achv'] or sv['y']>=sv['ab']-2), sv)
    pg.evaluate("(()=>{ const G=window.__game,H=G.H; G.god(false); H.iframe=0; H.hp=H.maxHp; G.hurt(5); G.god(true); })()")
    chk('streak_resets_on_hit', pg.evaluate(g+'.streak')==0, pg.evaluate(g+'.streak'))
    # minimap hero dot: opaque, inside the faint map
    pg.wait_for_timeout(1500); mm=pg.evaluate(g+'.minimap'); d=mm['dot']; r_=mm['rect']
    chk('minimap_dot_opaque_inside', d and d['shown'] and float(d['opacity'])==1 and r_['x']-2<=d['x']<=r_['x']+r_['w']+2 and r_['y']-2<=d['y']<=r_['y']+r_['h']+2 and 0.35<=float(mm['opacity'])<=0.45, mm)
    pg.screenshot(path=f'{ROOT}/shots/features/minimap_dot_{SIZE}.png')
    # shop shows rarity + affixes
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    pg.evaluate(g+'.buildSafe(2,false)'); pg.wait_for_timeout(800)
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    pg.evaluate(g+'.teleport({x:33.5,z:39.3})'); pg.wait_for_timeout(500)
    try: pg.wait_for_function("window.__game.nearStation&&window.__game.nearStation.id==='shop'",timeout=20000)
    except Exception: pass
    if pg.evaluate(g+".state")!='station': pg.evaluate(g+".openStation('shop')")
    try: pg.wait_for_function("window.__game.state==='station'",timeout=20000)
    except Exception: pass
    pg.wait_for_timeout(600)
    txt=pg.inner_text('#station') if pg.is_visible('#station') else ''
    chk('shop_shows_rarity', any(k in txt for k in ('COMMON','RARE','EPIC','RELIC')), txt[:200])
    pg.screenshot(path=f'{ROOT}/shots/features/shop_rarity_{SIZE}.png')
    pass
    # (d) gold sink at Ossian's: temper (raise rarity) + re-roll weapon affixes
    pg.evaluate("(()=>{ const G=window.__game,H=G.H; H.gold=99999; H.weapon.rarity='common'; H.weapon.aff=[]; G.stationTab(0); })()"); pg.wait_for_timeout(500)
    def act(label):
        rows=pg.evaluate(g+'.stRows'); i=next((k for k,r in enumerate(rows) if r['btn']==label),-1)
        if i>=0: pg.evaluate(f'{g}.stationAct({i})'); pg.wait_for_timeout(400)
        return i
    w0=pg.evaluate("(()=>{ const w=window.__game.H.weapon; return [w.rarity,w.val,(w.aff||[]).length]; })()")
    rb=[r['btn'] for r in pg.evaluate(g+'.stRows')]; chk('sink_rows_at_top', rb[:1]==['TEMPER'], rb[:4])
    i1=act('TEMPER'); w1=pg.evaluate("(()=>{ const w=window.__game.H.weapon; return [w.rarity,w.val,w.aff.length]; })()")
    chk('temper_raises_rarity', i1>=0 and w1[0]=='rare' and w1[1]>w0[1] and w1[2]==1, [w0,w1])
    g0=pg.evaluate(g+'.H.gold'); a0=pg.evaluate("JSON.stringify(window.__game.H.weapon.aff)")
    i2=act('RE-ROLL'); g1=pg.evaluate(g+'.H.gold')
    chk('reroll_costs_gold', i2>=0 and g1<g0 and len(pg.evaluate("window.__game.H.weapon.aff"))==1, [g0,g1,a0,pg.evaluate("JSON.stringify(window.__game.H.weapon.aff)")])
    pg.screenshot(path=f'{ROOT}/shots/features/gold_sink_{SIZE}.png')
    # (c) boss trophy -> saved -> Ossian forges a unique relic
    pg.evaluate("window.__game.stationTab(0)"); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(800)
    pg.evaluate(g+'.killBoss()'); pg.wait_for_timeout(2500)
    tr=pg.evaluate(g+'.trophies'); chk('boss_drops_trophy', tr.get('warden')==1, tr)
    for _ in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
    pg.evaluate(g+'.buildSafe(2)'); pg.wait_for_timeout(800); pg.evaluate(g+'.save()')
    aff0=pg.evaluate("JSON.stringify(window.__game.H.weapon.aff)")
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    pg.evaluate(g+'.continueRun()'); pg.wait_for_function(g+".state==='play'&&"+g+".inSafe",timeout=60000); pg.wait_for_timeout(800)
    chk('trophy_and_affixes_survive_save', pg.evaluate(g+'.trophies').get('warden')==1 and pg.evaluate("JSON.stringify(window.__game.H.weapon.aff)")==aff0, [pg.evaluate(g+'.trophies'),aff0])
    pg.evaluate(g+'.god(true)'); pg.evaluate("window.__game.H.gold=5000"); pg.evaluate(g+".openStation('shop')"); pg.wait_for_timeout(700)
    rows=pg.evaluate(g+'.stRows'); fi=next((k for k,r in enumerate(rows) if r['btn']=='FORGE'),-1)
    chk('forge_row_at_top', 0<=fi<=1, [r['btn'] for r in rows][:5])
    pg.screenshot(path=f'{ROOT}/shots/features/forge_sink_rows_{SIZE}.png')
    if fi>=0: pg.evaluate(f'{g}.stationAct({fi})'); pg.wait_for_timeout(500)
    w=pg.evaluate("(()=>{ const w=window.__game.H.weapon; return [w.name,w.rarity,w.unique,w.aff.length]; })()")
    chk('forge_makes_unique_relic', w[0]=="Jailer's Keyring Flail" and w[1]=='legendary' and w[2]=='warden' and w[3]==2 and pg.evaluate(g+'.trophies').get('warden')==0, w)
    chk('no_console_errors', not errs, errs[:5])
    b.close()
print('FAILS',len(fails),fails); print('ALL_OK' if not fails else 'SOME_FAIL')
