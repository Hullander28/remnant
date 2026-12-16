# GD-10 stage 3 test: Skill trees.  usage: python3 test_gd10_skills.py [844|desktop] [section ...]
# sections: data learn fx_m fx_f sig points ui save calls shots
import os, sys, time, json, threading, http.server, functools, subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
MODE=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] in ('844','desktop') else '844'
ALL=['data','learn','fx_m','fx_f','sig','points','ui','save','calls']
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
    def page(q='nocut',seed=777,clear=True,ls=None,hero='m'):
        ctx=b.new_context(viewport={'width':VP[0],'height':VP[1]},is_mobile=MOB,has_touch=MOB); pg=ctx.new_page()
        pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.on('console',lambda m: errs.append('console:'+m.text[:200]) if m.type=='error' and 'favicon' not in m.text else None)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed={seed}&hero='+hero+'&'+q,timeout=120000)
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
        pg.evaluate("()=>{ const G=window.__game; G.H.sk={}; G.H.sp=0; G.H.runes=G.cleanRunes(null); G.H.weapon.lvl=1; G.setH({god:true,aimX:1,aimZ:0,rot:Math.PI/2,gold:0,st:'free',iframe:0}); G.Sk.reset(); G.recalc(); window.__f=[]; }")
        return a['cx'],a['cz']
    def setsk(pg,o):
        pg.evaluate("o=>{ const G=window.__game; G.H.sk=Object.assign({},o); G.Sk.reset(); G.recalc(); }",o)
    def foe(pg,x,z,hp=1e7,typ='ghoul'):
        return pg.evaluate("([x,z,hp,t])=>{ const G=window.__game; const e=G.spawnAt(t,x,z); e.awake=true; e.st='chase'; e.cd=1e9; e.hp=e.max=hp; e.S={...e.S,spd:0}; window.__f=(window.__f||[]); window.__f.push(e); return window.__f.length-1; }",[x,z,hp,typ])
    HP="i=>window.__f[i].hp"
    NOCRIT="window.__mr=Math.random; Math.random=()=>0.99;"
    RESTORE="if(window.__mr) Math.random=window.__mr;"
    # ------------------------------------------------------------------ data
    if 'data' in SECS:
        ctx,pg=page(); play(pg)
        r=pg.evaluate("""()=>{ const G=window.__game, out={}; for(const h of ['m','f']){ const T=G.TREES[h]; let p=0,g=0,n=0; const PT={t1:1,t2:1,key:3,cap:4}, GD={t1:30,t2:60,key:110,cap:200};
            for(const br of T.branches) for(const x of br.nodes){ n++; p+=x.max*PT[x.tier]; g+=x.max*PT[x.tier]*GD[x.tier]; }
            out[h]={n,p,g,br:T.branches.map(b=>b.name).join(','),sig:T.sig}; } return out; }""")
        chk('data_flintlock_18_nodes_57pts_5010g',r['m']['n']==18 and r['m']['p']==57 and r['m']['g']==5010 and r['m']['br']=='TEETH,TINDER,TEMPER' and r['m']['sig']=='A Cut Above',r['m'])
        chk('data_vesper_18_nodes_57pts_5010g',r['f']['n']==18 and r['f']['p']==57 and r['f']['g']==5010 and r['f']['br']=='HARROW,VIGIL,SOLACE' and r['f']['sig']=='Harrowing',r['f'])
        ctx.close()
    # ------------------------------------------------------------------ learn / respec
    if 'learn' in SECS:
        for hero in ['m','f']:
            ctx,pg=page(hero=hero); play(pg); fresh(pg)
            r=pg.evaluate("""()=>{ const G=window.__game,H=G.H,S=G.Sk; const T=G.TREES[G.NODE[Object.keys(G.NODE).find(k=>G.NODE[k].hero===(window.__game.TREES.m.branches[0].nodes[0].id in H.sk?'x':'x'))]?'m':'m'];
              const hero=(new URLSearchParams(location.search)).get('hero'); const TT=G.TREES[hero]; const res={};
              H.sp=3; H.gold=1000; const br=TT.branches[0]; const key=br.nodes[4].id, t1=br.nodes[0].id, t2=br.nodes[2].id;
              res.locked=S.learn(t2); res.lockedKey=S.learn(key);
              H.sp=0; res.nopts=S.learn(t1); H.sp=1; H.gold=10; res.poor=S.learn(t1);
              H.sp=57; H.gold=5010; const order=[]; for(const b of TT.branches) for(const n of b.nodes) for(let k=0;k<n.max;k++) order.push(n.id);
              let bad=[]; for(const id of order){ const q=S.learn(id); if(q!=='ok') bad.push(id+':'+q); }
              res.bad=bad; res.after=[H.sp,H.gold]; res.max=S.learn(t1);
              const keep=H.sk; H.sk={[t1]:3,[br.nodes[1].id]:1,[t2]:1}; H.gold=500; res.needed=S.refund(t1); H.sk=keep; const cap=br.nodes[5].id; const g0=H.gold=500; res.refCap=S.refund(cap); res.refCost=[g0-H.gold,H.sp];
              res.refKeyThenT1=[S.refund(key),S.refund(t1),H.gold,H.sp,H.sk[t1]]; H.gold=0; res.poorRef=S.refund(t1);
              return res; }""")
            chk(f'learn_{hero}_requirements',r['locked']=='locked' and r['lockedKey']=='locked' and r['nopts']=='nopts' and r['poor']=='poor',r)
            chk(f'learn_{hero}_full_tree_57pts_5010g',r['bad']==[] and r['after']==[0,0] and r['max']=='max',[r['bad'][:4],r['after'],r['max']])
            chk(f'learn_{hero}_respec_40g_per_point',r['needed']=='needed' and r['refCap']=='ok' and r['refCost']==[160,4] and r['refKeyThenT1'][0]=='ok' and r['refKeyThenT1'][1]=='ok' and r['refKeyThenT1'][2]==500-160-120-40 and r['refKeyThenT1'][3]==8 and r['refKeyThenT1'][4]==2 and r['poorRef']=='poor',r)
            ctx.close()
    # ------------------------------------------------------------------ Flintlock node effects
    if 'fx_m' in SECS:
        ctx,pg=page(hero='m'); play(pg); cx,cz=fresh(pg)
        def hit(c=0,sk=None,dist=1.2):
            if sk is not None: setsk(pg,sk)
            pg.evaluate("()=>{ for(const e of window.__game.enemies){ e.dead=true; if(e.root.parent) e.root.parent.remove(e.root); } window.__game.enemies.length=0; window.__f=[]; }")
            i=foe(pg,cx+dist,cz)
            return pg.evaluate("([i,c])=>{ const G=window.__game; G.setH({x:%f,z:%f,px:%f,pz:%f,aimX:1,aimZ:0,rot:Math.PI/2,st:'free'}); window.__mr=Math.random; Math.random=()=>0.99; const h0=window.__f[i].hp; G.doHit(c); Math.random=window.__mr; return h0-window.__f[i].hp; }"%(cx,cz,cx,cz),[i,c])
        b0=hit(0,{}); b1=hit(0,{'keen':3})
        chk('m_keen_melee_plus12pct',abs(b1/b0-1.12)<0.02,[b0,b1])
        r=pg.evaluate("()=>{ const G=window.__game; G.H.sk={rev:3,fuse:2,keg:3,skin:3,scab:3,stone:3}; return [G.Sk.atkSpdMul(),G.Sk.bombRad(),G.Sk.bombMul(),G.Sk.armor(),G.Sk.potion(100),G.Sk.rollCdMul(),G.Sk.iExtra()]; }")
        chk('m_passives_rev_fuse_keg_skin_scab_stone',[round(x,3) for x in r]==[1.09,1.16,1.36,6,130,0.91,0.09],r)
        # sawtooth: combo finisher rings nearby foes outside the arc
        setsk(pg,{'sawtooth':3}); j=foe(pg,cx-2.0,cz); h0=pg.evaluate(HP,j); pg.evaluate("()=>window.__game.Sk.onSwing(2,100)"); d=h0-pg.evaluate(HP,j)
        chk('m_sawtooth_ring_50pct',abs(d-50)<0.6,d)
        # gristle: bleed applied, ticks
        setsk(pg,{'gristle':3}); j=foe(pg,cx+1.2,cz); pg.evaluate("i=>{ window.__mr=Math.random; Math.random=()=>0; window.__game.Sk.onHit(window.__f[i],10,0,100); Math.random=window.__mr; }",j)
        h0=pg.evaluate(HP,j); pg.evaluate("window.__game.stepN(240)"); d=h0-pg.evaluate(HP,j); bl=pg.evaluate("i=>[window.__f[i].bleed,window.__f[i].bleedDps]",j)
        chk('m_gristle_bleeds',d>5,[d,bl])
        # sawbones: finisher crits bleeding foes, kills refund signature cooldown
        r=pg.evaluate("i=>{ const G=window.__game; G.H.sk={sawbones:1,cut:1}; const e=window.__f[i]; e.bleed=3; const a=G.Sk.forceCrit(e,2), b=G.Sk.forceCrit(e,0); G.Sk._set({sigCd:5}); G.Sk.onKill({x:0,z:0},'hit'); return [a,b,G.Sk.info().sigCd]; }",j)
        chk('m_sawbones_crit_and_refund',r[0] is True and r[1] is False and abs(r[2]-4)<0.01,r)
        # bombs: keg/fuse scale explode, slow burn ignites, mother lode bomblets, flashpoint x1.6 on burning, bandolier refills
        pg.evaluate("()=>{ for(const e of window.__game.enemies){ e.dead=true; } }")
        j=foe(pg,cx+3.6,cz); setsk(pg,{}); h0=pg.evaluate(HP,j); pg.evaluate("([x,z])=>window.__game.explode(x,z)",[cx,cz]); d0=h0-pg.evaluate(HP,j)
        setsk(pg,{'fuse':3,'keg':3}); h0=pg.evaluate(HP,j); pg.evaluate("([x,z])=>window.__game.explode(x,z)",[cx,cz]); d1=h0-pg.evaluate(HP,j)
        chk('m_fuse_extends_radius_keg_dmg',d0==0 and d1>0,[d0,d1])
        k=foe(pg,cx+1.5,cz+0.3); setsk(pg,{'burn':3,'lode':3}); pg.evaluate("([x,z])=>window.__game.explode(x,z)",[cx,cz])
        r=pg.evaluate("i=>[window.__f[i].burnT||0,window.__game.Sk.info().q]",k); pg.evaluate("window.__game.stepN(90)"); q2=pg.evaluate("window.__game.Sk.info().q")
        chk('m_slow_burn_and_mother_lode',r[0]>3 and r[1]==4 and q2==0,[r,q2])
        r=pg.evaluate("i=>{ const G=window.__game,S=G.Sk; G.H.sk={flash:1,burnc:1}; const e=window.__f[i]; e.burnT=3; const a=S.dmgMul(e,'bomb'), b=S.dmgMul(e,'hit'); e.burnT=0; const c=S.dmgMul(e,'bomb'); G.H.bombs=0; S._set({bombT:24.9}); S.sim(0.2,false,false); return [a,b,c,G.H.bombs]; }",k)
        chk('m_flashpoint_burncraft',abs(r[0]-1.84)<0.01 and abs(r[1]-1.15)<0.01 and r[2]==1 and r[3]==1,r)
        # temper: skin armour lowers damage, grit below 35%, last straw
        r=pg.evaluate("""([x,z])=>{ const G=window.__game,H=G.H; const t=(sk,hp)=>{ G.H.sk=sk; G.recalc(); G.setH({god:false,iframe:0,maxHp:1000,hp:hp}); G.Sk.reset(); const h0=H.hp; G.hurtHero(50,x+1,z,0); const d=h0-H.hp; G.setH({iframe:0}); return d; };
            const a=t({},900), b=t({skin:3},900), c=t({grit:3},900), d=t({grit:3},300); return [a,b,c,d]; }""",[cx,cz])
        chk('m_skin_and_grit_reduce_damage',r[1]<r[0] and abs(r[2]-r[0])<0.01 and abs(r[3]/r[0]-0.82)<0.01,r)
        r=pg.evaluate("([x,z])=>{ const G=window.__game,H=G.H; G.H.sk={straw:1}; G.Sk.reset(); G.setH({god:false,iframe:0,hp:10}); G.hurtHero(500,x+1,z,0); const a=[H.hp,G.Sk.info().strawUsed,G.state]; G.setH({iframe:0,hp:H.maxHp,god:true}); return a; }",[cx,cz])
        chk('m_last_straw_saves_once',r[0]==1 and r[1] is True and r[2]=='play',r)
        # quenched: perfect dodge clears slows, +25% for 2s
        r=pg.evaluate("()=>{ const G=window.__game; G.H.sk={quench:1}; G.Sk.reset(); const m0=G.Sk.meleeMul(); G.setH({st:'dodge',dodgeT:0.1}); G.perfectDodge(); return [G.Sk.info().quenchT,G.Sk.meleeMul()/m0,G.Ep.slowMul()]; }")
        chk('m_quenched',abs(r[0]-2)<0.01 and abs(r[1]-1.25)<0.01 and r[2]==1,r)
        ctx.close()
    # ------------------------------------------------------------------ Vesper node effects
    if 'fx_f' in SECS:
        ctx,pg=page(hero='f'); play(pg); cx,cz=fresh(pg)
        r=pg.evaluate("()=>{ const G=window.__game,S=G.Sk; G.H.sk={reach:3,fine:3,flame:3,eye:3,hound:3,balm:3}; return [S.reachMul(),S.meleeMul(),S.lightMul(),S.pdExtra(),S.petMul(),S.potion(100)]; }")
        chk('f_passives_reach_fine_flame_eye_hound_balm',[round(x,3) for x in r]==[1.12,1.12,1.3,0.06,1.6,124],r)
        mh=pg.evaluate("()=>{ const G=window.__game; G.H.sk={}; G.recalc(); const a=G.H.maxHp; G.H.sk={vessel:3}; G.recalc(); return [a,G.H.maxHp]; }")
        chk('f_vessel_max_hp',abs(mh[1]/mh[0]-1.12)<0.01,mh)
        j=foe(pg,cx+4,cz+0.3); setsk(pg,{'cresc':3}); h0=pg.evaluate(HP,j); pg.evaluate("()=>{ const G=window.__game; G.setH({aimX:1,aimZ:0}); G.Sk.onSwing(2,100); }"); d=h0-pg.evaluate(HP,j)
        chk('f_crescendo_line_75pct',abs(d-75)<0.6,d)
        r=pg.evaluate("()=>{ const G=window.__game,S=G.Sk; G.H.sk={glean:3}; S.reset(); for(let i=0;i<8;i++) S.onKill({x:0,z:0},'hit'); return [S.info().gleam,S.meleeMul()]; }")
        chk('f_glean_stacks_cap5',r[0]==5 and abs(r[1]-1.1)<0.01,r)
        # vigil: candle slows inside light, beacon, night watch staggers
        r=pg.evaluate("""([x,z])=>{ const G=window.__game,S=G.Sk; G.H.sk={candle:3,beacon:1,watch:1}; S.reset(); const L=S.info().light; const near={x:x+1,z:z,dead:false}, far={x:x+L+3,z:z}; const tb={x:x+1,z:z,tb:true};
            const a=[S.enemySlow(near),S.enemySlow(far),S.dmgMul(near,'hit'),S.dmgMul(far,'hit'),S.dmgMul(tb,'hit')]; return a.concat([L]); }""",[cx,cz])
        chk('f_candle_beacon_in_light',abs(r[0]-0.86)<0.01 and r[1]==1 and abs(r[2]-1.12)<0.01 and r[3]==1 and abs(r[4]-2.24)<0.01,r)
        k=foe(pg,cx+1.5,cz)
        r=pg.evaluate("i=>{ const G=window.__game; G.setH({st:'dodge',dodgeT:0.1}); G.perfectDodge(); return [window.__f[i].st,G.Sk.info().watchCd]; }",k)
        chk('f_night_watch_staggers',r[0]=='hurt' and abs(r[1]-10)<0.01,r)
        # solace: benediction elite kill heal, slow draught HoT, hallowed ground, evensong
        r=pg.evaluate("""()=>{ const G=window.__game,S=G.Sk,H=G.H; G.H.sk={bene:3,draught:3,hallow:1,even:1}; S.reset(); G.setH({maxHp:1000,hp:500}); S.onKill({x:0,z:0,elite:true},'hit'); const a=H.hp;
            const inst=S.potion(100); G.stepN(480); const b=H.hp; G.setH({hp:500}); S.onDodge(); const hz=S.info().hallow; const m=S.hurtMul(H.x+1,H.z); G.stepN(120); const c=H.hp; G.setH({hp:500}); S._set({combatT:59.99}); return [a,inst,b,hz,m,c]; }""")
        chk('f_benediction_draught_hallow',r[0]==620 and r[1]==0 and abs(r[2]-(620+160))<2 and r[3] is True and r[4]<1 and r[5]>500,r)
        r=pg.evaluate("([x,z])=>{ const G=window.__game,S=G.Sk; const e=window.__f[window.__f.length-1]; e.awake=true; G.stepN(10); return [S.info().hot>0,S.info().combatT]; }",[cx,cz])
        chk('f_evensong_after_60s_combat',r[0] is True and r[1]<1,r)
        ctx.close()
    # ------------------------------------------------------------------ signatures (held attack): keyboard, gamepad, touch
    if 'sig' in SECS:
        for hero in ['m','f']:
            ctx,pg=page(hero=hero); play(pg); cx,cz=fresh(pg)
            pg.wait_for_timeout(1500); pg.evaluate("window.__frz=true")
            j=foe(pg,cx-2.2,cz) if hero=='m' else foe(pg,cx+5,cz+0.2)
            setsk(pg,{})
            pg.keyboard.down('KeyJ'); pg.evaluate("window.__game.stepN(80)"); c0=pg.evaluate("window.__game.Sk.info().charging"); pg.keyboard.up('KeyJ'); pg.evaluate("window.__game.stepN(80)")
            setsk(pg,{('cut' if hero=='m' else 'harrowing'):1})
            pg.keyboard.down('KeyJ'); pg.evaluate("window.__game.stepN(20)"); pg.keyboard.up('KeyJ'); pg.evaluate("window.__game.stepN(80)"); tap=pg.evaluate("window.__game.Sk.info().sigCd")
            h0=pg.evaluate(HP,j)
            pg.keyboard.down('KeyJ'); pg.evaluate("window.__game.stepN(70)"); c1=pg.evaluate("window.__game.Sk.info().charging"); pg.keyboard.up('KeyJ'); pg.evaluate("window.__game.stepN(130)")
            d=h0-pg.evaluate(HP,j); cd=pg.evaluate("window.__game.Sk.info().sigCd")
            chk(f'sig_{hero}_keyboard_hold_release',c0 is False and tap<=0 and c1 is True and d>0 and 4<cd<6,[c0,tap,c1,d,cd])
            # gamepad A held
            pg.evaluate("window.__game.Sk._set({sigCd:0})")
            pg.evaluate("()=>{ window.__padA=true; navigator.getGamepads=()=>[{connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===0&&window.__padA,value:0}))}]; }")
            pg.wait_for_timeout(400 if MOB else 1800); pg.evaluate("window.__game.stepN(70)"); g1=pg.evaluate("window.__game.Sk.info().charging")
            pg.evaluate("window.__padA=false"); pg.wait_for_timeout(400 if MOB else 1800); pg.evaluate("window.__game.stepN(4)"); g2=pg.evaluate("window.__game.Sk.info().sigCd")
            pg.evaluate("navigator.getGamepads=()=>[]"); pg.wait_for_timeout(300)
            chk(f'sig_{hero}_gamepad_hold',g1 is True and g2>5,[g1,g2])
            if MOB:
                pg.evaluate("window.__game.Sk._set({sigCd:0}); window.__game.stepN(130)")
                pg.evaluate("()=>{ const b=document.querySelector('.tb[data-b=\"attack\"]'); b.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true})); }")
                pg.evaluate("window.__game.stepN(70)"); t1=pg.evaluate("window.__game.Sk.info().charging")
                pg.evaluate("()=>{ const b=document.querySelector('.tb[data-b=\"attack\"]'); b.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true})); }")
                pg.evaluate("window.__game.stepN(4)"); t2=pg.evaluate("window.__game.Sk.info().sigCd")
                chk(f'sig_{hero}_touch_hold',t1 is True and t2>5,[t1,t2])
            if hero=='f':
                r=pg.evaluate("()=>{ const G=window.__game,S=G.Sk; G.H.sk={harrowing:1,moon:1,glean:3}; S.reset(); for(let i=0;i<5;i++) S.onKill({x:0,z:0},'hit'); S._set({sigCd:0}); S.sim(0.5,true,true); S.sim(0.01,false,true); return [S.info().glaive,S.info().gleam]; }")
                chk('sig_f_full_moon_at_5_gleam',r[0] is True and r[1]==0,r)
            ctx.close()
    # ------------------------------------------------------------------ points
    if 'points' in SECS:
        ctx,pg=page(); play(pg); fresh(pg)
        r=pg.evaluate("()=>{ const G=window.__game,H=G.H; H.sp=0; const l0=H.lvl; G.gainXP(1e6); const a=[H.lvl-l0,H.sp]; return a; }")
        pg.wait_for_timeout(500)
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
        chk('points_one_per_level',r[0]>=1 and r[1]==r[0],r)
        pg.evaluate("()=>{ window.__game.H.sp=0; window.__game.devFloor(3); }"); pg.wait_for_timeout(3000)
        bb=pg.evaluate("()=>{ const G=window.__game; G.setH({god:true}); G.killBoss(); return G.H.sp; }"); pg.wait_for_timeout(1500)
        chk('points_one_per_boss',bb==1,bb)
        ctx.close()
    # ------------------------------------------------------------------ ui / nav
    if 'ui' in SECS:
        ctx,pg=page(); play(pg); fresh(pg)
        pg.evaluate("()=>{ const G=window.__game,H=G.H; H.sk={keen:2}; H.sp=5; H.gold=400; }")
        W=lambda: pg.wait_for_timeout(700 if MOB else 1500)
        pg.wait_for_function(g+".state==='play'"); pg.wait_for_timeout(2500)
        pg.keyboard.press('KeyL'); W(); s1=pg.evaluate(g+'.state')
        pg.keyboard.press('Tab'); W(); s2=pg.evaluate(g+'.state'); shown=pg.evaluate("document.getElementById('runes').classList.contains('sk')")
        ov=pg.evaluate("(()=>{ const r=document.getElementById('runes'); const bad=[]; for(const el of r.querySelectorAll('.cell9,.ub9,.g9-tab,.det-n,.g9-det')){ const b=el.getBoundingClientRect(); if(b.width>0&&(b.right>innerWidth+1||b.bottom>innerHeight+1||b.left<-1||b.top<-1)) bad.push(el.className+':'+Math.round(b.right)+','+Math.round(b.bottom)); } return bad; })()")
        os.makedirs(ROOT+'/shots/gd10',exist_ok=True); pg.screenshot(path=f'{ROOT}/shots/gd10/skills_sheet_{MODE}.png')
        chk('ui_keyboard_L_then_tab_opens_skills',s1=='levelup' and s2=='skills' and shown,[s1,s2,shown])
        chk('ui_fits_viewport',not ov,ov[:6])
        pg.keyboard.press('Enter'); W(); a=pg.evaluate("[window.__game.H.sk.keen,window.__game.H.sp,window.__game.H.gold]")
        pg.keyboard.press('KeyX'); W(); b_=pg.evaluate("[window.__game.H.sk.keen,window.__game.H.sp,window.__game.H.gold]")
        pg.keyboard.press('ArrowRight'); W(); pg.keyboard.press('ArrowRight'); W(); pg.keyboard.press('ArrowDown'); W(); c_=pg.evaluate(g+".Sk.cur()")
        chk('ui_keyboard_learn_refund_move',a==[3,4,370] and b_==[2,5,330] and c_=={'b':1,'i':2},[a,b_,c_])
        def tabto(want):
            pg.keyboard.press('Tab')
            try: pg.wait_for_function(g+".state==='"+want+"'",timeout=5000)
            except Exception: pass
            W(); return pg.evaluate(g+'.state')
        s3=tabto('runes'); s4=tabto('levelup'); s5=tabto('skills')
        pg.keyboard.press('Escape'); W(); s6=pg.evaluate(g+'.state')
        chk('ui_tab_cycles_stats_skills_runes',s3=='runes' and s4=='levelup' and s5=='skills' and s6=='play' and not pg.evaluate("document.getElementById('runes').classList.contains('show')"),[s3,s4,s5,s6])
        P=lambda k: (pg.evaluate(g+".press('"+k+"')"),W())
        P('Pad8'); P('Pad5'); st1=pg.evaluate(g+'.state')
        pg.evaluate(g+".Sk.setCur(0,0)"); P('Pad13'); P('Pad15'); sel=pg.evaluate(g+".Sk.cur()")
        pg.evaluate(g+".Sk.setCur(0,1)"); P('Pad0'); ga=pg.evaluate("window.__game.H.sk.rev"); P('Pad2'); gb=pg.evaluate("window.__game.H.sk.rev||0")
        P('Pad5'); st2=pg.evaluate(g+'.state'); P('Pad4'); st3=pg.evaluate(g+'.state'); P('Pad4'); st4=pg.evaluate(g+'.state'); P('Pad1'); st5=pg.evaluate(g+'.state')
        chk('ui_gamepad_full_nav',st1=='skills' and sel=={'b':0,'i':3} and ga==1 and gb==0 and st2=='runes' and st3=='skills' and st4=='levelup' and st5=='play',[st1,sel,ga,gb,st2,st3,st4,st5])
        pg.evaluate(g+".press('KeyL')"); W()
        tap=(lambda s: pg.tap(s)) if MOB else (lambda s: pg.click(s))
        tap('#lvlup [data-key="HsSkills"]'); W(); t1=pg.evaluate(g+'.state')
        pg.evaluate(g+".Sk.setCur(2,0)"); tap('#runes [data-key="SkSel0_1"]'); W(); tap('#runes [data-key="SkLearn"]'); W(); t2=pg.evaluate("window.__game.H.sk.rev||0")
        tap('#runes [data-key="SkRefund"]'); W(); t3=pg.evaluate("window.__game.H.sk.rev||0")
        tap('#runes [data-key="HsRunes"]'); W(); t4=pg.evaluate(g+'.state'); tap('#runes [data-key="HsSkills"]'); W(); t5=pg.evaluate(g+'.state'); tap('#runes [data-key="HsStats"]'); W(); t6=pg.evaluate(g+'.state')
        tap('#lvlup [data-key="HsSkills"]'); W(); tap('#runes [data-key="Escape"]'); W(); t7=pg.evaluate(g+'.state')
        chk('ui_touch_click_nav',t1=='skills' and t2==1 and t3==0 and t4=='runes' and t5=='skills' and t6=='levelup' and t7=='play',[t1,t2,t3,t4,t5,t6,t7])
        hud=pg.evaluate("[...document.querySelectorAll('#hud *')].filter(e=>e.offsetParent&&/skill|sig/i.test(e.id+e.className)).length")
        chk('ui_hud_unchanged',hud==0,hud)
        ctx.close()
    # ------------------------------------------------------------------ save
    if 'save' in SECS:
        ctx,pg=page(); play(pg)
        r=pg.evaluate("""()=>{ const G=window.__game; G.newRunOpt({}); G.H.sk={keen:3,rev:1}; G.H.sp=4; G.save(); const raw=JSON.parse(G.saveRaw); const had=JSON.stringify([raw.H.sk,raw.H.sp]);
          G.H.sk=null; G.H.sp=0; G.continueRun(); const back=JSON.stringify([G.H.sk,G.H.sp]);
          delete raw.H.sk; delete raw.H.sp; raw.H.lvl=4; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const old=JSON.stringify([G.H.sk,G.H.sp]);
          raw.H.sk={keen:99,zz:3,rev:'x',cut:1,flame:2}; raw.H.sp=-5; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const junk=JSON.stringify([G.H.sk,G.H.sp]);
          localStorage.setItem('remnant.save.v1','{bad json'); let ok=true; try{ G.continueRun(); }catch(e){ ok=false; }
          return {had,back,old,junk,ok,depth:G.depth}; }""")
        pg.wait_for_timeout(1200)
        chk('save_skills_roundtrip',r['had']==r['back']=='[{"keen":3,"rev":1},4]',r)
        chk('save_old_save_defaults',r['old'].startswith('[{},') and int(r['old'].split(',')[1].rstrip(']'))>=3,r['old'])
        chk('save_corrupt_skills_cleaned',r['junk'].startswith('[{"keen":3}') and r['ok'],r['junk'])
        ctx.close()
    # ------------------------------------------------------------------ calls (skill fx live on phone)
    if 'calls' in SECS:
        ctx,pg=page(hero='f'); play(pg); worst=0
        for n in [int(x) for x in os.environ.get('FL','5,14').split(',')]:
            pg.evaluate(f"{g}.buildLevel({n})"); pg.wait_for_function(f"{g}.floor==={n}&&!{g}.inSafe",timeout=60000); pg.wait_for_timeout(900)
            if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
            pg.evaluate("""()=>{ const G=window.__game; G.setH({god:true}); const L=G.L; let best=null,bc=-1; for(const rm of L.rooms){ if(rm===L.stairs) continue; let c=0; for(const e of G.enemies){ if(!e.dead&&Math.abs(e.x-rm.cx)<=rm.w/2+1&&Math.abs(e.z-rm.cz)<=rm.h/2+1) c++; } if(c>bc){bc=c;best=rm;} } T10.hero(best.cx,best.cz);
               G.H.sk={harrowing:1,moon:1,hallow:1,candle:3,flame:3,glean:3}; G.H.runes=G.cleanRunes({own:{kindling:5,lien:5,carillon:5},sock:['kindling','lien','carillon']}); G.H.weapon.lvl=8; G.Sk.reset();
               ['livid','hoarfrost','headlong'].forEach((id,k)=>{ const a=k*2.1; const e=T10.pw('ghoul',best.cx+Math.cos(a)*3,best.cz+Math.sin(a)*3,[id]); e.awake=true; e.pws[id].cd=0.1; }); }""")
            mx=0
            for i in range(24):
                if i%6==0: pg.evaluate("()=>{ const G=window.__game,S=G.Sk; G.explode(G.H.x+1,G.H.z+1); S._set({sigCd:0}); S.onDodge(); S.sim(0.5,true,true); S.sim(0.01,false,true); }")
                if i%6==1: pg.evaluate("()=>{ const S=window.__game.Sk; window.__game.H.sk.harrowing=1; S.sim(0.5,true,true); }")
                pg.wait_for_timeout(250); mx=max(mx,pg.evaluate(g+'.drawCalls'))
            print('CALLS',n,mx,flush=True); worst=max(worst,mx)
            chk(f'f{n}_calls_le_500_skills',mx<=500 or not MOB,mx)
        print('WORST_CALLS',worst,flush=True)
        ctx.close()
    # ------------------------------------------------------------------ shots
    if 'shots' in SECS:
        for hero in ['m','f']:
            ctx,pg=page(hero=hero); play(pg); cx,cz=fresh(pg,2)
            pg.evaluate("""([cx,cz,hero])=>{ const G=window.__game,S=G.Sk; G.H.sk=hero==='m'?{keen:3,cut:1,rev:3,sawtooth:2,gristle:2}:{reach:3,fine:3,cresc:2,glean:2,harrowing:1,flame:2}; const a=G.spawnAt('ghoul',cx+2.0,cz); a.awake=true; a.cd=1e9; a.hp=a.max=1e7; const b=G.spawnAt('ghoul',cx-1.6,cz+1.2); b.hp=b.max=1e7; b.awake=true; b.cd=1e9; S.reset(); S._set({sigCd:0});
               window.__frz=true; S.sim(0.5,true,true); S.sim(0.01,false,true); G.stepN(hero==='m'?6:40); }""",[cx,cz,hero])
            pg.wait_for_timeout(900); pg.screenshot(path=f'{ROOT}/shots/gd10/skills_sig_{hero}_{MODE}.png')
            ctx.close()
    print('SECTION_DONE',SECS,flush=True)
    b.close()
print('ERRS',errs[:8])
chk('no_page_errors',len(errs)==0,errs[:5])
print('FAILS',fails); sys.exit(1 if fails else 0)
