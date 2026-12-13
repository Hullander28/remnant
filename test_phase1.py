# Phase 1 test: safe house, shop, materials, workbench, weapon levels, difficulty, save/continue.
# Usage: python3 test_phase1.py [desktop|667|844|915|all]
import os, sys, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); 
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=functools.partial(Q,directory=ROOT)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
SH=os.path.join(ROOT,'shots','phase1'); os.makedirs(SH,exist_ok=True)
VP={'desktop':(1280,800,False),'667':(667,375,True),'844':(844,390,True),'915':(915,412,True)}
which=sys.argv[1] if len(sys.argv)>1 else 'all'
names=list(VP) if which=='all' else [which]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
allok=True
def run(name):
    W,Hh,mob=VP[name]; R={}; errors=[]; fails=[]
    def chk(k,cond,val=None):
        R[k]=val if val is not None else bool(cond)
        if not cond: fails.append(k)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
        ctx=b.new_context(viewport={'width':W,'height':Hh},is_mobile=mob,has_touch=mob,device_scale_factor=1)
        pg=ctx.new_page(); pg.on('console',lambda m: errors.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errors.append('PAGEERROR '+str(e)))
        url=f'http://127.0.0.1:{PORT}/index.html?test=1&seed=7'
        pg.goto(url,timeout=120000); pg.evaluate('localStorage.removeItem("remnant.save.v1")'); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1500)
        chk('continue_hidden_without_save', not pg.is_visible('#t-cont'))
        if mob: pg.tap('#t-new')
        else: pg.keyboard.press('Enter')
        pg.wait_for_timeout(1200)
        g='window.__game'
        try: pg.wait_for_function("window.__game.state==='play'",timeout=10000)  # slow SwiftShader frames
        except Exception: pass
        chk('safe_on_start', pg.evaluate(g+'.state')=='play' and pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.depth')==1, [pg.evaluate(g+'.state'),pg.evaluate(g+'.inSafe'),pg.evaluate(g+'.depth')])
        pg.evaluate(g+'.god(true)'); pg.evaluate(g+'.H.gold=900; Object.assign('+g+'.H.mats,{scrap:60,bone:30,cloth:30,gear:30,core:6})')
        if name in('desktop','844'): pg.wait_for_timeout(600); pg.screenshot(path=f'{SH}/{name}_safehouse.png')
        # walk-up interaction at the shop
        st=pg.evaluate('(()=>{ const s=window.__game; return null; })()')
        pg.evaluate(g+'.teleport({x:33.5,z:39.3})'); pg.wait_for_timeout(500)
        try: pg.wait_for_function("window.__game.nearStation&&window.__game.nearStation.id==='shop'",timeout=6000); pg.wait_for_timeout(200)  # slow SwiftShader frames: wait for the per-frame proximity update
        except Exception: pass
        ns=pg.evaluate(g+'.nearStation&&'+g+'.nearStation.id'); chk('near_shop_prompt', ns=='shop' and pg.is_visible('#prompt'), ns)
        if mob: pg.tap('#prompt')
        else: pg.keyboard.press('KeyE')
        pg.wait_for_timeout(400)
        try: pg.wait_for_function("window.__game.state==='station'",timeout=6000); pg.wait_for_timeout(200)
        except Exception: pass
        chk('shop_open', pg.evaluate(g+'.state')=='station' and pg.is_visible('#station'), pg.evaluate(g+'.stState'))
        rows=pg.evaluate(g+'.stRows'); g0=pg.evaluate(g+'.H.gold'); p0=pg.evaluate(g+'.H.potions')
        # buy a gear item (index of first gear row) by tapping/clicking its button
        idx=next((i for i,r in enumerate(rows) if r['btn']=='BUY' and r['ok'] and i>=2),None)
        if idx is None: print('ROWS',rows,'ERR',errors,'R',R); raise SystemExit(1)
        sel=f'#st-list [data-act="{idx}"]'
        pg.locator(sel).scroll_into_view_if_needed()
        (pg.tap(sel) if mob else pg.click(sel)); pg.wait_for_timeout(300)
        g1=pg.evaluate(g+'.H.gold'); chk('buy_gear_spends_gold', g1<g0, [g0,g1])
        pg.screenshot(path=f'{SH}/{name}_shop.png')
        # sell tab
        pg.evaluate(g+'.H.bag.push({kind:"armor",rarity:"rare",name:"Test Plate",val:20,lvl:1})')
        (pg.tap('.stab[data-tab="1"]') if mob else pg.click('.stab[data-tab="1"]')); pg.wait_for_timeout(300)
        nb=pg.evaluate(g+'.H.bag.length'); (pg.tap('#st-list [data-act="0"]') if mob else pg.click('#st-list [data-act="0"]')); pg.wait_for_timeout(300)
        g2=pg.evaluate(g+'.H.gold'); chk('sell_gives_gold', g2>g1 and pg.evaluate(g+'.H.bag.length')==nb-1, [g1,g2])
        if mob: pg.tap('.st-x')
        else: pg.keyboard.press('Escape')
        pg.wait_for_timeout(300)
        try: pg.wait_for_function("window.__game.state==='play'",timeout=6000); pg.wait_for_timeout(150)
        except Exception: pass  # slow SwiftShader frames
        chk('shop_closed', pg.evaluate(g+'.state')=='play')
        # workbench: build pouch via station + controller-style keys
        pg.evaluate(g+'.teleport({x:44,z:38.5})'); pg.wait_for_timeout(500)
        try: pg.wait_for_function("window.__game.nearStation&&window.__game.nearStation.id==='bench'",timeout=6000)  # slow frames
        except Exception: pass
        chk('near_bench', pg.evaluate(g+'.nearStation&&'+g+'.nearStation.id')=='bench', pg.evaluate(g+'.nearStation&&'+g+'.nearStation.id'))
        pg.evaluate(g+'.openStation("bench")'); pg.wait_for_timeout(300)
        try: pg.wait_for_function("window.__game.state==='station'",timeout=6000); pg.wait_for_timeout(150)
        except Exception: pass  # slow SwiftShader frames
        
        pm0=pg.evaluate(g+'.H.potMax'); (pg.tap('#st-list [data-act="0"]') if mob else pg.keyboard.press('Enter')); pg.wait_for_timeout(300)
        try: pg.wait_for_function("window.__game.H.upg.pouch===1",timeout=4000); pg.wait_for_timeout(150)
        except Exception: pass  # slow SwiftShader frames
        
        chk('build_pouch', pg.evaluate(g+'.H.upg.pouch')==1 and pg.evaluate(g+'.H.potMax')>pm0, [pm0,pg.evaluate(g+'.H.potMax')])
        rows=pg.evaluate(g+'.stRows'); kidx=[i for i,r in enumerate(rows) if 'ennel' in r['name']]
        if kidx: pg.evaluate(g+f'.stationAct({kidx[0]})')
        chk('build_kennel', pg.evaluate(g+'.H.upg.kennel')==1)
        pg.screenshot(path=f'{SH}/{name}_workbench.png')
        pg.evaluate(g+'.stationTab(1)'); pg.wait_for_timeout(200)
        for _ in range(2): (pg.tap('#st-list [data-act="0"]') if mob else pg.click('#st-list [data-act="0"]')); pg.wait_for_timeout(250)
        chk('weapon_lv3', pg.evaluate(g+'.H.weapon.lvl')==3, pg.evaluate(g+'.H.weapon.lvl'))
        pg.screenshot(path=f'{SH}/{name}_weapon_level.png')
        pg.evaluate(g+'.stationAct(-1)'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        pg.evaluate(g+'.teleport({x:40,z:40})'); pg.wait_for_timeout(500)
        if name in('desktop','844'): pg.screenshot(path=f'{SH}/{name}_safehouse_built.png')
        # descend via the stairwell trigger
        pg.evaluate(g+'.teleport("stairs")'); pg.wait_for_timeout(2500)
        for _ in range(30):  # slow machines: wait for the fade + level build instead of a fixed delay
            if not pg.evaluate(g+'.inSafe'): break
            pg.wait_for_timeout(500)
        chk('descend_to_floor1', not pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.floor')==1, [pg.evaluate(g+'.inSafe'),pg.evaluate(g+'.floor')])
        F1=pg.evaluate('(()=>{ const g=window.__game; const e=g.enemies; return {FR:g.FR, n:e.length, hp:(e.filter(x=>x.type=="ghoul"&&!x.elite).map(x=>x.max)[0]||0), props:g.props.length, caches:g.caches.length}; })()')
        R['floor1']={k:F1['FR'][k] for k in ('hp','dmg','atk','pack','elite','timer')}; R['floor1'].update(n=F1['n'],avgHp=round(F1['hp'],1),props=F1['props'],caches=F1['caches'])
        # materials: drop and walk over
        for _ in range(20):
            if pg.evaluate(g+'.state')=='levelup': pg.keyboard.press('Escape')
            if pg.evaluate(g+'.state')=='play' and float(pg.evaluate("document.getElementById('fade').style.opacity||0"))==0: break
            pg.wait_for_timeout(250)
        pg.wait_for_timeout(500)
        m0=pg.evaluate('JSON.stringify(window.__game.H.mats)'); s0=pg.evaluate(g+'.stats.matsGot')
        pg.evaluate(g+'.dropMat("core",1)'); pg.evaluate(g+'.dropMat("gear",2)'); pg.wait_for_timeout(250)
        if name in('desktop','844'): pg.screenshot(path=f'{SH}/{name}_materials.png')
        for _ in range(12):
            if pg.evaluate(g+'.stats.matsGot')>=s0+3: break
            pg.wait_for_timeout(300)
        pg.wait_for_timeout(1500)
        for _ in range(30):
            if pg.evaluate(g+'.state')=='levelup': pg.keyboard.press('Escape')
            if pg.evaluate(g+'.stats.matsGot')>=s0+3: break
            pg.wait_for_timeout(300)
        chk('materials_collected', pg.evaluate(g+'.stats.matsGot')>=s0+3, [s0,pg.evaluate(g+'.stats.matsGot')])
        def attack(sx,sy):
            if mob:
                bb=pg.locator('#tb-attack').bounding_box()
                for _ in range(4): pg.touchscreen.tap(bb['x']+bb['width']/2,bb['y']+bb['height']/2); pg.wait_for_timeout(200)
            else:
                pg.mouse.move(sx,sy)
                for _ in range(4): pg.mouse.down(); pg.wait_for_timeout(120); pg.mouse.up(); pg.wait_for_timeout(120)
        for attempt in range(3):
            bp=pg.evaluate(g+'.breakNearestProp()')
            if not bp: break
            pg.evaluate(g+f'.teleport({{x:{bp["x"]+0.95},z:{bp["z"]}}})'); pg.wait_for_timeout(200)
            sc=pg.evaluate(g+f'.toScreen({bp["x"]},0.5,{bp["z"]})'); attack(sc[0],sc[1]); pg.wait_for_timeout(1500)
            if pg.evaluate(g+'.stats.propsBroken')>=1: break
        chk('prop_breaks', pg.evaluate(g+'.stats.propsBroken')>=1, pg.evaluate(g+'.stats.propsBroken'))
        # weapon lv3 bleed: attack an enemy
        for _ in range(4):
            if pg.evaluate(g+'.state')!='levelup': break
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        bt0=pg.evaluate(g+'.stats.bleedTicks')
        pg.evaluate('(()=>{ for(const e of window.__game.enemies){ e.hp=e.max=5000; } })()')
        for attempt in range(6):
            e=pg.evaluate('(()=>{ const g=window.__game; const e=g.enemies.find(x=>!x.dead); return e?[e.x,e.z]:null; })()')
            if not e: break
            pg.evaluate(g+f'.teleport({{x:{e[0]+0.9},z:{e[1]}}})'); pg.wait_for_timeout(150)
            e=pg.evaluate('(()=>{ const g=window.__game; const e=g.enemies.find(x=>!x.dead); return e?g.toScreen(e.x,1,e.z):null; })()')
            if not e: break
            for _ in range(3):
                if pg.evaluate(g+'.state')!='levelup': break
                pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
            attack(e[0],e[1])
            pg.wait_for_timeout(1300)
            if pg.evaluate(g+'.stats.bleedTicks')>bt0: break
        chk('bleed_ticks_at_lv3', pg.evaluate(g+'.stats.bleedTicks')>bt0, pg.evaluate(g+'.stats.bleedTicks'))
        # hidden cache pickup
        for _ in range(4):
            if pg.evaluate(g+'.state')!='levelup': break
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        cc=pg.evaluate('(()=>{ const c=window.__game.caches.find(x=>!x.dead); return c?[c.x,c.z]:null; })()')
        cf0=pg.evaluate(g+'.stats.cachesFound')
        if cc:
            pg.evaluate(g+f'.teleport({{x:{cc[0]+1.6},z:{cc[1]}}})'); pg.wait_for_timeout(300)
            pg.evaluate(g+f'.teleport({{x:{cc[0]},z:{cc[1]}}})'); pg.wait_for_timeout(700)
        pg.wait_for_timeout(800)
        for _ in range(10):
            if pg.evaluate(g+'.stats.cachesFound')>cf0: break
            pg.wait_for_timeout(300)
        chk('cache_picked_up', cc is not None and pg.evaluate(g+'.stats.cachesFound')>cf0, [cf0,pg.evaluate(g+'.stats.cachesFound'),pg.evaluate(g+'.caches.length')])
        if name in('desktop','844'): pg.screenshot(path=f'{SH}/{name}_cache_opened.png')
        pg.wait_for_timeout(1500)
        # weapon Lv7 fire edge and Lv10 chain shock in combat
        def clear_levelup():
            for _ in range(4):
                if pg.evaluate(g+'.state')!='levelup': break
                pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        clear_levelup()
        def fight(level,stat,tries=8):
            clear_levelup()
            pg.evaluate(g+f'.H.weapon.lvl={level}')
            s0=pg.evaluate(g+f'.stats.{stat}')
            for _ in range(tries):
                e=pg.evaluate('(()=>{ const g=window.__game; const es=g.enemies.filter(x=>!x.dead); if(!es.length) return null; const nb=e=>es.filter(o=>o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<4).length; es.sort((a,b)=>(nb(b)>0)-(nb(a)>0)||Math.hypot(a.x-g.H.x,a.z-g.H.z)-Math.hypot(b.x-g.H.x,b.z-g.H.z)); return [es[0].x,es[0].z]; })()')
                if not e: break
                pg.evaluate(g+f'.teleport({{x:{e[0]+0.9},z:{e[1]}}})'); pg.wait_for_timeout(150)
                sc=pg.evaluate('(()=>{ const g=window.__game; const es=g.enemies.filter(x=>!x.dead); if(!es.length) return null; const nb=e=>es.filter(o=>o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<4).length; es.sort((a,b)=>(nb(b)>0)-(nb(a)>0)||Math.hypot(a.x-g.H.x,a.z-g.H.z)-Math.hypot(b.x-g.H.x,b.z-g.H.z)); return g.toScreen(es[0].x,1,es[0].z); })()')
                if not sc: break
                for _ in range(3):
                    if pg.evaluate(g+'.state')!='levelup': break
                    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
                attack(sc[0],sc[1]); pg.wait_for_timeout(500)
                if pg.evaluate(g+f'.stats.{stat}')>s0: break
            return [s0,pg.evaluate(g+f'.stats.{stat}')]
        fr=fight(7,'fireHits'); chk('fire_edge_lv7_fires', fr[1]>fr[0], fr)
        if name in('desktop',): pg.screenshot(path=f'{SH}/{name}_fire_edge.png')
        pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_timeout(600); pg.evaluate(g+'.god(true)')
        alive=pg.evaluate('window.__game.enemies.filter(x=>!x.dead).length')
        cr=fight(10,'chainHits',12); chk('chain_shock_lv10_fires', cr[1]>cr[0], cr+[alive])
        if name in('desktop',): pg.screenshot(path=f'{SH}/{name}_chain_shock.png')
        # floor 2 scaling
        pg.evaluate(g+'.buildLevel(2)'); pg.wait_for_timeout(500)
        F2=pg.evaluate('(()=>{ const g=window.__game; const e=g.enemies; return {FR:g.FR, n:e.length, hp:(e.filter(x=>x.type=="ghoul"&&!x.elite).map(x=>x.max)[0]||0)}; })()')
        R['floor2']={k:F2['FR'][k] for k in ('hp','dmg','atk','pack','elite','timer')}; R['floor2'].update(n=F2['n'],avgHp=round(F2['hp'],1))
        chk('difficulty_scales', F2['FR']['hp']>F1['FR']['hp'] and F2['FR']['dmg']>F1['FR']['dmg'] and F2['FR']['timer']<F1['FR']['timer'] and F2['hp']>F1['hp'] and F2['n']>=F1['n'])
        # save, reload, continue
        pg.evaluate(g+'.buildSafe(2,true)'); pg.wait_for_timeout(400)
        snap=pg.evaluate('(()=>{ const H=window.__game.H; return {gold:H.gold,lvl:H.weapon.lvl,pouch:H.upg.pouch,kennel:H.upg.kennel,core:H.mats.core}; })()')
        pg.reload(); pg.wait_for_function('window.__ready===true',timeout=180000); pg.wait_for_timeout(1200)
        chk('continue_visible', pg.is_visible('#t-cont'))
        pg.screenshot(path=f'{SH}/{name}_title_continue.png')
        (pg.tap('#t-cont') if mob else pg.click('#t-cont')); pg.wait_for_timeout(1500)
        try: pg.wait_for_function("window.__game.state==='play'&&window.__game.inSafe",timeout=10000); pg.wait_for_timeout(150)
        except Exception: pass  # slow SwiftShader frames
        
        snap2=pg.evaluate('(()=>{ const H=window.__game.H; return {gold:H.gold,lvl:H.weapon.lvl,pouch:H.upg.pouch,kennel:H.upg.kennel,core:H.mats.core}; })()')
        chk('continue_restores', snap==snap2 and pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.depth')==2, [snap,snap2])
        if mob: pg.wait_for_timeout(500); pg.screenshot(path=f'{SH}/{name}_mobile_safehouse.png')
        R['perf']=pg.evaluate(g+'.perfStats()') if pg.evaluate('typeof window.__game.perfStats')=='function' else None
        b.close()
    R['errors']=errors[:8]; R['fails']=fails
    print(name, json.dumps(R)); return not fails and not errors
for n in names:
    ok=run(n); allok=allok and ok
print('ALL_OK' if allok else 'SOME_FAIL')
