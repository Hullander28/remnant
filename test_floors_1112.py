# Floors 11-12 (12 now leads to the safe house and floor 13; season ends on 15, see test_floors_1315.py): traps (grasping roots, crushers), boss patterns, trophies+forge uniques, bestiary, win on 12. Was: floors 9-10: traps (water slow, falling rafters), every boss attack incl. the Prelate's phase-2 wing dash; load each floor, boss uses its own attack patterns, kill boss via dev hook, descend (safe house -> next floor; floor 8 -> safe house -> 9), save/continue, draw calls.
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
TITLE={11:'Bone Orchard',12:'Clockwork Ossuary'}; KIND={11:'gardener',12:'horologist'}; NAME={11:'THE PALE GARDENER',12:'THE HOROLOGIST'}
ATTACKS={'gardener':{'rootWind','sporeWind','meteorWind','pullWind'},'horologist':{'emberSweepWind','novaWind','meteorWind'}}
P2ATT={'gardener':{'rootWind','sporeWind','meteorWind','pullWind'},'horologist':{'blinkWind','emberSweepWind','novaWind'}}
g='window.__game'
def stair_label(pg,wait=True,want=None):
    # The camera eases to the teleported hero (smoothDamp, slow frames under SwiftShader) and the label text refreshes once per rendered frame,
    # so wait until the label on screen shows the state we are asserting (a stale previous label would otherwise be read). The caller still asserts the exact text.
    js="(e=>e&&e.style.display!=='none'&&e.textContent?e.textContent:'')(document.querySelector('.lbl.exit'))"
    if wait:
        try: pg.wait_for_function('([w])=>{ const e=document.querySelector(".lbl.exit"); return !!(e&&e.style.display!=="none"&&e.textContent&&(!w||e.textContent.indexOf(w)>=0)); }',arg=[want],timeout=45000)
        except Exception: pass
    return pg.evaluate(js)
