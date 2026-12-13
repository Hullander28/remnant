# Floors 6-8 (season finale on 8): load each floor, boss uses its own attack patterns, kill boss via dev hook, descend (safe house -> next floor; floor 8 -> win), save/continue, draw calls.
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
TITLE={6:'Bramble Crypt',7:'Frostbound Nave',8:'Starless Observatory'}; KIND={6:'briar',7:'rime',8:'astro'}; NAME={6:'THE BRIAR MATRON',7:'RIMEFANG',8:'THE ASTRONOMER'}
ATTACKS={'briar':{'rootWind','sporeWind','spores','seedWind','seeds'},'rime':{'lungeWindR','lungeR','rainWind','breathWind','breathTwo'},'astro':{'meteorWind','novaWind','nova','pullWind','pull','blinkWind','blinkFire'}}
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
    for n in (6,7,8):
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
        play(pg); pg.evaluate(g+".teleport('stairs')"); lbl=stair_label(pg,True,('END OF SEASON' if n==8 else 'SAFE HOUSE')); chk(f'f{n}_stair_label_open', ('END OF SEASON' if n==8 else 'SAFE HOUSE') in lbl, lbl)
        play(pg); pg.evaluate(g+'.descend()')
        if n<8:
            pg.wait_for_function(f'{g}.inSafe&&{g}.depth==={n+1}',timeout=60000); pg.wait_for_timeout(800)
            sv=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v&&v.depth&&v.H; }catch(e){ return false; } }))||'null')")
            chk(f'f{n}_descend_to_safehouse_saved', pg.evaluate(g+'.inSafe') and sv and sv['depth']==n+1, sv and sv['depth'])
        else:
            pg.wait_for_function(g+".state==='won'",timeout=60000)
            chk('f8_win_screen', pg.evaluate(g+".state")=='won' and pg.is_visible('#win') and 'ASTRONOMER' in pg.inner_text('#win').upper(), pg.evaluate(g+'.state'))
    # floor 5 no longer ends the season: it leads to the safe house and floor 6
    pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500)
    pg.evaluate(g+'.start()'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(f'{g}.buildLevel(5)'); pg.wait_for_function(f'{g}.floor===5&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(1000); play(pg)
    pg.evaluate(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500); play(pg); pg.evaluate(g+'.descend()')
    pg.wait_for_function(f'{g}.inSafe&&{g}.depth===6',timeout=60000); chk('f5_leads_to_safehouse_then_6', pg.evaluate(g+'.inSafe') and pg.evaluate(g+'.depth')==6, pg.evaluate(g+'.depth'))
    pg.evaluate(g+'.descend()'); pg.wait_for_function(f'{g}.floor===6&&!{g}.inSafe',timeout=60000)
    chk('safehouse_descends_to_floor6', 'BRAMBLE' in pg.inner_text('#floor-sub').upper(), pg.inner_text('#floor-sub'))
    b.close()
print('ERRORS',len(errs),errs[:5]); print('FAILS',len(fails),fails); print('RESULT',json.dumps(R))
print('ALL_OK' if not fails and not errs else 'SOME_FAIL')
