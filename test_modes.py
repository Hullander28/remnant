# Hardcore / New Game+ (f) and bestiary (g). usage: python3 test_modes.py [desktop|844]
import sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
SIZE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
import os; os.makedirs(ROOT+'/shots/features',exist_ok=True) if False else None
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
g='window.__game'
def closelv(pg):
    for _ in range(6):
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()'); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    url=f'http://127.0.0.1:{P}/index.html?test=1&seed=11&nocut'
    pg.goto(url,timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    t0=pg.evaluate("[document.getElementById('t-mode').textContent, getComputedStyle(document.getElementById('t-ng')).display]")
    chk('title_has_mode_toggle_ng_hidden', t0[0]=='HARDCORE: OFF' and t0[1]=='none', t0)
    pg.click('#t-mode')
    try: pg.wait_for_function(g+'.pendingHC===true',timeout=15000)
    except Exception: pass
    pg.wait_for_timeout(1500)
    t1=pg.evaluate("[document.getElementById('t-mode').textContent, window.__game.pendingHC, document.getElementById('t-mode').getBoundingClientRect().height]")
    chk('hardcore_toggle_on', t1[0].endswith('HARDCORE: ON') and t1[1]==True and t1[2]>=36, t1)
    pg.screenshot(path=f'{ROOT}/shots/features/title_hardcore_{SIZE}.png')
    # Hardcore run
    pg.evaluate(g+'.newRunOpt({hc:true})'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(800)
    fr=pg.evaluate("[window.__game.FR.gold, window.__game.floorRow(1).gold, window.__game.hardcore, document.getElementById('floor-n').textContent]")
    chk('hardcore_gold_bonus_and_tag', fr[2]==True and abs(fr[0]-fr[1]*1.25)<1e-6 and 'HARDCORE' in fr[3], fr)
    pg.evaluate(g+'.buildSafe(2)'); pg.wait_for_timeout(600); pg.evaluate(g+'.save()')
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(600)
    pg.evaluate(g+'.continueRun()'); pg.wait_for_function(g+".state==='play'&&"+g+".inSafe",timeout=60000); pg.wait_for_timeout(600)
    chk('hardcore_survives_save', pg.evaluate(g+'.hardcore')==True, pg.evaluate(g+'.hardcore'))
    pg.evaluate(g+'.buildLevel(2)'); pg.wait_for_function(g+'.floor===2&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(600)
    pg.evaluate(g+'.god(false)'); pg.evaluate(g+".die('test')"); pg.wait_for_timeout(1500)
    d=pg.evaluate("[window.__game.state, localStorage.getItem('remnant.save.v1'), document.getElementById('dead-stats').textContent, getComputedStyle(document.getElementById('d-retry')).display]")
    chk('hardcore_death_erases_save', d[0]=='dead' and d[1] is None and 'HARDCORE' in d[2] and d[3]=='none', d)
    pg.screenshot(path=f'{ROOT}/shots/features/hardcore_dead_{SIZE}.png')
    # Normal run, win -> NG+ unlocked with carry-over
    pg.evaluate(g+'.newRunOpt({hc:false})'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate("(()=>{ const H=window.__game.H; H.lvl=9; H.str=4; H.weapon={kind:'weapon',rarity:'epic',name:'Test Cleaver',val:40,lvl:1,aff:[{k:'fury',v:9}]}; })()")
    pg.evaluate(g+'.finishWin()'); pg.wait_for_timeout(1500)
    m=pg.evaluate("(()=>{ const m=window.__game.meta(); return [m.ng, m.carry&&m.carry.weapon&&m.carry.weapon.name, m.wins, window.__game.state, document.getElementById('win-txt').textContent]; })()")
    chk('win_unlocks_ng_plus', m[0]==1 and m[1]=='Test Cleaver' and m[2]>=1 and 'NEW GAME+1' in m[4], m)
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(800)
    t2=pg.evaluate("[getComputedStyle(document.getElementById('t-ng')).display, document.getElementById('t-ng').textContent]")
    chk('title_shows_ng_plus', t2[0]!='none' and t2[1]=='NEW GAME+1', t2)
    pg.screenshot(path=f'{ROOT}/shots/features/title_ngplus_{SIZE}.png')
    pg.click('#t-ng'); pg.wait_for_function(g+".state==='play'",timeout=60000); pg.evaluate(g+'.god(true)')
    pg.evaluate(g+'.buildLevel(1)'); pg.wait_for_function(g+'.floor===1&&!'+g+'.inSafe',timeout=60000); pg.wait_for_timeout(800)
    n=pg.evaluate("(()=>{ const G=window.__game; return [G.ngLvl, G.H.weapon.name, G.H.lvl, G.FR.hp/G.floorRow(1).hp, G.FR.dmg/G.floorRow(1).dmg, G.H.weapon.aff.length]; })()")
    chk('ng_plus_carries_gear_and_is_harder', n[0]==1 and n[1]=='Test Cleaver' and n[2]==9 and abs(n[3]-1.5)<1e-6 and abs(n[4]-1.3)<1e-6 and n[5]==1, n)
    if pg.evaluate("'bossesLogged' in window.__game"):
        # Bestiary
        closelv(pg)
        b0=pg.evaluate("(()=>{ const G=window.__game; const before=JSON.stringify(G.META.best); let k=0; for(const e of G.enemies){ if(k>=3) break; if(!e.dead&&e!==G.boss){ G.killEnemy(e); k++; } } return [before, JSON.stringify(G.META.best), k]; })()")
        chk('kills_logged_in_bestiary', b0[1]!=b0[0] and b0[2]==3, b0)
        closelv(pg)
        bd=pg.evaluate("(()=>{ const G=window.__game; const e=G.enemies.find(e=>!e.dead&&e!==G.boss&&!e.elite); const k=e.type; const d0=G.bestDmg(e); for(let i=0;i<30;i++) G.logKill(k); return [k,d0,G.bestDmg(e)]; })()")
        chk('studied_adds_damage', bd[2]>=1.05 and bd[2]>bd[1]-1e-9, bd)
        hp0=pg.evaluate(g+'.H.maxHp'); pg.evaluate(g+'.killBoss()'); pg.wait_for_timeout(2500); closelv(pg)
        bl=pg.evaluate("[window.__game.bossesLogged(), window.__game.H.maxHp]")
        chk('boss_logged_adds_hp', bl[0]==1 and bl[1]>=round(hp0*1.03)-1, [hp0,bl])
        pg.evaluate(g+'.buildSafe(2)'); pg.wait_for_timeout(800); closelv(pg)
        pg.evaluate(g+".press('Escape')"); pg.wait_for_timeout(500)
        pg.click('#pause button[data-key=Bestiary]')
        try: pg.wait_for_function("document.getElementById('best').classList.contains('show')",timeout=20000)
        except Exception: pass
        pg.wait_for_timeout(800)
        bv=pg.evaluate("(()=>{ const p=document.getElementById('best'); const r=p.getBoundingClientRect(); const x=p.querySelector('.best-x').getBoundingClientRect(); return {show:p.classList.contains('show'),rows:p.querySelectorAll('.brow').length,known:p.querySelectorAll('.brow:not(.unk)').length,top:r.top,bottom:r.bottom,btnH:x.height,btnBottom:x.bottom,sum:document.getElementById('best-sum').textContent}; })()")
        chk('bestiary_opens_from_pause_in_safe_house', bv['show'] and bv['rows']==29 and 'BOSSES 1/15' in bv['sum'] and bv['known']>=2 and bv['top']>=0 and bv['bottom']<=H+1 and bv['btnH']>=40, bv)
        pg.screenshot(path=f'{ROOT}/shots/features/bestiary_{SIZE}.png')
        pg.evaluate(g+".press('Escape')")
        try: pg.wait_for_function("!document.getElementById('best').classList.contains('show')",timeout=20000)
        except Exception: pass
        pg.wait_for_timeout(400)
        chk('escape_closes_bestiary_first', pg.evaluate("!document.getElementById('best').classList.contains('show')") and pg.evaluate(g+'.state')=='pause', pg.evaluate(g+'.state'))
        pg.evaluate(g+".press('Escape')"); pg.wait_for_timeout(400)
        pg.evaluate(g+'.save()'); best=pg.evaluate("JSON.stringify(window.__game.META.best)")
        pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(600)
        chk('bestiary_persists', pg.evaluate("JSON.stringify(window.__game.META.best)")==best, best)
    # old save without a mode field still loads as a normal run
    pg.evaluate("(()=>{ const s=JSON.parse(localStorage.getItem('remnant.save.v1')); delete s.mode; delete s.H.trophies; localStorage.setItem('remnant.save.v1',JSON.stringify(s)); })()")
    pg.reload(); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(600)
    pg.evaluate(g+'.continueRun()'); pg.wait_for_function(g+".state==='play'&&"+g+".inSafe",timeout=60000); pg.wait_for_timeout(600)
    chk('old_save_loads_normal', pg.evaluate("[window.__game.hardcore, window.__game.ngLvl]")==[False,0], pg.evaluate("[window.__game.hardcore, window.__game.ngLvl]"))
    chk('no_console_errors', not errs, errs[:5])
    b.close()
print('FAILS',len(fails),fails); print('ALL_OK' if not fails else 'SOME_FAIL')
