# Floors 13-15 (season finale on 15): traps (shatter glass, lightning rods + stand-still strikes, throne sigils), boss patterns incl. Vanity reflections, Conductor phase 2, Sovereign three phases, trophies+forge uniques, bestiary, win on 15, floor 12 -> safe house -> 13.: traps (grasping roots, crushers), boss patterns, trophies+forge uniques, bestiary, win on 12. Was: floors 9-10: traps (water slow, falling rafters), every boss attack incl. the Prelate's phase-2 wing dash; load each floor, boss uses its own attack patterns, kill boss via dev hook, descend (safe house -> next floor; floor 8 -> safe house -> 9), save/continue, draw calls.
# usage: python3 test_floors.py [desktop|844]
import sys, time, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
W,H,MOB={'desktop':(1600,900,False),'844':(844,390,True)}[SIZE]
ROOT='/workspace/games/remnant/game'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=s.serve_forever,daemon=True).start(); P=s.server_address[1]
errs=[]; fails=[]; R={}
def chk(name,ok,info=None):
    R[name]=bool(ok)
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:300],flush=True)
    if not ok: fails.append(name)
TITLE={13:'Mirror Gallery',14:'Storm Spire',15:'Remnant Throne'}; KIND={13:'vanity',14:'conductor',15:'remnant'}; NAME={13:'VANITY',14:'CONDUCTOR',15:'SOVEREIGN'}
ATTACKS={'vanity':{'meteorWind','emberSweepWind','blinkWind','novaWind'},'conductor':{'meteorWind','rootWind','pullWind','novaWind'},'remnant':{'emberSweepWind','coalWind','rootWind'}}
TK={13:'shatter',14:'rod',15:'sigil'}
g='window.__game'
def stair_label(pg,wait=True,want=None):
    js="(e=>e&&e.style.display!=='none'&&e.textContent?e.textContent:'')(document.querySelector('.lbl.exit'))"
    if wait:
        try: pg.wait_for_function('([w])=>{ const e=document.querySelector(".lbl.exit"); return !!(e&&e.style.display!=="none"&&e.textContent&&(!w||e.textContent.indexOf(w)>=0)); }',arg=[want],timeout=45000)
        except Exception: pass
    return pg.evaluate(js)
def play(pg):
    for i in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
