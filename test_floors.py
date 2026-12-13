# Floors 3-5 (season runs to floor 8; see test_floors_more.py): load each floor, boss uses its own attack patterns, kill boss via dev hook, descend (safe house -> next floor; floor 5 -> safe house -> 6), save/continue, draw calls.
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
TITLE={3:'Reliquary',4:'Slag Foundry',5:'Hollow Court'}; KIND={3:'cantor',4:'smelter',5:'king'}; NAME={3:'THE CANTOR',4:'THE SMELTER',5:'THE HOLLOW KING'}
ATTACKS={'cantor':{'hymnWind','hymn','bellWind'},'smelter':{'stompWind','lobWind','chargeWind','dash'},'king':{'sweepWind','shardWind','shards','lungeWind','lunge'}}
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
    for n in (3,4,5):
        play(pg); pg.evaluate(f'{g}.buildLevel({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(1500)
        sub=pg.inner_text('#floor-sub'); chk(f'f{n}_loaded_theme', TITLE[n].upper() in sub.upper() and pg.inner_text('#floor-n').startswith(f'FLOOR {n}'), sub)
        bs=pg.evaluate(g+'.bossSt'); chk(f'f{n}_boss_kind', bs and bs['kind']==KIND[n] and pg.evaluate("document.getElementById('boss-name').textContent")==NAME[n], bs)
        chk(f'f{n}_traps', pg.evaluate(g+'.traps.length')>0, pg.evaluate(g+'.traps.length'))
        md=pg.evaluate(g+'.Audio.debug().mode'); chk(f'f{n}_music_mode', md==f'floor{n}', md)
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,not MOB,'SEALED BY')
        # phone: at the pit edge the label sits above the short viewport and is not drawn (same as floors 1-2), so the sealed text is checked on desktop
        if not MOB: chk(f'f{n}_stair_label_sealed', ('SEALED BY '+NAME[n]) in lbl, lbl)
        # fight: boss must run its own patterns
        pg.evaluate("(()=>{ const g=window.__game, b=g.bossPos, r=g.L.stairs; const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)); g.teleport({x:cl(Math.floor(b.x-b.dir*4)+0.5,r.x+1.5,r.x+r.w-1.5),z:cl(Math.floor(b.z)+0.5,r.z+1.5,r.z+r.h-1.5)}); })()")  # stand inside the boss room (narrow rooms put 4 cells out at the wall)
        pg.wait_for_function(g+'.bossSt.active',timeout=150000); play(pg)
        seen=set(); calls=[]
        t0=time.time()
        while time.time()-t0<240:  # sim runs slowly under SwiftShader (worse with parallel suites); stop as soon as two attack patterns are seen
            play(pg); st=pg.evaluate(g+'.bossSt'); seen.add(st['st']); calls.append(pg.evaluate(g+'.drawCalls'))
            if len(seen & ATTACKS[KIND[n]])>=2: break
            pg.wait_for_timeout(250)
        chk(f'f{n}_boss_attack_patterns', len(seen & ATTACKS[KIND[n]])>=2, sorted(seen))
        R[f'f{n}_drawcalls_max']=max(calls); print('DRAWCALLS',n,max(calls),flush=True)
        # phase 2
        pg.evaluate("(()=>{ const b=window.__game.boss; b.hp=b.max*0.45; })()"); pg.wait_for_function(g+'.bossSt.phase2',timeout=30000)
        chk(f'f{n}_phase2', pg.evaluate(g+'.bossSt.phase2'))
        play(pg); pg.evaluate(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500)
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,True,'SAFE HOUSE'); chk(f'f{n}_stair_label_open', 'SAFE HOUSE' in lbl, lbl)
        play(pg); pg.evaluate(g+'.descend()')
        if True:  # the season now runs to floor 8: every floor 3-5 leads to the safe house
            pg.wait_for_function(f'{g}.inSafe&&{g}.depth==={n+1}',timeout=60000); pg.wait_for_timeout(800)
            sv=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v&&v.depth&&v.H; }catch(e){ return false; } }))||'null')")
            chk(f'f{n}_descend_to_safehouse_saved', pg.evaluate(g+'.inSafe') and sv and sv['depth']==n+1, sv and sv['depth'])
    # continue restores mid-season progress (safe house before floor 5)
    pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.buildSafe(4)'); pg.wait_for_timeout(800); pg.evaluate(g+'.save()')
    pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500)
    pg.evaluate(g+'.continueRun()'); pg.wait_for_timeout(1500)
    chk('continue_restores_depth4', pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.depth')==4, [pg.evaluate(g+'.inSafe'),pg.evaluate(g+'.depth')])
    pg.evaluate(g+'.descend()'); pg.wait_for_function(f'{g}.floor===4&&!{g}.inSafe',timeout=60000)
    chk('safehouse_descends_to_floor4', pg.evaluate(g+'.floor')==4 and 'SLAG FOUNDRY' in pg.inner_text('#floor-sub').upper(), pg.inner_text('#floor-sub'))
    b.close()
print('ERRORS',len(errs),errs[:5]); print('FAILS',len(fails),fails); print('RESULT',json.dumps(R))
print('ALL_OK' if not fails and not errs else 'SOME_FAIL')