def play(pg):
    # level-ups from boss XP open the level menu (pauses the sim); close it like a player would
    for i in range(5):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut',timeout=120000); pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    for n in (11,12):
        play(pg); pg.evaluate(f'{g}.buildLevel({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(1500)
        sub=pg.inner_text('#floor-sub'); chk(f'f{n}_loaded_theme', TITLE[n].upper() in sub.upper() and pg.inner_text('#floor-n').startswith(f'FLOOR {n}'), sub)
        bs=pg.evaluate(g+'.bossSt'); chk(f'f{n}_boss_kind', bs and bs['kind']==KIND[n] and pg.evaluate("document.getElementById('boss-name').textContent")==NAME[n], bs)
        chk(f'f{n}_traps', pg.evaluate(g+'.traps.length')>0, pg.evaluate(g+'.traps.length'))
        md=pg.evaluate(g+'.Audio.debug().mode'); chk(f'f{n}_music_mode', md in ('floor10',f'floor{n}'), md)
        TK={11:'roots',12:'crusher'}[n]
        k=pg.evaluate("window.__game.traps.findIndex(t=>t.kind==='%s')"%TK); chk(f'f{n}_{TK}_trap_present', k>=0, k)
        pg.evaluate(g+'.god(false)')
        t_end=time.time()+300; st=None
        while time.time()<t_end:
            play(pg)
            pg.evaluate("(k=>{ const g=window.__game, t=g.traps[k]; g.teleport({x:t.x,z:t.z}); g.H.hp=Math.max(g.H.hp,g.H.maxHp*3); g.H.iframe=0; })(%d)"%k)
            st=pg.evaluate("(k=>{ const g=window.__game, t=g.traps[k]; return [t.hits||0,g.slowT]; })(%d)"%k)
            if st[0]>0: break
            pg.wait_for_timeout(200)
        chk(f'f{n}_{TK}_hits_hero', st and st[0]>0, st)
        if n==11: chk('f11_roots_hold_hero', st and st[1]>0.3, st)
        pg.evaluate(g+'.god(true)'); pg.evaluate("(()=>{ const H=window.__game.H; H.hp=H.maxHp; })()")
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,not MOB,'SEALED BY')
        # phone: at the pit edge the label sits above the short viewport and is not drawn (same as floors 1-2), so the sealed text is checked on desktop
        if not MOB: chk(f'f{n}_stair_label_sealed', ('SEALED BY '+NAME[n]) in lbl, lbl)
        # fight: boss must run its own patterns
        pg.evaluate("(()=>{ const g=window.__game, b=g.bossPos, r=g.L.stairs; const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)); g.teleport({x:cl(Math.floor(b.x-b.dir*4)+0.5,r.x+1.5,r.x+r.w-1.5),z:cl(Math.floor(b.z)+0.5,r.z+1.5,r.z+r.h-1.5)}); })()")  # stand inside the boss room (narrow rooms put 4 cells out at the wall)
        pg.wait_for_function(g+'.bossSt.active',timeout=150000); play(pg)
        seen=set(); calls=[]
        t0=time.time()
        while time.time()-t0<300:  # sim runs slowly under SwiftShader; stop once every phase-1 attack has been seen
            play(pg); st=pg.evaluate(g+'.bossSt'); seen.add(st['st']); calls.append(pg.evaluate(g+'.drawCalls'))
            if seen >= ATTACKS[KIND[n]]: break
            pg.wait_for_timeout(250)
        pg.screenshot(path=f'{ROOT}/shots/features/boss_f{n}_{SIZE}.png')
        chk(f'f{n}_boss_all_attacks', seen >= ATTACKS[KIND[n]], sorted(seen))
        R[f'f{n}_drawcalls_max']=max(calls); print('DRAWCALLS',n,max(calls),flush=True)
        if SIZE=='844': chk(f'f{n}_boss_fight_drawcalls_le_500', max(calls)<=500, max(calls))
        # phase 2
        pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.45; })()"); pg.wait_for_function(g+'.bossSt.phase2',timeout=30000)
        chk(f'f{n}_phase2', pg.evaluate(g+'.bossSt.phase2'))
        seen2=set(); t0=time.time()
        while time.time()-t0<300:
            play(pg); pg.evaluate("(()=>{ const b=window.__game.boss; if(b.hp<b.max*0.2) b.hp=b.max*0.45; })()"); st=pg.evaluate(g+'.bossSt'); seen2.add(st['st'])
            if len(seen2 & P2ATT[KIND[n]])>=3: break
            pg.wait_for_timeout(250)
        chk(f'f{n}_phase2_attacks', len(seen2 & P2ATT[KIND[n]])>=3, sorted(seen2))
        play(pg); pg.evaluate(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500)
        tr=pg.evaluate(g+'.trophies'); chk(f'f{n}_trophy_awarded', tr.get(KIND[n],0)>=1, tr)
        fu=pg.evaluate(f"{g}.forgeUnique('{KIND[n]}')"); chk(f'f{n}_forge_unique', fu and fu['rarity']=='legendary' and fu['unique']==KIND[n], fu)
        bl=pg.evaluate("(window.__game.META.best||{})['b:%s']||0"%KIND[n]); chk(f'f{n}_bestiary_boss_logged', bl>=1, bl)
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,True,'SAFE HOUSE'); chk(f'f{n}_stair_label_open', 'SAFE HOUSE' in lbl, lbl)
        play(pg); pg.evaluate(g+'.descend()')
        if True:
            pg.wait_for_function(f'{g}.inSafe&&{g}.depth==={n+1}',timeout=60000); pg.wait_for_timeout(800)
            sv=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v&&v.depth&&v.H; }catch(e){ return false; } }))||'null')")
            chk(f'f{n}_descend_to_safehouse_saved', pg.evaluate(g+'.inSafe') and sv and sv['depth']==n+1, sv and sv['depth'])
        else:
            pg.wait_for_function(g+".state==='won'",timeout=60000)
            chk('f12_win_screen', pg.evaluate(g+".state")=='won' and pg.is_visible('#win') and 'HOROLOGIST' in pg.inner_text('#win').upper(), pg.evaluate(g+'.state'))
    # floor 10 no longer ends the season: it leads to the safe house and floor 11
    pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(f'{g}.buildLevel(10)'); pg.wait_for_function(f'{g}.floor===10&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(1000); play(pg)
    pg.evaluate(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500); play(pg); pg.evaluate(g+'.descend()')
    pg.wait_for_function(f'{g}.inSafe&&{g}.depth===11',timeout=60000); chk('f10_leads_to_safehouse_then_11', pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.depth')==11, pg.evaluate(g+'.depth'))
    pg.evaluate(g+'.descend()'); pg.wait_for_function(f'{g}.floor===11&&!{g}.inSafe',timeout=60000)
    chk('safehouse_descends_to_floor11', 'ORCHARD' in pg.inner_text('#floor-sub').upper(), pg.inner_text('#floor-sub'))
    b.close()
print('ERRORS',len(errs),errs[:5]); print('FAILS',len(fails),fails); print('RESULT',json.dumps(R))
print('ALL_OK' if not fails and not errs else 'SOME_FAIL')