def count(pg,v): return pg.evaluate("window.__game.enemies.filter(e=>e.variant==='%s'&&!e.dead&&e.hp>0).length"%v)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=13&nocut',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    chk('last_floor_is_15', pg.evaluate(g+'.LAST_FLOOR')==15, pg.evaluate(g+'.LAST_FLOOR'))
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    for n in (13,14,15):
        play(pg); pg.evaluate(f'{g}.buildLevel({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(1500)
        sub=pg.inner_text('#floor-sub'); chk(f'f{n}_loaded_theme', TITLE[n].upper() in sub.upper() and pg.inner_text('#floor-n').startswith(f'FLOOR {n}'), sub)
        bs=pg.evaluate(g+'.bossSt'); bn=pg.evaluate("document.getElementById('boss-name').textContent")
        chk(f'f{n}_boss_kind', bs and bs['kind']==KIND[n] and NAME[n] in bn.upper(), [bs,bn])
        tk=TK[n]; k=pg.evaluate("window.__game.traps.findIndex(t=>t.kind==='%s')"%tk); chk(f'f{n}_{tk}_trap_present', k>=0, [k,pg.evaluate(g+'.traps.length')])
        pg.evaluate(g+'.god(false)')
        t_end=time.time()+300; st=None
        while time.time()<t_end and k>=0:
            play(pg)
            pg.evaluate("(k=>{ const g=window.__game, t=g.traps[k]; g.teleport({x:t.x+(t.kind==='rod'?1:0),z:t.z}); g.H.hp=Math.max(g.H.hp,g.H.maxHp*3); g.H.iframe=0; })(%d)"%k)
            st=pg.evaluate("(k=>{ const g=window.__game, t=g.traps[k]; return [t.hits||0,(g.still&&g.still.n)||0]; })(%d)"%k)
            if st[0]>0: break
            pg.wait_for_timeout(200)
        chk(f'f{n}_{tk}_hits_hero', st and st[0]>0, st)
        if n==14:
            # Storm Spire: standing still calls a lightning strike
            t_end=time.time()+240; sn=0
            while time.time()<t_end:
                play(pg); pg.evaluate("(()=>{ const H=window.__game.H; H.hp=Math.max(H.hp,H.maxHp*3); H.iframe=0; })()")
                sn=pg.evaluate("(window.__game.still&&window.__game.still.n)||0")
                if sn>0: break
                pg.wait_for_timeout(300)
            chk('f14_still_strike_hits', sn>0, sn)
        pg.evaluate(g+'.god(true)'); pg.evaluate("(()=>{ const H=window.__game.H; H.hp=H.maxHp; })()")
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,not MOB,'SEALED BY')
        if not MOB: chk(f'f{n}_stair_label_sealed', 'SEALED BY' in lbl and NAME[n] in lbl.upper(), lbl)
        pg.evaluate("(()=>{ const g=window.__game, b=g.bossPos, r=g.L.stairs; const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)); g.teleport({x:cl(Math.floor(b.x-b.dir*4)+0.5,r.x+1.5,r.x+r.w-1.5),z:cl(Math.floor(b.z)+0.5,r.z+1.5,r.z+r.h-1.5)}); })()")
        pg.wait_for_function(g+'.bossSt.active',timeout=150000); play(pg)
        seen=set(); calls=[]; t0=time.time()
        while time.time()-t0<300:
            play(pg); pg.evaluate("(()=>{ const b=window.__game.boss; if(b.hp<b.max*0.7) b.hp=b.max*0.95; })()")
            st=pg.evaluate(g+'.bossSt'); seen.add(st['st']); calls.append(pg.evaluate(g+'.drawCalls'))
            if seen >= ATTACKS[KIND[n]]: break
            pg.wait_for_timeout(250)
        pg.screenshot(path=f'{ROOT}/shots/features/boss_f{n}_{SIZE}.png')
        chk(f'f{n}_boss_all_attacks', seen >= ATTACKS[KIND[n]], sorted(seen))
        if n==13:
            pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.6; })()"); pg.wait_for_timeout(1500); play(pg)
            t0=time.time(); c=0
            while time.time()-t0<60:
                c=count(pg,'reflection')
                if c>=2: break
                pg.wait_for_timeout(300)
            chk('f13_vanity_splits_66', c>=2, c)
            for i in range(30): calls.append(pg.evaluate(g+'.drawCalls')); pg.wait_for_timeout(150)
            pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.3; })()"); pg.wait_for_timeout(1500); play(pg)
            t0=time.time()
            while time.time()-t0<60:
                c=count(pg,'reflection')
                if c>=4: break
                pg.wait_for_timeout(300)
            chk('f13_vanity_splits_33', c>=4, c)
            for i in range(30): calls.append(pg.evaluate(g+'.drawCalls')); pg.wait_for_timeout(150)
        if n==14:
            pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.45; })()"); pg.wait_for_function(g+'.bossSt.phase2',timeout=60000)
            chk('f14_phase2', pg.evaluate(g+'.bossSt.phase2'))
        if n==15:
            pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.6; })()")
            try: pg.wait_for_function("(window.__game.boss.rph||0)>=1",timeout=150000)
            except Exception: pass
            chk('f15_phase2_crown_shatters', pg.evaluate("window.__game.boss.rph||0")>=1, pg.evaluate("window.__game.boss.rph||0"))
            seen2=set(); t0=time.time()
            while time.time()-t0<200:
                play(pg); pg.evaluate("(()=>{ const b=window.__game.boss; if(b.hp<b.max*0.4) b.hp=b.max*0.6; })()"); seen2.add(pg.evaluate(g+'.bossSt.st')); calls.append(pg.evaluate(g+'.drawCalls'))
                if len([s for s in seen2 if s.endswith('Wind')])>=3: break
                pg.wait_for_timeout(250)
            chk('f15_phase2_attacks', len([s for s in seen2 if s.endswith('Wind')])>=3, sorted(seen2))
            pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.3; })()")
            try: pg.wait_for_function("(window.__game.boss.rph||0)>=2",timeout=60000)
            except Exception: pass
            pg.wait_for_timeout(1500); play(pg)
            chk('f15_phase3_plate_falls', pg.evaluate("window.__game.boss.rph||0")>=2, pg.evaluate("window.__game.boss.rph||0"))
            ob=0; t0=time.time()
            while time.time()-t0<60:
                ob=count(pg,'oathbound')
                if ob>=2: break
                pg.wait_for_timeout(300)
            chk('f15_oathbound_guard', ob>=2, ob)
            for i in range(40): calls.append(pg.evaluate(g+'.drawCalls')); pg.wait_for_timeout(150)
            pg.screenshot(path=f'{ROOT}/shots/features/boss_f15_p3_{SIZE}.png')
        R[f'f{n}_drawcalls_max']=max(calls); print('DRAWCALLS',n,max(calls),flush=True)
        if SIZE=='844': chk(f'f{n}_boss_fight_drawcalls_le_500', max(calls)<=500, max(calls))
        play(pg); pg.evaluate(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500)
        if n==15: pg.screenshot(path=f'{ROOT}/shots/features/finale_f15_{SIZE}.png')
        tr=pg.evaluate(g+'.trophies'); chk(f'f{n}_trophy_awarded', tr.get(KIND[n],0)>=1, tr)
        fu=pg.evaluate(f"{g}.forgeUnique('{KIND[n]}')"); chk(f'f{n}_forge_unique', fu and fu['rarity']=='legendary' and fu['unique']==KIND[n], fu)
        bl=pg.evaluate("(window.__game.META.best||{})['b:%s']||0"%KIND[n]); chk(f'f{n}_bestiary_boss_logged', bl>=1, bl)
        want='END OF SEASON' if n==15 else 'SAFE HOUSE'
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,True,want); chk(f'f{n}_stair_label_open', want in lbl, lbl)
        play(pg); pg.evaluate(g+'.descend()')
        if n<15:
            pg.wait_for_function(f'{g}.inSafe&&{g}.depth==={n+1}',timeout=60000); pg.wait_for_timeout(800)
            sv=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v&&v.depth&&v.H; }catch(e){ return false; } }))||'null')")
            chk(f'f{n}_descend_to_safehouse_saved', pg.evaluate(g+'.inSafe') and sv and sv['depth']==n+1, sv and sv['depth'])
        else:
            pg.wait_for_function(g+".state==='won'",timeout=60000)
            wt=pg.inner_text('#win') if pg.is_visible('#win') else ''
            chk('f15_win_screen', pg.evaluate(g+".state")=='won' and 'SOVEREIGN' in wt.upper(), wt[:200])
            pg.screenshot(path=f'{ROOT}/shots/features/win_f15_{SIZE}.png')
    # floor 12 no longer ends the season: safe house then floor 13
    pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(f'{g}.buildLevel(12)'); pg.wait_for_function(f'{g}.floor===12&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(1000); play(pg)
    pg.evaluate(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500); play(pg); pg.evaluate(g+'.descend()')
    pg.wait_for_function(f'{g}.inSafe&&{g}.depth===13',timeout=60000); chk('f12_leads_to_safehouse_then_13', pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.depth')==13, pg.evaluate(g+'.depth'))
    pg.evaluate(g+'.descend()'); pg.wait_for_function(f'{g}.floor===13&&!{g}.inSafe',timeout=60000)
    chk('safehouse_descends_to_floor13', 'MIRROR' in pg.inner_text('#floor-sub').upper(), pg.inner_text('#floor-sub'))
    b.close()
print('ERRORS',len(errs),errs[:5]); print('FAILS',len(fails),fails); print('RESULT',json.dumps(R))
print('ALL_OK' if not fails and not errs else 'SOME_FAIL')
