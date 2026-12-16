# GD-10 stage 2 test: Weapon Runes.  usage: python3 test_gd10_runes.py [844|desktop] [section ...]
# sections: data econ fx rewards ui save calls shots
import os, sys, time, json, threading, http.server, functools, subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
MODE=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] in ('844','desktop') else '844'
ALL=['data','econ','fx','rewards','ui','save','calls']
SECS=[a for a in sys.argv[1:] if a not in ('844','desktop')] or ALL
MOB=(MODE=='844'); VP=(844,390) if MOB else (1280,800)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
fails=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:420],flush=True)
    if not ok: fails.append(name)
def chrome_free(maxs=6000):
    t=time.time()
    while time.time()-t<maxs:
        if subprocess.run("pgrep -f '[o]pt/google/chrome/chrome --disable' | wc -l",shell=True,capture_output=True,text=True).stdout.strip()=='0': return True
        time.sleep(1)
    return False
g='window.__game'
if not chrome_free(): print('chrome busy'); sys.exit(2)
errs=[]
JSLIB="""
window.T10={
 arena(n,desc){ const G=window.__game; if(desc){ G.newRunOpt({descent:true}); } G.devFloor(n); for(const e of G.enemies){ if(e.root.parent) e.root.parent.remove(e.root); } G.enemies.length=0; G.Ep.reset();
   let best=null; for(const r of G.Lrooms){ if(r===G.L.stairs||r===G.L.start) continue; if(!best||r.w*r.h>best.w*best.h) best=r; } const cx=best.x+best.w/2, cz=best.z+best.h/2; G.setH({god:false,maxHp:100000,hp:100000,x:cx,z:cz,px:cx,pz:cz,vx:0,vz:0,st:'free',iframe:0}); return {room:[best.x,best.z,best.w,best.h],cx,cz}; },
 free(x,z){ const G=window.__game; return !G.solid(Math.floor(x),Math.floor(z)); },
 pw(type,x,z,ids,keepcd){ const G=window.__game; const e=G.spawnPowered(type,x,z,ids); e.awake=true; e.st='chase'; if(!keepcd) e.cd=1e9; e.hp=e.max=1e9; return e; },
 hero(x,z){ const G=window.__game; G.setH({x,z,px:x,pz:z,vx:0,vz:0}); },
 run(max,pred){ const G=window.__game; for(let i=0;i<max;i++){ G.stepN(1); if(pred&&pred()) return i+1; } return -1; },
 hp(){ return window.__game.H.hp; }
};
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    def page(q='nocut',seed=777,clear=True,ls=None):
        ctx=b.new_context(viewport={'width':VP[0],'height':VP[1]},is_mobile=MOB,has_touch=MOB); pg=ctx.new_page()
        pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.on('console',lambda m: errs.append('console:'+m.text[:200]) if m.type=='error' and 'favicon' not in m.text else None)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed={seed}&hero=m&'+q,timeout=120000)
        if clear or ls is not None:
            pg.evaluate('localStorage.clear()')
            if ls: pg.evaluate("o=>{ for(const k in o) localStorage.setItem(k,o[k]); }",ls)
            pg.reload(timeout=120000)
        pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(600)
        pg.evaluate(JSLIB)
        return ctx,pg
    def play(pg):
        pg.evaluate(g+".start()"); pg.wait_for_function(g+".state==='play'||"+g+".state==='levelup'",timeout=120000); pg.wait_for_timeout(500)
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
    E=lambda pg,js,*a: pg.evaluate(js,*a) if a else pg.evaluate(js)
    def rate(pg,pred,steps=1200):
        return pg.evaluate("([m,p])=>T10.run(m,new Function('return '+p))",[steps,pred])
    # ------------------------------------------------------------------ table

    def fresh(pg,fl=2):
        a=pg.evaluate("n=>T10.arena(n)",fl)
        pg.evaluate("()=>{ const G=window.__game; G.H.runes=G.cleanRunes(null); G.H.weapon.lvl=1; G.setH({god:true,aimX:1,aimZ:0,rot:Math.PI/2,gold:0,shards:0,st:'free'}); G.Rn.reset(); }")
        return a['cx'],a['cz']
    def setr(pg,ids,rk):
        pg.evaluate("([ids,rk])=>{ const G=window.__game; const o={own:{},sock:[null,null,null],boss:{}}; ids.forEach((id,i)=>{ o.own[id]=rk; o.sock[i]=id; }); G.H.runes=G.cleanRunes(o); G.H.weapon.lvl=ids.length>2?8:ids.length>1?4:1; }",[ids,rk])
    def foe(pg,x,z,hp=1e7):
        return pg.evaluate("([x,z,hp])=>{ const G=window.__game; const e=G.spawnAt('ghoul',x,z); e.awake=true; e.st='chase'; e.cd=1e9; e.hp=e.max=hp; e.S={...e.S,spd:0}; window.__f=(window.__f||[]); window.__f.push(e); return window.__f.length-1; }",[x,z,hp])
    HP="i=>window.__f[i].hp"
    # ------------------------------------------------------------------ data
    if 'data' in SECS:
        ctx,pg=page(); play(pg)
        r=pg.evaluate("()=>{ const G=window.__game; const ids=G.RUNE_IDS.join(','); let g=0,s=0; for(let k=1;k<5;k++){ g+=G.RCOST[k][0]; s+=G.RCOST[k][1]; } return {ids,g,s,v:[G.rv('reprise',1),G.rv('reprise',5),G.rv('gravamen',5),G.rv('windfall',1)]}; }")
        chk('data_10_runes_costs_600g_35sh',r['ids']=='reprise,gravamen,severance,quorum,tenebrae,lien,reprieve,kindling,carillon,windfall' and r['g']==600 and r['s']==35 and r['v']==[30,60,3,6],r)
        ctx.close()
    # ------------------------------------------------------------------ economy
    if 'econ' in SECS:
        ctx,pg=page(); play(pg); fresh(pg)
        r=pg.evaluate("""()=>{ const G=window.__game,R=G.Rn,H=G.H; const o={}; o.g1=R.grant('kindling'); o.sock0=H.runes.sock[0]; o.poor=R.rankUp('kindling'); H.gold=600; H.shards=35; o.ups=[R.rankUp('kindling'),R.rankUp('kindling'),R.rankUp('kindling'),R.rankUp('kindling'),R.rankUp('kindling')]; o.rank=H.runes.own.kindling; o.left=[H.gold,H.shards];
          o.g2=R.grant('lien'); o.lienSock=H.runes.sock.indexOf('lien'); o.full=R.socket('lien'); H.weapon.lvl=4; o.s2=R.socket('lien'); o.dupe=R.socket('lien',2); H.weapon.lvl=8; o.s3=R.socket('lien',2); o.sockNow=H.runes.sock.slice();
          o.unPoor=R.unsocket(0); H.gold=100; o.un=R.unsocket(0); o.goldAfter=H.gold; H.shards=0; o.dup=R.grant('lien'); o.dupSh=H.shards;
          H.weapon.lvl=1; H.runes.sock=[null,'lien',null]; o.lockedRank=R.rank('lien'); H.weapon.lvl=4; o.openRank=R.rank('lien'); return o; }""")
        chk('econ_grant_autosocket',r['g1']=='new' and r['sock0']=='kindling',r)
        chk('econ_rankup_costs_600g_35sh',r['poor']=='poor' and r['ups']==['ok','ok','ok','ok','max'] and r['rank']==5 and r['left']==[0,0],r)
        chk('econ_sockets_open_lv1_4_8',r['lienSock']==-1 and r['full']=='full' and r['s2']=='ok' and r['s3']=='ok' and r['sockNow']==['kindling',None,'lien'],r)
        chk('econ_unsocket_fee_15xrank',r['unPoor']=='poor' and r['un']=='ok' and r['goldAfter']==25,r)
        chk('econ_duplicate_5_shards',r['dup']=='dup' and r['dupSh']==5,r)
        chk('econ_locked_socket_inactive',r['lockedRank']==0 and r['openRank']==1,r)
        ctx.close()
    # ------------------------------------------------------------------ effects
    if 'fx' in SECS:
        ctx,pg=page(); play(pg)
        # reprise
        cx,cz=fresh(pg); setr(pg,['reprise'],5); i=foe(pg,cx+1.3,cz)
        r=pg.evaluate("""(i)=>{ const G=window.__game,e=window.__f[i]; const mr=Math.random; Math.random=()=>0.5; const hs=[]; for(let k=0;k<3;k++){ const h0=e.hp; G.doHit(0); hs.push(h0-e.hp); } const q=G.Rn.info().q; const h1=e.hp; G.stepN(40); const echo=h1-e.hp; Math.random=mr; return {hs,q,echo,ratio:echo/hs[2]}; }""",i)
        chk('fx_reprise_echo_3rd_hit',r['q']==1 and 0.5<r['ratio']<0.7,r)
        # gravamen
        cx,cz=fresh(pg); setr(pg,['gravamen'],5); i=foe(pg,cx+2.0,cz)
        r=pg.evaluate("""(i)=>{ const G=window.__game,e=window.__f[i],H=G.H; const d0=Math.hypot(e.x-H.x,e.z-H.z); G.doHit(2); const d1=Math.hypot(e.x-H.x,e.z-H.z); const e2=G.spawnAt('ghoul',H.x+2,H.z); e2.hp=e2.max=1e7; e2.awake=true; const g0=Math.hypot(e2.x-H.x,e2.z-H.z); G.Rn.onHit(e2,1,0,1); return {d0,d1,g0,g1:Math.hypot(e2.x-H.x,e2.z-H.z)}; }""",i)
        chk('fx_gravamen_finisher_pulls',r['d1']<r['d0']-0.5 and r['d1']>=1.0 and abs(r['g1']-r['g0'])<0.01,r)
        # severance
        cx,cz=fresh(pg); setr(pg,['severance'],1); i=foe(pg,cx+4,cz)
        r=pg.evaluate("""(i)=>{ const G=window.__game,e=window.__f[i]; let h=e.hp; G.hitMelee(e,100); const a=h-e.hp; e.bleed=3; e.bleedDps=0; h=e.hp; G.hitMelee(e,100); const b=h-e.hp; e.bleed=0; e.burnT=2; e.burnDps=0; h=e.hp; G.hitMelee(e,100); const c=h-e.hp; return {a,b,c,rb:b/a,rc:c/a}; }""",i)
        chk('fx_severance_bonus_vs_bleed_burn',abs(r['rb']-1.15)<0.01 and abs(r['rc']-1.15)<0.01,r)
        # quorum
        cx,cz=fresh(pg); setr(pg,['quorum'],1)
        ids=[foe(pg,cx+1.2,cz),foe(pg,cx+1.3,cz+0.6),foe(pg,cx+1.3,cz-0.6)]
        r=pg.evaluate("""(ids)=>{ const G=window.__game,H=G.H; H.hp=1000; const mr=Math.random; Math.random=()=>0.5; const h0=ids.map(i=>window.__f[i].hp); G.doHit(0); const d=ids.map((i,k)=>h0[k]-window.__f[i].hp); const hp3=H.hp; window.__f[ids[1]].hp=window.__f[ids[2]].hp=0; window.__f[ids[1]].dead=window.__f[ids[2]].dead=true; const s0=window.__f[ids[0]].hp; G.doHit(0); const one=s0-window.__f[ids[0]].hp; Math.random=mr; return {d,hp3,one,ratio:d[0]/one}; }""",ids)
        chk('fx_quorum_3plus_bonus_and_heal',abs(r['hp3']-2000)<1 and abs(r['ratio']-1.2)<0.02,r)
        # tenebrae
        cx,cz=fresh(pg); setr(pg,['tenebrae'],1); big=foe(pg,cx+2,cz+2)
        small=[foe(pg,cx-2+k*0.5,cz-2,10) for k in range(5)]
        r=pg.evaluate("""([big,small])=>{ const G=window.__game; const b=window.__f[big]; const h0=b.hp; const cs=[]; for(const i of small){ G.hitMelee(window.__f[i],1e6); cs.push(G.Rn.info().candles); } return {cs,nova:h0-b.hp,base:G.Rn?1:0}; }""",[big,small])
        chk('fx_tenebrae_5_candles_nova',r['cs']==[1,2,3,4,0] and r['nova']>0,r)
        # lien
        cx,cz=fresh(pg); setr(pg,['lien'],1); a_=foe(pg,cx+1.3,cz); b_=foe(pg,cx+1.3,cz+2.6)
        r=pg.evaluate("""([a,b])=>{ const G=window.__game,A=window.__f[a],B=window.__f[b]; G.doHit(0); const marked=G.Rn.info().lien; const h=B.hp, ha=A.hp; G.hitMelee(A,100); const splash=h-B.hp, main=ha-A.hp; G.stepN(2); return {marked,splash,main,ratio:splash/main}; }""",[a_,b_])
        chk('fx_lien_mark_splash',r['marked'] and abs(r['ratio']-0.2)<0.02,r)
        # reprieve
        cx,cz=fresh(pg); setr(pg,['reprieve'],1); i=foe(pg,cx+1.3,cz)
        r=pg.evaluate("""(i)=>{ const G=window.__game,H=G.H,e=window.__f[i]; const mr=Math.random; Math.random=()=>0.5; let h=e.hp; G.doHit(1); const plain=h-e.hp; G.setH({st:'dodge',dodgeT:0.1,perfect:false,dodgeCD:0.4}); G.perfectDodge(); const rt=G.Rn.info().reprT, cd=H.dodgeCD; G.setH({st:'free'}); h=e.hp; G.doHit(1); const boosted=h-e.hp; const rt2=G.Rn.info().reprT; Math.random=mr; return {plain,boosted,rt,cd,rt2,ratio:boosted/plain}; }""",i)
        chk('fx_reprieve_perfect_dodge_boost_refund',r['rt']==2 and abs(r['cd']-0.3)<0.001 and r['rt2']<=0 and 1.25<r['ratio']/(1.6*1.8)<1.35,r)
        # kindling
        cx,cz=fresh(pg); setr(pg,['kindling'],1); i=foe(pg,cx+1.3,cz); j=foe(pg,cx+2.4,cz+0.3)
        r=pg.evaluate("""([i,j])=>{ const G=window.__game,e=window.__f[i],n=window.__f[j]; const mr=Math.random; Math.random=()=>0.05; G.doHit(0); Math.random=mr; const lit=e.burnT>0; const h=e.hp; G.stepN(150); return {lit,dot:h-e.hp,spread:n.burnT>0}; }""",[i,j])
        chk('fx_kindling_ignite_dot_spread',r['lit'] and r['dot']>0 and r['spread'],r)
        r=pg.evaluate("""()=>{ const G=window.__game; const e=G.spawnAt('ghoul',G.H.x-3,G.H.z); e.hp=e.max=1e7; let lit=0; const mr=Math.random; Math.random=()=>0.09; G.Rn.onHit(e,1,0,1); lit=e.burnT>0?1:0; Math.random=mr; return lit; }""")
        chk('fx_kindling_rank1_8pct',r==0,r)
        # carillon
        cx,cz=fresh(pg); setr(pg,['carillon'],1); i=foe(pg,cx+3,cz)
        r=pg.evaluate("""(i)=>{ const G=window.__game,e=window.__f[i]; let h=e.hp; G.explode(e.x,e.z); const first=h-e.hp; const q=G.Rn.info().q; h=e.hp; G.stepN(70); const early=h-e.hp; G.stepN(30); const second=h-e.hp; return {first,q,early,second,ratio:second/first}; }""",i)
        chk('fx_carillon_second_blast',r['q']==1 and r['early']==0 and abs(r['ratio']-0.4)<0.02,r)
        # windfall
        cx,cz=fresh(pg); setr(pg,['windfall'],1)
        r=pg.evaluate("()=>{ const G=window.__game; const a=[G.Rn.goldMul(),G.Rn.shardBonus()]; G.H.runes.own.windfall=5; a.push(G.Rn.goldMul()); G.H.runes.sock=[null,null,null]; a.push(G.Rn.goldMul(),G.Rn.shardBonus()); return a; }")
        chk('fx_windfall_gold_and_shard',abs(r[0]-1.06)<1e-9 and r[1]==1 and abs(r[2]-1.14)<1e-9 and r[3]==1 and r[4]==0,r)
        ctx.close()
    # ------------------------------------------------------------------ rewards
    if 'rewards' in SECS:
        ctx,pg=page(); play(pg); fresh(pg)
        r=pg.evaluate("""()=>{ const G=window.__game,R=G.Rn,H=G.H; const o={}; o.f1=R.bossReward(1); o.b2=R.bossReward(2); o.b2again=R.bossReward(2); for(let d=3;d<=11;d++) R.bossReward(d); o.owned=Object.keys(H.runes.own).length; H.shards=0; o.b12=R.bossReward(12); o.sh=H.shards; const mr=Math.random; Math.random=()=>0.05; o.e1=R.eliteReward({pw:['livid']}); Math.random=()=>0.07; o.e2=R.eliteReward({pw:['livid']}); o.e3=R.eliteReward({pw:['livid','headlong']}); Math.random=mr; return o; }""")
        chk('rewards_boss_first_clear_f2_plus',r['f1'] is None and r['b2']=='new' and r['b2again'] is None and r['owned']==10 and r['b12']=='dup' and r['sh']==5,r)
        chk('rewards_elite_6_12_pct',r['e1']=='dup' and r['e2'] is None and r['e3']=='dup',r)
        # real boss kill path on floor 2
        pg.evaluate("()=>{ const G=window.__game; G.H.runes=G.cleanRunes(null); G.devFloor(2); }"); pg.wait_for_timeout(800)
        r=pg.evaluate("""()=>{ const G=window.__game; const b=G.boss; if(!b) return 'noboss'; G.setH({god:true,x:b.x-2,z:b.z,px:b.x-2,pz:b.z}); G.hitMelee(b,1e9); return b.dead?'dead':'alive'; }""")
        pg.wait_for_timeout(5000)
        got=pg.evaluate("()=>Object.keys(window.__game.H.runes.own).length")
        chk('rewards_real_boss_kill_grants_rune',r=='dead' and got==1,[r,got])
        ctx.close()
    # ------------------------------------------------------------------ ui / nav
    if 'ui' in SECS:
        ctx,pg=page(); play(pg); fresh(pg)
        pg.evaluate("()=>{ const G=window.__game,H=G.H; H.runes=G.cleanRunes({own:{reprise:2,kindling:1,lien:1},sock:['reprise',null,null]}); H.weapon.lvl=4; H.gold=500; H.shards=18; }")
        W=lambda: pg.wait_for_timeout(700 if MOB else 1500)
        pg.wait_for_function(g+".state==='play'"); pg.wait_for_timeout(2500)
        pg.keyboard.press('KeyL'); W(); s1=pg.evaluate(g+'.state')
        pg.keyboard.press('Tab'); W(); s2=pg.evaluate(g+'.state'); shown=pg.evaluate("document.getElementById('runes').classList.contains('show')")
        sh=pg.evaluate("(document.getElementById('rs-shards')||{}).textContent")
        ov=pg.evaluate("(()=>{ const r=document.getElementById('runes'); const bad=[]; for(const el of r.querySelectorAll('.rc,.sock,.ub9,.g9-tab,.det-n')){ const b=el.getBoundingClientRect(); if(b.width>0&&(b.right>innerWidth+1||b.bottom>innerHeight+1||b.left<-1||b.top<-1)) bad.push(el.className+':'+Math.round(b.right)+','+Math.round(b.bottom)); } return bad; })()")
        os.makedirs(ROOT+'/shots/gd10',exist_ok=True); pg.screenshot(path=f'{ROOT}/shots/gd10/runes_sheet_{MODE}.png')
        chk('ui_keyboard_L_then_tab_opens_runes',s1=='levelup' and s2=='runes' and shown,[s1,s2,shown])
        chk('ui_shard_count_shown',sh=='18',sh)
        chk('ui_fits_viewport',not ov,ov[:6])
        # keyboard: move to kindling (index 7), Enter sockets, R ranks up, X unsockets
        pg.evaluate(g+".Rn.setSel('g',7)")
        pg.keyboard.press('Enter'); W(); a=pg.evaluate("window.__game.H.runes.sock.slice()")
        pg.keyboard.press('KeyR'); W(); b_=pg.evaluate("[window.__game.H.runes.own.kindling,window.__game.H.gold,window.__game.H.shards]")
        pg.keyboard.press('KeyX'); W(); c_=pg.evaluate("[window.__game.H.runes.sock.slice(),window.__game.H.gold]")
        pg.keyboard.press('ArrowLeft'); W(); pg.keyboard.press('ArrowLeft'); W(); pg.keyboard.press('ArrowLeft'); W(); d_=pg.evaluate(g+".Rn.sel()")
        chk('ui_keyboard_socket_rank_unsocket_move',a==['reprise','kindling',None] and b_==[2,460,15] and c_==[['reprise',None,None],430] and d_['z']=='s',[a,b_,c_,d_])
        pg.keyboard.press('Escape'); W(); s3=pg.evaluate(g+'.state')
        chk('ui_escape_closes',s3=='play' and not pg.evaluate("document.getElementById('runes').classList.contains('show')"),s3)
        # gamepad: Select opens stats, RB runes, D-pad, A, Y, X, LB back to stats, B closes
        P=lambda k: (pg.evaluate(g+".press('"+k+"')"),W())
        P('Pad8'); P('Pad5'); st1=pg.evaluate(g+'.state')
        pg.evaluate(g+".Rn.setSel('g',5)"); P('Pad15'); P('Pad15'); sel=pg.evaluate(g+".Rn.sel()")
        P('Pad0'); sa=pg.evaluate("window.__game.H.runes.sock.slice()")
        P('Pad3'); ra=pg.evaluate("window.__game.H.runes.own.kindling")
        P('Pad2'); ua=pg.evaluate("window.__game.H.runes.sock.slice()")
        P('Pad4'); st2=pg.evaluate(g+'.state'); P('Pad5'); P('Pad1'); st3=pg.evaluate(g+'.state')
        chk('ui_gamepad_full_nav',st1=='runes' and sel=={'z':'g','i':7} and sa==['reprise','kindling',None] and ra==3 and ua==['reprise',None,None] and st2=='levelup' and st3=='play',[st1,sel,sa,ra,ua,st2,st3])
        # touch / click: stats button, RUNES tab, tap rune, tap socket, RANK UP button, back
        pg.evaluate(g+".press('KeyL')"); W()
        tap=(lambda s: pg.tap(s)) if MOB else (lambda s: pg.click(s))
        tap('#lvlup [data-key="HsRunes"]'); W(); t1=pg.evaluate(g+'.state')
        tap('#runes [data-key="RuneSel5"]'); W(); tap('#runes [data-key="RuneSock1"]'); W(); t2=pg.evaluate("window.__game.H.runes.sock.slice()")
        pg.evaluate("window.__game.H.gold=1000; window.__game.H.shards=50; window.__game.Rn.draw()"); tap('#runes [data-key="RuneUp"]'); W(); t3=pg.evaluate("window.__game.H.runes.own.lien")
        tap('#runes [data-key="HsStats"]'); W(); t4=pg.evaluate(g+'.state'); tap('#lvlup [data-key="HsRunes"]'); W(); tap('#runes [data-key="Escape"]'); W(); t5=pg.evaluate(g+'.state')
        chk('ui_touch_click_nav',t1=='runes' and t2==['reprise','lien',None] and t3==2 and t4=='levelup' and t5=='play',[t1,t2,t3,t4,t5])
        # HUD unchanged: no new HUD element visible during play
        hud=pg.evaluate("[...document.querySelectorAll('#hud *')].filter(e=>e.offsetParent&&/rune/i.test(e.id+e.className)).length")
        chk('ui_hud_unchanged',hud==0,hud)
        ctx.close()
    # ------------------------------------------------------------------ save
    if 'save' in SECS:
        ctx,pg=page(); play(pg)
        r=pg.evaluate("""()=>{ const G=window.__game; G.newRunOpt({}); G.H.runes=G.cleanRunes({own:{kindling:3,lien:1},sock:['kindling','lien',null],boss:{2:1}}); G.H.weapon.lvl=4; G.save(); const raw=JSON.parse(G.saveRaw); const had=JSON.stringify(raw.H.runes);
          G.H.runes=null; G.continueRun(); const back=JSON.stringify(G.H.runes);
          delete raw.H.runes; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const old=JSON.stringify(G.H.runes);
          raw.H.runes={own:{kindling:99,zz:3,lien:'x'},sock:['kindling','kindling','zz'],boss:'q'}; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const junk=JSON.stringify(G.H.runes);
          return {had,back,old,junk}; }""")
        pg.wait_for_timeout(1200)
        chk('save_runes_roundtrip',r['had']==r['back'] and '"kindling":3' in r['back'] and '"boss":{"2":1}' in r['back'],r)
        chk('save_old_save_defaults',r['old']=='{"own":{},"sock":[null,null,null],"boss":{}}',r['old'])
        chk('save_corrupt_runes_cleaned',r['junk']=='{"own":{"kindling":5},"sock":["kindling",null,null],"boss":{}}',r['junk'])
        ctx.close()
    # ------------------------------------------------------------------ calls (runes effects live on phone)
    if 'calls' in SECS:
        ctx,pg=page(); play(pg); worst=0
        for n in [int(x) for x in os.environ.get('FL','5,14').split(',')]:
            pg.evaluate(f"{g}.buildLevel({n})"); pg.wait_for_function(f"{g}.floor==={n}&&!{g}.inSafe",timeout=60000); pg.wait_for_timeout(900)
            if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
            pg.evaluate("""()=>{ const G=window.__game; G.setH({god:true}); const L=G.L; let best=null,bc=-1; for(const rm of L.rooms){ if(rm===L.stairs) continue; let c=0; for(const e of G.enemies){ if(!e.dead&&Math.abs(e.x-rm.cx)<=rm.w/2+1&&Math.abs(e.z-rm.cz)<=rm.h/2+1) c++; } if(c>bc){bc=c;best=rm;} } T10.hero(best.cx,best.cz);
               G.H.runes=G.cleanRunes({own:{kindling:5,lien:5,carillon:5},sock:['kindling','lien','carillon']}); G.H.weapon.lvl=8; ['livid','hoarfrost','headlong'].forEach((id,k)=>{ const a=k*2.1; const e=T10.pw('ghoul',best.cx+Math.cos(a)*3,best.cz+Math.sin(a)*3,[id]); e.awake=true; e.pws[id].cd=0.1; });
               const near=G.enemies.filter(e=>!e.dead&&Math.hypot(e.x-best.cx,e.z-best.cz)<9); for(const e of near){ e.awake=true; G.Rn.onHit(e,1,0,20); e.burnT=8; e.burnDps=1; } if(near[0]) G.Rn.onHit(near[0],1,0,20); window.__nearE=near; }""")
            mx=0
            for i in range(24):
                if i%6==0: pg.evaluate("()=>{ const G=window.__game; G.explode(G.H.x+1,G.H.z+1); }")
                pg.wait_for_timeout(250); mx=max(mx,pg.evaluate(g+'.drawCalls'))
            print('CALLS',n,mx,flush=True); worst=max(worst,mx)
            chk(f'f{n}_calls_le_500_runes',mx<=500 or not MOB,mx)
        print('WORST_CALLS',worst,flush=True)
        ctx.close()
    # ------------------------------------------------------------------ shots
    if 'shots' in SECS:
        ctx,pg=page(); play(pg); cx,cz=fresh(pg,2)
        pg.evaluate("""([cx,cz])=>{ const G=window.__game; G.H.runes=G.cleanRunes({own:{kindling:3,lien:2},sock:['kindling','lien',null]}); G.H.weapon.lvl=4; const a=G.spawnAt('ghoul',cx+1.4,cz); a.awake=true; a.cd=1e9; a.hp=a.max=1e7; const b=G.spawnAt('ghoul',cx+2.6,cz+1.0); b.hp=b.max=1e7; b.awake=true; b.cd=1e9; const mr=Math.random; Math.random=()=>0.01; G.doHit(0); Math.random=mr; window.__frz=false; G.stepN(130); window.__frz=true; }""",[cx,cz])
        pg.wait_for_timeout(900); pg.screenshot(path=f'{ROOT}/shots/gd10/runes_ingame_{MODE}.png')
        ctx.close()
    print('SECTION_DONE',SECS,flush=True)
    b.close()
print('ERRS',errs[:8])
chk('no_page_errors',len(errs)==0,errs[:5])
print('FAILS',fails); sys.exit(1 if fails else 0)
