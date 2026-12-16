# GD-10 stage 1 test: Elite Powers.  usage: python3 test_gd10_elite.py [844|desktop] [section ...]
# sections: table build headlong pyrrhic bequest clutch hoarfrost retort covenant ghostwrit livid undertow double shards bestiary save nav calls
import os, sys, time, json, threading, http.server, functools, subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
MODE=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] in ('844','desktop') else '844'
ALL=['table','build','headlong','pyrrhic','bequest','clutch','hoarfrost','retort','covenant','ghostwrit','livid','undertow','double','shards','bestiary','nav','save']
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
    if 'table' in SECS:
        ctx,pg=page()
        r=pg.evaluate("""()=>{ const G=window.__game; let s=1; const R=()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; const out={};
          for(const n of [1,2,3,4,5,6,7,8,9,10,11,12,13,15,16,30,31,45]){ let pw=0, dbl=0, tri=0, N=6000; const seen={}, fam={}; let famBad=0; for(let i=0;i<N;i++){ const r=G.pickPowers(n,((n-1)%15)+1,R); if(!r) continue; pw++; if(r.length>1) dbl++; if(r.length>2) tri++; for(const k of r) seen[k]=(seen[k]||0)+1; const fs=r.map(k=>G.EP[k].fam); if(new Set(fs).size!==fs.length) famBad++; } out[n]={share:+(pw/N).toFixed(2),dbl:+(dbl/Math.max(1,pw)).toFixed(2),tri:+(tri/Math.max(1,pw)).toFixed(3),ids:Object.keys(seen).sort(),famBad}; } return out; }""")
        FL={'headlong':2,'pyrrhic':3,'bequest':4,'clutch':5,'hoarfrost':6,'retort':7,'covenant':8,'ghostwrit':9,'livid':10,'undertow':11}
        okU=all(all(FL[k]<=int(n) for k in v['ids']) for n,v in r.items())
        chk('table_unlock_floors',okU,{n:v['ids'] for n,v in r.items() if int(n) in (2,3,6,11)})
        chk('table_f1_none',r['1']['share']==0 and r['1']['ids']==[])
        chk('table_f2_headlong_only',r['2']['ids']==['headlong'])
        chk('table_one_new_per_floor',all(FL[k]<=int(n) for n,v in r.items() for k in v['ids']) and all(len(r[str(n)]['ids'])>=min(n-1,10) for n in [2,3,4,5,6,7,8,9,10,11]),{n:len(r[str(n)]['ids']) for n in [2,3,4,5,6,7,8,9,10,11]})
        sh={2:.40,3:.55,4:.70,5:.70,6:.85,7:.85,9:.85,10:1,11:1,12:1,13:1,15:1,16:1}
        chk('table_share',all(abs(r[str(n)]['share']-v)<0.05 for n,v in sh.items()),{n:r[str(n)]['share'] for n in sh})
        db={2:0,6:0,7:.2,9:.2,10:.35,12:.35,13:.5,15:.5,16:.5,30:.5,31:.6}
        chk('table_double_share',all(abs(r[str(n)]['dbl']-v)<0.05 for n,v in db.items()),{n:r[str(n)]['dbl'] for n in db})
        chk('table_families_differ',all(v['famBad']==0 for v in r.values()))
        chk('table_triples_only_31plus',all(v['tri']==0 for n,v in r.items() if int(n)<31) and r['45']['tri']>0.01 and r['31']['tri']>0.01,{'31':r['31']['tri'],'45':r['45']['tri']})
        ctx.close()
    # ------------------------------------------------------------------ build (every floor + remainder depths)
    if 'build' in SECS:
        ctx,pg=page(); play(pg)
        tot=0
        for n in list(range(1,16))+[16,20,31]:
            r=pg.evaluate("""(n)=>{ const G=window.__game; if(n>15&&!G.descent){ G.newRunOpt({descent:true}); } G.devFloor(n); const L=G.L; const rooms=G.Lrooms; const pit=L.pit; const out={n,el:0,pwr:0,bad:[],maxRoom:0,doubles:0,tags:0};
          const perRoom=new Map(); for(const e of G.enemies){ if(!e.elite) continue; out.el++; if(!e.pw) continue; out.pwr++; if(e.pw.length>1) out.doubles++; const dl=G.Ep.constructor?0:0;
            for(const id of e.pw) if(G.EP[id].fl>G.depth) out.bad.push('locked:'+id);
            if(Math.hypot(e.x-pit.cx,e.z-pit.cz)<8) out.bad.push('pit'); if(e.x>L.start.x&&e.x<L.start.x+L.start.w&&e.z>L.start.z&&e.z<L.start.z+L.start.h) out.bad.push('start');
            if(e===G.boss) out.bad.push('boss'); const rm=rooms.find(r=>e.x>=r.x&&e.x<=r.x+r.w&&e.z>=r.z&&e.z<=r.z+r.h); const k=rm?rooms.indexOf(rm):-1; perRoom.set(k,(perRoom.get(k)||0)+1); }
          for(const v of perRoom.values()) out.maxRoom=Math.max(out.maxRoom,v); out.depth=G.depth; return out; }""",n)
            tot+=r['pwr']
            capN=2 if r['depth']<7 else 3
            chk(f'build_f{n}',(r['n']>1 or r['pwr']==0) and not r['bad'] and r['maxRoom']<=capN,r)
        ctx.close()
    # ------------------------------------------------------------------ per-power behaviour
    def powerTest(name,fn):
        if name not in SECS: return
        ctx,pg=page(); play(pg)
        try: fn(pg)
        except Exception as ex: chk(name+'_exception',False,str(ex)[:300])
        ctx.close()
    def headlong(pg):
        a=pg.evaluate("T10.arena(11)"); cx,cz=a['cx'],a['cz']; room=a['room']
        # elite on the west side, hero in line 6 tiles east; hero dodges the lane
        r=pg.evaluate("""([cx,cz])=>{ const e=T10.pw('ghoul',cx-6,cz,['headlong']); const s=e.pws.headlong; s.cd=0.1; e.dmg=40; window._e=e; T10.hero(cx,cz); const hp0=T10.hp(); let t0=T10.run(400,()=>s.p==='tele'); const mk1=window.__game.Ep.live; let tele=T10.run(400,()=>s.p==='charge'); T10.hero(cx,cz+4); const x0=e.x; const hz=T10.run(400,()=>s.p!==('charge')&&s.p!=='tele'); return {t0,tele,mk1,hp:hp0-T10.hp(),p:s.p,ex:e.x-x0}; }""",[cx,cz])
        chk('headlong_telegraph_ge_0.6s',r['tele']>=0.78*120-3 and r['mk1']>=1,r)
        chk('headlong_dodged_no_damage',r['hp']==0,r)
        # now stand in the lane: damage, capped at 40% max HP
        r=pg.evaluate("""([cx,cz])=>{ const e=window._e, s=e.pws.headlong; T10.run(1200,()=>s.p===null); e.x=e.px=cx-6; e.z=e.pz=cz; s.cd=0.05; T10.hero(cx,cz); const hp0=T10.hp(); T10.run(900,()=>s.p==='charge'); T10.run(300,()=>s.p!=='charge'); return {hp:hp0-T10.hp(),max:window.__game.H.maxHp,p:s.p}; }""",[cx,cz])
        chk('headlong_hits_in_lane',r['hp']>0 and r['hp']<=0.40*r['max']+1,r)
    powerTest('headlong',headlong)

    def arena(pg,n=11): return pg.evaluate("n=>T10.arena(n)",n)
    # (replaces the first headlong wall test) wall crash -> stun 1.5 s
    def headlong_wall(pg):
        a=arena(pg)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; let wx=cx; while(!G.solid(Math.floor(wx),Math.floor(cz))&&wx<cx+40) wx+=1; const ex=wx-6.5; const e=T10.pw('ghoul',ex,cz,['headlong']); const s=e.pws.headlong; s.cd=0.05; T10.hero(ex+4,cz); let st=T10.run(300,()=>s.p==='tele'); T10.hero(ex+4,cz+5); const hs=T10.run(900,()=>s.p==='stun'); let n=0; while(s.p==='stun'&&n<400){ G.stepN(1); n++; } return {wx,ex,st,hs,stunSteps:n,p:s.p}; }""",[a['cx'],a['cz']])
        chk('headlong_wall_stun_1.5s',r['hs']>0 and 175<=r['stunSteps']<=185,r)
    if 'headlong' in SECS:
        ctx,pg=page(); play(pg)
        try: headlong_wall(pg)
        except Exception as ex: chk('headlong_wall_exception',False,str(ex)[:300])
        ctx.close()
    def pyrrhic(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx-8,cz,['pyrrhic']); T10.hero(cx+5,cz); G.setH({god:true}); T10.run(520,()=>false); G.setH({god:false,iframe:0}); const L=G.Ep.emberList; const out={n:L.length,mine:L.every(b=>b.o===e)}; e.pw=null; return out; }""",[cx,cz])
        chk('pyrrhic_trail_of_embers',1<=r['n']<=4 and r['mine'],r)
        r=pg.evaluate("""()=>{ const G=window.__game; const b=G.Ep.emberList[0]; const out={}; T10.hero(b.x,b.z); b.t=0.1; b.tick=0; const h0=T10.hp(); T10.run(70,()=>false); out.glowDmg=h0-T10.hp(); out.t=+b.t.toFixed(2);
            b.t=1.0; b.tick=0; G.setH({iframe:0}); const h1=T10.hp(); T10.run(75,()=>false); out.litDmg=h1-T10.hp(); out.cap=G.H.maxHp*0.1;
            b.t=1.0; b.tick=0; G.setH({st:'dodge',dodgeT:0.1,dx:0,dz:0,iframe:0.4}); const h2=T10.hp(); T10.run(30,()=>false); out.rollDmg=h2-T10.hp();
            G.setH({st:'free',iframe:0}); const o=G.spawnAt('ghoul',b.x,b.z); o.awake=false; o.cd=1e9; b.t=1.0; b.tick=0; T10.hero(b.x+9,b.z); const hp0=o.hp; T10.run(70,()=>false); out.otherDmg=hp0-o.hp; return out; }""")
        chk('pyrrhic_glow_0.9s_no_damage',r['glowDmg']==0 and r['t']<0.9,r)
        chk('pyrrhic_lit_burns_hero',r['litDmg']>0 and r['litDmg']<=r['cap']*2,r)
        chk('pyrrhic_roll_over_ember_safe',r['rollDmg']==0,r)
        chk('pyrrhic_hurts_other_enemies',r['otherDmg']>0,r)
    powerTest('pyrrhic',pyrrhic)
    def bequest(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+2,cz,['bequest']); e.xp=0; T10.hero(cx,cz); G.killEnemy(e); G.setH({maxHp:100000,hp:100000}); const h0=T10.hp(); const out={bombs:G.Ep.bombList.length,live:G.Ep.live}; T10.run(100,()=>false); out.early=h0-T10.hp(); T10.run(30,()=>false); out.late=h0-T10.hp(); out.max=G.H.maxHp; out.bombsAfter=G.Ep.bombList.length; out.liveAfter=G.Ep.live; out.shard=G.matDrops.filter(d=>d.id==='shard').reduce((a,d)=>a+d.n,0); return out; }""",[cx,cz])
        chk('bequest_ring_telegraph_1.0s_then_blast',r['bombs']==1 and r['live']>=2 and r['early']==0 and 0<r['late']<=0.45*r['max']+1 and r['bombsAfter']==0 and r['liveAfter']==0,r)
        chk('bequest_drops_shard',r['shard']==1,r)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+2,cz,['bequest']); T10.hero(cx-5,cz); G.setH({iframe:0}); e.xp=0; G.killEnemy(e); G.setH({maxHp:100000,hp:100000}); const h0=T10.hp(); T10.run(140,()=>false); return {dmg:h0-T10.hp()}; }""",[cx,cz])
        chk('bequest_outside_ring_safe',r['dmg']==0,r)
    powerTest('bequest',bequest)
    def clutch(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+4,cz,['clutch']); const s=e.pws.clutch; s.cd=0.1; T10.hero(cx,cz); const t0=T10.run(200,()=>s.p==='crack'); const live=G.Ep.live; const t1=T10.run(300,()=>e.kids.length>=2); const k=e.kids.slice(); const ok=k.every(q=>q.kid&&q.xp===0&&!q.elite); const kills0=G.stats.kills, str0=G.streak; G.killEnemy(k[0]); const out={t0,live,tele:t1,kids:k.length,ok,killsDelta:G.stats.kills-kills0,streakDelta:G.streak-str0,drops:G.lootArr.length};
            s.cd=0.1; T10.run(300,()=>e.kids.filter(q=>!q.dead).length>=3); out.after2=e.kids.filter(q=>!q.dead).length; s.cd=0.1; T10.run(400,()=>false); out.after3=e.kids.filter(q=>!q.dead).length; return out; }""",[cx,cz])
        chk('clutch_crack_tele_1.0s_spawns_2',r['live']>=1 and 117<=r['tele']<=135 and r['kids']==2 and r['ok'],r)
        chk('clutch_kids_give_nothing',r['killsDelta']==0 and r['streakDelta']==0,r)
        chk('clutch_never_more_than_4',r['after2']>=3 and r['after3']<=4,r)
    powerTest('clutch',clutch)
    def hoarfrost(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+3,cz,['hoarfrost']); const s=e.pws.hoarfrost; s.cd=0.1; T10.hero(cx,cz); T10.run(200,()=>s.p==='tele'); const live=G.Ep.live; const h0=T10.hp(); const tele=T10.run(200,()=>s.p===null); const out={live,tele,dmg:h0-T10.hp(),slow:G.Ep.slowMul()}; T10.run(250,()=>G.Ep.slowMul()===1); out.slowAfter=G.Ep.slowMul(); return out; }""",[cx,cz])
        chk('hoarfrost_tele_0.9s_then_slow',r['live']>=2 and 105<=r['tele']<=125 and r['dmg']>0 and abs(r['slow']-0.65)<0.01 and r['slowAfter']==1,r)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=[...G.enemies].find(q=>q.pw); const s=e.pws.hoarfrost; T10.run(1200,()=>s.p===null); e.x=e.px=cx+3; e.z=e.pz=cz; T10.hero(cx,cz); G.setH({iframe:0}); s.cd=0.05; T10.run(200,()=>s.p==='tele'); T10.run(200,()=>s.t<0.03); G.setH({st:'dodge',dodgeT:0.1,dodgeCD:0,dx:0,dz:0,iframe:0.5,perfect:false}); const h0=T10.hp(); T10.run(8,()=>false); return {dmg:h0-T10.hp(),slow:G.Ep.slowMul(),perfectN:G.perfectN}; }""",[cx,cz])
        chk('hoarfrost_roll_cancels',r['dmg']==0 and r['slow']==1,r)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=[...G.enemies].find(q=>q.pw); const s=e.pws.hoarfrost; T10.run(1200,()=>s.p===null); G.setH({st:'free',iframe:0,dodgeT:0}); e.x=e.px=cx+5.8; e.z=e.pz=cz; T10.hero(cx,cz); s.cd=0.05; const h0=T10.hp(); T10.run(300,()=>false); return {dmg:h0-T10.hp(),slow:G.Ep.slowMul()}; }""",[cx,cz])
        chk('hoarfrost_outside_radius_safe',r['dmg']==0 and r['slow']==1,r)
    powerTest('hoarfrost',hoarfrost)
    def retort(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+4,cz,['retort']); const s=e.pws.retort; s.cd=0.1; T10.hero(cx,cz); T10.run(200,()=>s.p==='tele'); const live=G.Ep.live; const tele=T10.run(200,()=>e.shell===true); const out={live,tele};
            const h0=T10.hp(); G.hitMelee(e,100); out.refl=h0-T10.hp(); T10.run(80,()=>false); const h1=T10.hp(); G.damageEnemy(e,100); out.ranged=h1-T10.hp(); const up=T10.run(400,()=>e.shell===false); out.up=up; out.liveEnd=G.Ep.live; return out; }""",[cx,cz])
        chk('retort_tele_0.6s_then_shell',r['live']>=1 and 69<=r['tele']<=85,r)
        chk('retort_reflects_melee_25pct',0<r['refl']<=25.1,r)
        chk('retort_ignores_ranged',r['ranged']==0,r)
        chk('retort_shell_2s',140<=r['up']<=200 and r['liveEnd']==0,r)
    powerTest('retort',retort)
    def covenant(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+5,cz,['covenant']); const al=[[4,2],[6,-2],[5,3]].map(([dx,dz])=>{ const q=G.spawnAt('ghoul',cx+dx,cz+dz); q.awake=true; q.st='chase'; q.cd=1e9; q.hp=q.max=1e9; return q; }); T10.hero(cx-4,cz); T10.run(260,()=>false); const s=e.pws.covenant; const out={allies:s.allies.length,bound:al.filter(q=>q.tb===e).length,carriers:G.Ep.carriers};
            const q=s.allies[0]; const ctl=G.spawnAt('ghoul',cx-9,cz+3); ctl.cd=1e9; ctl.awake=false; ctl.hp=ctl.max=1e9; const a0=q.hp, c0=ctl.hp; G.damageEnemy(q,40); G.damageEnemy(ctl,40); out.bound_dmg=+(a0-q.hp).toFixed(1); out.ctl_dmg=+(c0-ctl.hp).toFixed(1);
            q.x=q.px=cx+30; T10.run(3,()=>false); out.snapped=!q.tb; G.killEnemy(e); out.afterDeath=al.filter(z=>z.tb).length; return out; }""",[cx,cz])
        chk('covenant_ties_3_allies',r['allies']==3 and r['bound']==3 and r['carriers']==1,r)
        chk('covenant_bound_take_half',abs(r['bound_dmg']-20)<3 and r['ctl_dmg']>=35,r)
        chk('covenant_snaps_far_and_on_death',r['snapped'] and r['afterDeath']==0,r)
        # threads and glyph tags are drawn
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; G.Ep.reset(); const e=T10.pw('ghoul',cx+5,cz,['covenant']); const al=[[4,2],[6,-2]].map(([dx,dz])=>{ const q=G.spawnAt('ghoul',cx+dx,cz+dz); q.awake=true; q.st='chase'; q.cd=1e9; q.hp=q.max=1e9; return q; }); T10.hero(cx+1,cz); G.setH({god:true}); T10.run(200,()=>false); return e.pws.covenant.allies.length; }""",[cx,cz])
        pg.wait_for_timeout(1200)
        r2=pg.evaluate("""()=>{ const G=window.__game; let thr=0; G.scene.traverse(o=>{ if(o.isLineSegments&&o.visible&&o.userData&&o.userData.keep) thr++; }); return {thr,bind:[...document.querySelectorAll('.eptag.bind')].filter(d=>d.style.display!=='none').length,tags:[...document.querySelectorAll('.eptag:not(.bind)')].filter(d=>d.style.display!=='none').length}; }""")
        chk('covenant_threads_and_glyphs_drawn',r>=2 and r2['thr']>=1 and r2['bind']>=1 and r2['tags']>=1,[r,r2])
    powerTest('covenant',covenant)
    def ghostwrit(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+6,cz,['ghostwrit']); const s=e.pws.ghostwrit; s.cd=0.1; T10.hero(cx,cz); T10.run(200,()=>s.p==='ink'); const out={ghost:e.ghost,live:G.Ep.live}; const h0=e.hp; G.damageEnemy(e,50); out.inv=h0-e.hp; T10.hero(cx-4,cz); const h1=T10.hp(); out.ink=T10.run(200,()=>s.p==='rec'); out.at=Math.hypot(e.x-cx,e.z-cz); out.dmg=h1-T10.hp(); out.ghostAfter=e.ghost; T10.run(400,()=>s.p===null); return out; }""",[cx,cz])
        chk('ghostwrit_ink_0.8s_invulnerable_dodgeable',r['ghost'] and r['live']>=1 and r['inv']==0 and 93<=r['ink']<=110 and r['at']<0.05 and r['dmg']==0 and not r['ghostAfter'],r)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=[...G.enemies].find(q=>q.pw); const s=e.pws.ghostwrit; T10.run(2000,()=>s.p===null); e.x=e.px=cx+6; e.z=e.pz=cz; G.setH({iframe:0}); T10.hero(cx,cz); s.cd=0.05; const h0=T10.hp(); T10.run(300,()=>s.p==='rec'); return {dmg:h0-T10.hp(),max:G.H.maxHp}; }""",[cx,cz])
        chk('ghostwrit_swipe_hits_if_you_stay',r['dmg']>0 and r['dmg']<=0.40*r['max']+1,r)
    powerTest('ghostwrit',ghostwrit)
    def livid(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+6,cz,['livid']); const s=e.pws.livid; s.cd=0.1; T10.hero(cx,cz); T10.run(200,()=>s.p==='tele'); const mk=G.Ep.markInfo().map(m=>m.k); const h0=T10.hp(); const tele=T10.run(200,()=>s.p===null); return {tele,mk,dmg:h0-T10.hp(),max:G.H.maxHp}; }""",[cx,cz])
        chk('livid_lock_0.7s_then_bolt','cross' in r['mk'] and 'beam' in r['mk'] and 81<=r['tele']<=100 and 0<r['dmg']<=0.40*r['max']+1,r)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=[...G.enemies].find(q=>q.pw); const s=e.pws.livid; T10.run(1200,()=>s.p===null); G.setH({iframe:0}); e.x=e.px=cx+6; e.z=e.pz=cz; T10.hero(cx,cz); s.cd=0.05; T10.run(200,()=>s.p==='tele'); T10.run(200,()=>s.t<0.2); T10.hero(cx-3.5,cz+2); const h0=T10.hp(); T10.run(60,()=>s.p===null); return {dmg:h0-T10.hp()}; }""",[cx,cz])
        chk('livid_move_after_lock_dodges',r['dmg']==0,r)
        # line of sight: a wall between you and it breaks the lock
        r=pg.evaluate("""()=>{ const G=window.__game; const e=[...G.enemies].find(q=>q.pw); const s=e.pws.livid; T10.run(1200,()=>s.p===null); G.setH({iframe:0}); const sol=G.solid; let n=0; G.setH({god:true}); return {ok:true}; }""")
    powerTest('livid',livid)
    def undertow(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+5,cz,['undertow']); const s=e.pws.undertow; s.cd=0.1; T10.hero(cx,cz); T10.run(200,()=>s.p==='tele'); const live=G.Ep.live; const d0=Math.hypot(G.H.x-e.x,G.H.z-e.z); const h0=T10.hp(); const tele=T10.run(200,()=>s.p==='pull'); const d1=(T10.run(60,()=>s.p==='slam'),Math.hypot(G.H.x-e.x,G.H.z-e.z)); T10.run(60,()=>s.p===null); return {live,tele,d0,d1,dmg:h0-T10.hp(),max:G.H.maxHp}; }""",[cx,cz])
        chk('undertow_tele_1.0s_pull_3_slam',r['live']>=2 and 117<=r['tele']<=135 and 2.4<=r['d0']-r['d1']<=3.3 and 0<r['dmg']<=0.45*r['max']+1,r)
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=[...G.enemies].find(q=>q.pw); const s=e.pws.undertow; T10.run(1300,()=>s.p===null); G.setH({st:'free',iframe:0}); e.x=e.px=cx+5; e.z=e.pz=cz; T10.hero(cx,cz); s.cd=0.05; T10.run(200,()=>s.p==='tele'); T10.run(200,()=>s.t<0.03); G.setH({st:'dodge',dodgeT:0.1,dodgeCD:0,dx:0,dz:0,iframe:0.6,perfect:false}); const h0=T10.hp(), x0=G.H.x; T10.run(60,()=>s.p===null); return {dmg:h0-T10.hp(),moved:Math.abs(G.H.x-x0)}; }""",[cx,cz])
        chk('undertow_roll_cancels_pull',r['dmg']==0 and r['moved']<0.3,r)
    powerTest('undertow',undertow)
    def double(pg):
        a=arena(pg,15); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; const e=T10.pw('ghoul',cx+6,cz,['headlong','livid','pyrrhic'],false); e.cd=1e9; e.pws.headlong.cd=0.1; e.pws.livid.cd=0.1; T10.hero(cx-3,cz); G.setH({god:true}); let both=0, seenH=0, seenL=0; for(let i=0;i<3000;i++){ if(i%90==0) T10.hero(e.x-5,e.z); G.stepN(1); const a=e.pws.headlong.p, b=e.pws.livid.p; if(a&&b) both++; if(a) seenH++; if(b) seenL++; if(a==null&&b==null&&e.pbusy) both+=1000; } return {both,seenH,seenL,dbl:e.double}; }""",[cx,cz])
        chk('double_powers_never_overlap',r['both']==0 and r['seenH']>0 and r['seenL']>0 and r['dbl'],r)
    powerTest('double',double)

    def shards(pg):
        a=arena(pg); cx,cz=a['cx'],a['cz']
        r=pg.evaluate("""([cx,cz])=>{ const G=window.__game; G.setH({god:true}); const mk=(ids,el)=>{ const e=el?T10.pw('ghoul',cx+3,cz,ids):G.spawnAt('ghoul',cx+3,cz); if(!el){ e.elite=true; } e.xp=0; return e; }; const n0=()=>G.matDrops.filter(d=>d.id==='shard'&&!d.dead).reduce((a,d)=>a+d.n,0);
          const e1=mk(['headlong'],true); G.killEnemy(e1); const single=n0(); const e2=mk(['headlong','livid'],true); G.killEnemy(e2); const dbl=n0()-single; const e3=G.spawnAt('ghoul',cx+3,cz); e3.elite=true; e3.xp=0; G.killEnemy(e3); const plain=n0()-single-dbl;
          const h0=G.H.shards|0; T10.hero(cx+3,cz); T10.run(200,()=>false); G.setH({maxHp:100000,hp:100000}); return {single,dbl,plain,got:(G.H.shards|0)-h0,left:n0()}; }""",[cx,cz])
        chk('shards_single_1_double_2_plain_0_and_collect',r['single']==1 and r['dbl']==2 and r['plain']==0 and r['got']==3 and r['left']==0,r)
    powerTest('shards',shards)
    def bestiary(pg):
        r=pg.evaluate("""()=>{ const G=window.__game; G.META.best['eps:headlong']=1; G.META.best['ep:headlong']=3; G.toggleBestiary(true); G.setBestTab(1); const rows=[...document.querySelectorAll('#best-list .brow.ep')]; const names=rows.map(r=>r.querySelector('b').textContent); const seen=rows.filter(r=>!r.classList.contains('unk')).length; const sum=document.getElementById('best-sum').textContent; const tabOn=document.getElementById('bt1').classList.contains('on'); G.setBestTab(0); const rows0=document.querySelectorAll('#best-list .brow:not(.ep)').length; return {n:rows.length,names:names.slice(0,3),seen,sum:sum.slice(0,60),tabOn,rows0}; }""")
        chk('bestiary_powers_tab',r['n']==10 and r['seen']==1 and r['tabOn'] and r['rows0']>10 and r['names'][1].startswith('???'),r)
    powerTest('bestiary',bestiary)
    def nav(pg):
        # keyboard / gamepad / touch navigation of the Bestiary tabs
        pg.evaluate("()=>{ const G=window.__game; for(const k of G.EP_IDS){ G.META.best['eps:'+k]=1; G.META.best['ep:'+k]=5; } }")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
        st=pg.evaluate(g+'.state'); pg.keyboard.press('KeyB'); pg.wait_for_timeout(250 if MOB else 1800)
        shown=pg.evaluate("document.getElementById('best').classList.contains('show')")
        pg.keyboard.press('Tab'); pg.wait_for_timeout(250 if MOB else 1800); t1=pg.evaluate("document.getElementById('bt1').classList.contains('on')")
        pg.keyboard.press('Tab'); pg.wait_for_timeout(250 if MOB else 1800); t0=pg.evaluate("document.getElementById('bt0').classList.contains('on')")
        pg.evaluate(g+".press('Pad5')"); pg.wait_for_timeout(250 if MOB else 1800); p5=pg.evaluate("document.getElementById('bt1').classList.contains('on')")
        ovf=pg.evaluate("(()=>{const l=document.getElementById('best-list'); return l.scrollHeight>l.clientHeight+4;})()"); pg.evaluate(g+".press('Pad13')"); pg.wait_for_timeout(250 if MOB else 1800); sc=pg.evaluate("document.getElementById('best-list').scrollTop")
        pg.evaluate(g+".press('Pad4')"); pg.wait_for_timeout(250 if MOB else 1800); p4=pg.evaluate("document.getElementById('bt0').classList.contains('on')")
        if MOB: pg.tap('#bt1')
        else: pg.click('#bt1')
        pg.wait_for_timeout(250 if MOB else 1800); tp=pg.evaluate("document.getElementById('bt1').classList.contains('on')")
        pg.evaluate(g+".press('Pad1')"); pg.wait_for_timeout(250 if MOB else 1800); closed=not pg.evaluate("document.getElementById('best').classList.contains('show')")
        chk('bestiary_nav_keyboard_pad_touch',st=='pause' and shown and t1 and t0 and p5 and (sc>0 or not ovf) and p4 and tp and closed,{'st':st,'shown':shown,'tab':t1,'tab0':t0,'rb':p5,'scroll':sc,'lb':p4,'tap':tp,'closed':closed})
    powerTest('nav',nav)
    def save(pg):
        r=pg.evaluate("""()=>{ const G=window.__game; G.newRunOpt({}); G.setH({shards:7}); G.save(); const raw=JSON.parse(G.saveRaw); const had=raw.H.shards; delete raw.H.shards; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const old=G.H.shards; raw.H.shards=7; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const back=G.H.shards; raw.H.shards='junk'; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const junk=G.H.shards; raw.H.shards=-5; localStorage.setItem('remnant.save.v1',JSON.stringify(raw)); G.continueRun(); const neg=G.H.shards; return {had,old,back,junk,neg}; }""")
        pg.wait_for_timeout(1500)
        chk('save_shards_default_roundtrip_corrupt',r['had']==7 and r['old']==0 and r['back']==7 and r['junk']==0 and r['neg']==0,r)
        r=pg.evaluate("""()=>{ localStorage.setItem('remnant.save.v1','{"v":1,"H":"x","depth":2}'); const G=window.__game; G.continueRun(); return G.state; }""")
        pg.wait_for_timeout(800)
        chk('save_corrupt_keeps_gd8_fallback',pg.evaluate(g+".state") in ('title','play','safe','levelup'),r)
    if 'save' in SECS:
        ctx,pg=page(); play(pg)
        try: save(pg)
        except Exception as ex: chk('save_exception',False,str(ex)[:300])
        ctx.close()

    if 'calls' in SECS:
        ctx,pg=page(); play(pg)
        worst=0
        for n in [int(x) for x in os.environ.get('FL','2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,31').split(',')]:
            pg.evaluate(f"{g}.buildLevel({n})"); pg.wait_for_function(f"{g}.floor==={n}&&!{g}.inSafe",timeout=60000); pg.wait_for_timeout(900)
            if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
            r=pg.evaluate("""()=>{ const G=window.__game; G.setH({god:true}); const L=G.L; let best=null,bc=-1; for(const rm of L.rooms){ if(rm===L.stairs) continue; let c=0; for(const e of G.enemies){ if(!e.dead&&Math.abs(e.x-rm.cx)<=rm.w/2+1&&Math.abs(e.z-rm.cz)<=rm.h/2+1) c++; } if(c>bc){bc=c;best=rm;} } T10.hero(best.cx,best.cz); let np=0; for(const e of G.enemies){ if(e.pw&&Math.abs(e.x-best.cx)<10&&Math.abs(e.z-best.cz)<10) np++; } const ids=['livid','hoarfrost','headlong']; ids.forEach((id,k)=>{ const a=k*2.1; const e=T10.pw('ghoul',best.cx+Math.cos(a)*4,best.cz+Math.sin(a)*4,[id]); e.awake=true; e.pws[id].cd=0.1; }); for(const e of G.enemies){ if(!e.dead&&Math.abs(e.x-best.cx)<10&&Math.abs(e.z-best.cz)<10){ e.awake=true; } } return {room:[best.cx,best.cz],near:bc,np}; }""")
            mx=0
            for i in range(24):
                pg.wait_for_timeout(250); mx=max(mx,pg.evaluate(g+'.drawCalls'))
            marks=pg.evaluate(g+'.Ep.markInfo().length')
            print('CALLS',n,mx,r,'marks',marks,flush=True); worst=max(worst,mx)
            chk(f'f{n}_calls_le_500_powered',mx<=500 or not MOB,mx)
        print('WORST_CALLS',worst,flush=True)
        ctx.close()
    if 'shots' in SECS:
        os.makedirs(ROOT+'/shots/gd10',exist_ok=True)
        ctx,pg=page(); play(pg)
        a=pg.evaluate("n=>T10.arena(n)",2); cx,cz=a['cx'],a['cz']
        def shot(name,setup,until,extra=''):
            pg.evaluate("window.__frz=false")
            pg.evaluate("""([cx,cz,setup,until])=>{ const G=window.__game; G.Ep.reset(); for(const e of G.enemies){ if(e.root.parent) e.root.parent.remove(e.root); } G.enemies.length=0; G.setH({god:true,iframe:0,st:'free'}); T10.hero(cx,cz); window.__frz=true; let best=null; for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,-.7],[.7,-.7],[-.7,.7]]){ const sc=G.toScreen(cx+dx*5.5,0,cz+dz*5.5); const ok=T10.free(cx+dx*5.5,cz+dz*5.5)&&T10.free(cx+dx*2.5,cz+dz*2.5); const sco=(dx===1&&dz===0?0:1)+(ok?0:9999); if(!best||sco<best[0]) best=[sco,dx,dz]; } window._ux=best[1]; window._uz=best[2]; const r=new Function('G','cx','cz','ux','uz','return ('+setup+')')(G,cx,cz,best[1],best[2]); T10.run(1500,new Function('return '+until)()); window.__frz=true; return 1; }""",[cx,cz,setup,until])
            pg.wait_for_timeout(700)
            print(name,pg.evaluate('JSON.stringify([window.__game.Ep.markInfo(),window.__game.Ep.live,window._e&&window._e.pws&&Object.values(window._e.pws).map(q=>q.p),window.__game.scene.children.filter(o=>o.userData&&o.userData.keep&&o.visible).length])'),flush=True)
            pg.screenshot(path=f'{ROOT}/shots/gd10/ps_{name}_{MODE}.png')
        P=lambda id,pos,extra='': "(()=>{ const e=T10.pw('ghoul',"+pos.replace('cx+7,cz','cx+ux*8,cz+uz*8').replace('cx-9,cz','cx-ux*9,cz-uz*9').replace('cx+3,cz','cx+ux*3,cz+uz*3').replace('cx+4,cz','cx+ux*4,cz+uz*4').replace('cx+5,cz','cx+ux*5,cz+uz*5').replace('cx+4.5,cz','cx+ux*4.5,cz+uz*4.5')+",['"+id+"']); window._e=e; e.pws['"+id+"'].cd=0.05; return e; })()"
        shot('headlong',P('headlong','cx+7,cz'),"()=>window._e.pws.headlong.s&&0||(window._e.pws.headlong.p==='tele'&&window._e.pws.headlong.t<0.3)")
        shot('pyrrhic',P('pyrrhic','cx-9,cz'),"()=>window.__game.Ep.embers>=3&&window.__game.Ep.emberList.some(b=>b.t>1.0)")
        shot('bequest',"(()=>{ const e=T10.pw('ghoul',cx+ux*2,cz+uz*2,['bequest']); e.xp=0; G.killEnemy(e); return 1; })()","()=>window.__game.Ep.bombList.length&&window.__game.Ep.bombList[0].t>0.6")
        shot('clutch',P('clutch','cx+4,cz'),"()=>window._e.pws.clutch.p==='crack'&&window._e.pws.clutch.t<0.35")
        shot('hoarfrost',P('hoarfrost','cx+3,cz'),"()=>window._e.pws.hoarfrost.p==='tele'&&window._e.pws.hoarfrost.t<0.12")
        shot('retort',P('retort','cx+3,cz'),"()=>window._e.shell===true")
        shot('covenant',"(()=>{ const e=T10.pw('ghoul',cx+ux*3,cz+uz*3,['covenant']); window._e=e; [[1.5,1.5],[-1.5,1.2],[1,-1.5]].forEach(([dx,dz])=>{ const q=G.spawnAt('ghoul',cx+ux*3+dx,cz+uz*3+dz); q.awake=true; q.st='chase'; q.cd=1e9; q.hp=q.max=1e9; }); return e; })()","()=>window._e.pws.covenant.allies&&window._e.pws.covenant.allies.length>=3")
        shot('ghostwrit',P('ghostwrit','cx+5,cz'),"()=>window._e.pws.ghostwrit.p==='ink'&&window._e.pws.ghostwrit.t<0.35")
        shot('livid',P('livid','cx+5,cz'),"()=>window._e.pws.livid.p==='tele'&&window._e.pws.livid.t<0.2")
        shot('undertow',P('undertow','cx+4.5,cz'),"()=>window._e.pws.undertow.p==='tele'&&window._e.pws.undertow.t<0.45")
        ctx.close()
    if 'dbg' in SECS: exec(open('/tmp/gd10_dbg_body.py').read())
    print('SECTION_DONE',SECS,flush=True)
    b.close()
print('ERRS',errs[:8])
chk('no_page_errors',len(errs)==0,errs[:5])
print('FAILS',fails); sys.exit(1 if fails else 0)
