# GD-8 test: balance (gold, boss damage, wind-up floor) + bug fixes (heap/textures, blur pause, corrupt save, touch reset, title offset, adaptive quality, cutscene resume).
# usage: python3 test_gd8.py [844|desktop] [section ...]   sections: wind boss gold remainder leak pause save touch title adapt cutres   (default: all)
import os, sys, time, json, threading, http.server, functools, subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
MODE=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] in ('844','desktop') else '844'
SECS=[a for a in sys.argv[1:] if a not in ('844','desktop')] or ['wind','boss','gold','remainder','leak','pause','save','touch','title','adapt','cutres']
MOB=(MODE=='844'); VP=(844,390) if MOB else (1280,800)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
fails=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:400],flush=True)
    if not ok: fails.append(name)
def chrome_free(maxs=6000):
    t=time.time()
    while time.time()-t<maxs:
        if subprocess.run("pgrep -f '[o]pt/google/chrome/chrome --disable' | wc -l",shell=True,capture_output=True,text=True).stdout.strip()=='0': return True
        time.sleep(1)
    return False
g='window.__game'
if not chrome_free(): print('chrome busy'); sys.exit(2)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    errs=[]
    def page(q='nocut',seed=777,clear=True,ls=None):
        ctx=b.new_context(viewport={'width':VP[0],'height':VP[1]},is_mobile=MOB,has_touch=MOB); pg=ctx.new_page()
        pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed={seed}&hero=m&'+q,timeout=120000)
        if clear or ls is not None:
            pg.evaluate('localStorage.clear()')
            if ls: pg.evaluate("o=>{ for(const k in o) localStorage.setItem(k,o[k]); }",ls)
            pg.reload(timeout=120000)
        pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(600)
        return ctx,pg
    def play(pg,descent=False):
        pg.evaluate(g+(".newRunOpt({descent:true})" if descent else ".start()")); pg.wait_for_function(g+".state==='play'||"+g+".state==='levelup'",timeout=120000); pg.wait_for_timeout(500)
        if pg.evaluate(g+'.state')=='levelup': pg.evaluate(g+'.closeLevel()')
        if descent and pg.evaluate(g+'.inSafe'):
            pg.evaluate(g+'.descend()'); pg.wait_for_function(g+'.inSafe===false',timeout=120000); pg.wait_for_timeout(600)
        pg.evaluate(g+'.god(true)')
    # ---------------------------------------------------------------- wind-up floor
    if 'wind' in SECS:
        ctx,pg=page(); play(pg); lo=9; tys={}
        for n in range(1,16):
            r=pg.evaluate("(n)=>{ const G=window.__game; G.devFloor(n); return G.enemies.map(e=>[e.type,e.variant||'',+e.wind.toFixed(3)]); }",n)
            for t,v,w in r: tys.setdefault(t,[]).append(w)
            lo=min(lo,min(w for _,_,w in r))
        mn={t:min(v) for t,v in tys.items()}
        chk('wind_min_all_floors_ge_0.45',lo>=0.449,{'min':lo,'by_type':mn})
        chk('skitters_included','skitter' in tys and mn['skitter']>=0.449,mn.get('skitter'))
        chk('wind_const',pg.evaluate(g+'.WIND_MIN')==0.45)
        ctx.close()
    # ---------------------------------------------------------------- boss vs trash
    def boss_rows(pg,floors,tag):
        rows=[]
        for n in floors:
            r=pg.evaluate("(n)=>{ const G=window.__game; G.devFloor(n); const bs=G.boss; const tr=G.enemies.filter(e=>e!==bs&&!e.elite).map(e=>e.dmg); const el=G.enemies.filter(e=>e!==bs&&e.elite).map(e=>e.dmg); return {n, big:bs?G.bossBig():0, old:bs?G.bossBigOld():0, trash:Math.max(0,...tr), elite:Math.max(0,...el), fd:G.FR.dmg}; }",n)
            rows.append(r)
        return rows
    if 'boss' in SECS:
        ctx,pg=page(); play(pg); rows=boss_rows(pg,range(1,16),'c')
        for r in rows: print('  F%d boss big %.0f (old %.0f) trash max %.0f elite max %.0f ratio %.2f'%(r['n'],r['big'],r['old'],r['trash'],r['elite'],r['big']/max(1,r['trash'])),flush=True)
        chk('boss_gt_trash_every_floor',all(r['big']>r['trash'] for r in rows),[(r['n'],round(r['big']),round(r['trash'])) for r in rows if r['big']<=r['trash']])
        chk('boss_ge_elite_F7plus',all(r['big']>=0.95*r['elite'] for r in rows if r['n']>=7),[(r['n'],round(r['big']),round(r['elite'])) for r in rows if r['n']>=7 and r['big']<0.95*r['elite']])
        chk('F1_to_F4_unchanged_learnable',all(r['big']<=r['old']*1.08 for r in rows if r['n']<=4) and rows[0]['big']<45,[round(r['big']) for r in rows[:4]])
        chk('ramp_gradual',all(rows[i+1]['big']<=rows[i]['big']*1.75 for i in range(14)),[round(r['big']) for r in rows])
        ctx.close()
    # ---------------------------------------------------------------- gold on real floor builds
    if 'gold' in SECS:
        CL="""(n)=>{ const G=window.__game; G.devFloor(n); const b0=G.lootArr.length; for(const e of G.enemies.slice()) if(!e.dead&&e!==G.boss) G.killEnemy(e); for(const c of G.crates.slice()) G.openCrate(c); for(const pr of G.props.slice()) G.breakProp(pr); for(const c of G.caches.slice()) G.openCache(c);
          let gold=0, sell=0; for(const it of G.lootArr.slice(b0)){ if(it.kind==='gold') gold+=it.val; else if(it.kind!=='potion') sell+=G.sv({...it,lvl:1}); } return {gold,sell}; }"""
        SEEDS=[int(x) for x in os.environ.get('GD8_SEEDS','777,11,4242').split(',')]; acc={n:[0,0] for n in range(1,16)}
        for sd in SEEDS:
            ctx,pg=page(seed=sd); play(pg)
            for n in range(1,16):
                r=pg.evaluate(CL,n); acc[n][0]+=r['gold']/len(SEEDS); acc[n][1]+=r['sell']/len(SEEDS)
            ctx.close()
        cum=0; out={}
        for n in range(1,16):
            cum+=acc[n][0]+acc[n][1]; out[n]=round(cum)
            if n in (1,2,3,5,8,10,12,15): print('  F%d gold drops %d + sell %d -> cumulative %d  (mean of %d seeds)'%(n,acc[n][0],acc[n][1],cum,len(SEEDS)),flush=True)
        c5,c10,c15=out[5],out[10],out[15]
        chk('gold_cum_F5_about_1.3k',700<=c5<=1700,c5); chk('gold_cum_F10_about_5.1k',2800<=c10<=6600,c10); chk('gold_cum_F15_about_11k',6300<=c15<=14300,c15)
        chk('gold_much_lower_than_127k',c15<30000,c15)
    # ---------------------------------------------------------------- THE REMAINDER economy + boss
    if 'remainder' in SECS:
        ctx,pg=page(); pg.evaluate(g+".setMeta({dsc:1})"); play(pg,True)
        r=pg.evaluate("()=>{ const G=window.__game; const out=[]; for(const d of [15,16,20,31,46,61]){ const R=G.D.descentRow(d,G.floorRow); out.push([d,+R.gold.toFixed(3),+(R.gold/(1+0.35*(d-1))).toFixed(3),+(R.gold*(10+4*d)/(1+0.35*(d-1))).toFixed(2)]); } return out; }")
        print('  depth, FR.gold, gold/shop-multiplier, sell-scale',r,flush=True)
        ref=r[0][2]; chk('descent_gold_per_price_sane',all(0.45*ref<=x[2]<=1.6*ref for x in r),r)
        rows=boss_rows(pg,[16,20,31,46],'d')
        for x in rows: print('  depth %d boss big %.0f trash max %.0f elite %.0f'%(x['n'],x['big'],x['trash'],x['elite']),flush=True)
        chk('descent_boss_gt_trash',all(x['big']>x['trash'] for x in rows),[(x['n'],round(x['big']),round(x['trash'])) for x in rows])
        w=pg.evaluate("()=>Math.min(...window.__game.enemies.map(e=>e.wind))"); chk('descent_wind_min',w>=0.449,w)
        ctx.close()
    # ---------------------------------------------------------------- heap + textures + programs
    if 'leak' in SECS:
        ctx,pg=page(); play(pg); cdp=ctx.new_cdp_session(pg); cdp.send('Performance.enable')
        def heap():
            cdp.send('HeapProfiler.collectGarbage'); pg.wait_for_timeout(300); cdp.send('HeapProfiler.collectGarbage')
            m={x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}; return m['JSHeapUsedSize']/1048576
        def mem(): return pg.evaluate(g+'.rInfoMem')
        def build(n): pg.evaluate("(n)=>window.__game.devFloor(n)",n); pg.wait_for_timeout(250); pg.evaluate("()=>window.__game.god(true)")
        TH=[3,6,9,12,15]
        for n in TH: build(n)              # warm every theme once
        h0=heap(); m0=mem(); samples=[]
        for rep in range(2):
            for n in TH: build(n); samples.append(mem())
        h1=heap(); m1=mem()
        print('  themes x2 after warm-up: heap %.1f -> %.1f MB, mem %s -> %s'%(h0,h1,m0,m1),flush=True)
        chk('heap_flat_theme_changes',h1-h0<8,round(h1-h0,2))
        chk('textures_flat_theme_changes',m1['tex']<=m0['tex']+6,[m0['tex'],m1['tex']])
        chk('programs_flat_theme_changes',m1['prog']<=m0['prog']+4,[m0['prog'],m1['prog']])
        chk('geometries_flat_theme_changes',m1['geo']<=m0['geo']*1.15+30,[m0['geo'],m1['geo']])
        build(8); h2=heap(); m2=mem()
        for i in range(8): build(8)        # restarts of the same floor
        h3=heap(); m3=mem()
        for i in range(8): build(8)
        h4=heap(); m4=mem()
        print('  8 restarts of F8: heap %.1f -> %.1f MB; 8 more -> %.1f MB; mem %s -> %s -> %s'%(h2,h3,h4,m2,m3,m4),flush=True)
        chk('heap_flat_restarts',(h4-h3)<4 and (h4-h2)<16,[round(h3-h2,2),round(h4-h3,2)]); chk('textures_flat_restarts',m3['tex']<=m2['tex']+4,[m2['tex'],m3['tex']]); chk('programs_flat_restarts',m3['prog']<=m2['prog']+2,[m2['prog'],m3['prog']])
        ctx.close()
    # ---------------------------------------------------------------- blur / pagehide pause, post-cutscene guard
    if 'pause' in SECS:
        ctx,pg=page(); play(pg)
        def ws(s,ms=20000):
            try: pg.wait_for_function(g+".state==='"+s+"'",timeout=ms)
            except Exception: pass
            return pg.evaluate(g+'.state')
        pg.evaluate("window.dispatchEvent(new Event('blur'))"); chk('blur_pauses_play',ws('pause')=='pause')
        pg.keyboard.press('Escape'); chk('resume_after_blur_pause',ws('play')=='play')
        pg.evaluate("window.dispatchEvent(new Event('pagehide'))"); chk('pagehide_pauses_play',ws('pause')=='pause')
        pg.keyboard.press('Escape'); ws('play'); pg.wait_for_timeout(300)
        pg.evaluate("window.__csEndedAt=performance.now()+20000"); pg.keyboard.press('Escape'); pg.wait_for_timeout(1500)  # future stamp = 'a cutscene just ended', robust against slow software-rendered frames
        chk('esc_ignored_within_600ms_of_cutscene',pg.evaluate(g+'.state')=='play',pg.evaluate(g+'.state'))
        pg.evaluate("window.__csEndedAt=performance.now()-700"); pg.keyboard.press('Escape'); chk('esc_pauses_after_600ms',ws('pause')=='pause')
        pg.keyboard.press('Escape'); ws('play')
        # blur while a fade is pending pauses once the fade ends
        pg.evaluate("window.__csEndedAt=-1e9"); pg.wait_for_timeout(300); pg.evaluate(g+'.fadeTest()'); pg.evaluate("window.dispatchEvent(new Event('blur'))")
        first=pg.evaluate(g+'.state'); chk('esc_ignored_during_fade_but_blur_waits_then_pauses',first=='play' and ws('pause')=='pause',first)
        ctx.close()
    # ---------------------------------------------------------------- corrupt saves
    if 'save' in SECS:
        CASES={'bag_number':{'v':1,'depth':2,'H':{'bag':5}},'bag_string':{'v':1,'depth':2,'H':{'bag':'x'}},'bag_object':{'v':1,'depth':2,'H':{'bag':{}}},'stash_object':{'v':1,'depth':2,'H':{'stash':{}}},
               'got_number':{'v':1,'depth':2,'H':{},'got':5},'got_object':{'v':1,'depth':2,'H':{},'got':{}},'stats_string':{'v':1,'depth':2,'H':{},'stats':'abc'},'H_array':{'v':1,'depth':2,'H':[]},'valid':{'v':1,'depth':2,'H':{'lvl':3,'gold':5,'bag':[]}}}
        ctx,pg=page()
        for name,sv in CASES.items():
            pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed=777&hero=m&nocut',timeout=120000); pg.evaluate("s=>localStorage.setItem('remnant.save.v1',JSON.stringify(s))",sv)
            pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500); e0=len(errs)
            if MOB: pg.touchscreen.tap(40,40)
            else: pg.keyboard.press('Enter')
            try: pg.wait_for_function(g+".state==='play'||"+g+".state==='levelup'",timeout=20000)
            except Exception: pass
            pg.wait_for_timeout(400); o=pg.evaluate("({state:window.__game.state,edgeN:window.__game.edgeN,bad:!!localStorage.getItem('remnant.save.v1.bad'),cur:!!localStorage.getItem('remnant.save.v1')})")
            ok=(o['state'] in ('play','levelup','select','intro','cutscene') and o['edgeN']==0 and len(errs)-e0<3)
            chk('save_'+name,ok,{**o,'errors':len(errs)-e0})
        # a save that still makes applySave throw (forced): fallback to a fresh run, keep a .bad copy, queue empty, no error flood
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed=777&hero=m&nocut',timeout=120000); pg.evaluate("s=>localStorage.setItem('remnant.save.v1',JSON.stringify(s))",CASES['valid'])
        pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500); e0=len(errs); pg.evaluate("window.__gd8Throw=true")
        if MOB: pg.touchscreen.tap(40,40)
        else: pg.keyboard.press('Enter')
        pg.wait_for_timeout(2500); o=pg.evaluate("({state:window.__game.state,edgeN:window.__game.edgeN,bad:!!localStorage.getItem('remnant.save.v1.bad')})")
        chk('save_throwing_apply_falls_back',o['state'] in ('play','levelup','select','cutscene') and o['edgeN']==0 and o['bad'] and len(errs)-e0<3,{**o,'errors':len(errs)-e0})
        ctx.close()
    # ---------------------------------------------------------------- touch reset (touch layouts only)
    JS="""(a)=>{ const [type,id,x,y]=a; const z=[...document.querySelectorAll('#tc div')].find(e=>getComputedStyle(e).position==='absolute'&&e.getBoundingClientRect().width>300);
      const t=new Touch({identifier:id,target:z,clientX:x,clientY:y}); const live=(type==='touchend'||type==='touchcancel')?[]:[t]; z.dispatchEvent(new TouchEvent(type,{touches:live,targetTouches:live,changedTouches:[t],bubbles:true,cancelable:true})); }"""
    if 'touch' in SECS and MOB:
        ctx,pg=page(); play(pg)
        def mv(ms=700):
            a=pg.evaluate(g+'.hs'); pg.wait_for_timeout(ms); c=pg.evaluate(g+'.hs'); return ((a['x']-c['x'])**2+(a['z']-c['z'])**2)**.5
        def drag(i=3):
            pg.evaluate(JS,['touchstart',i,150,250]); pg.evaluate(JS,['touchmove',i,235,250])
        for ev,fire in [('blur',"window.dispatchEvent(new Event('blur'))"),('pagehide',"window.dispatchEvent(new Event('pagehide'))"),('orientationchange',"window.dispatchEvent(new Event('orientationchange'))")]:
            if pg.evaluate(g+'.state')!='play': pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            drag(); run=mv(); pg.evaluate(fire); pg.wait_for_timeout(300)
            if pg.evaluate(g+'.state')=='pause': pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            pg.wait_for_timeout(500); stopped=mv(500); chk('touch_reset_on_'+ev,run>0.5 and stopped<0.1,{'ran':round(run,2),'after':round(stopped,2)})
        # pause button
        drag(); run=mv(500); pg.evaluate("document.getElementById('tb-pause').dispatchEvent(new Event('touchstart',{bubbles:true,cancelable:true}))")
        try: pg.wait_for_function(g+".state==='pause'",timeout=20000)
        except Exception: pass
        if pg.evaluate(g+'.state')=='pause':
            pg.keyboard.press('Escape')
            try: pg.wait_for_function(g+".state==='play'",timeout=20000)
            except Exception: pass
        pg.wait_for_timeout(500); chk('touch_reset_on_pause',run>0.5 and mv(500)<0.1,round(run,2))
        # stale tracked touch (touchend lost): a NEW finger id replaces it, and its end stops the hero
        drag(3); r1=mv(500); pg.evaluate(JS,['touchstart',9,160,260]); pg.evaluate(JS,['touchend',9,160,260]); pg.wait_for_timeout(500); s1=mv(500)
        chk('stale_touch_dropped_on_new_touchstart',r1>0.3 and s1<0.1,{'ran':round(r1,2),'after_new_finger_tap':round(s1,2)})
        ctx.close()
    # ---------------------------------------------------------------- title hero view offset
    if 'title' in SECS:
        ctx,pg=page(clear=True); pg.wait_for_timeout(900)
        v=pg.evaluate("(()=>{ const c=window.__game.cam3; return {en:c.view&&c.view.enabled, ox:c.view&&c.view.offsetX}; })()")
        chk('title_view_offset_'+('on' if MOB else 'off'),bool(v['en'])==MOB,v)
        if MOB:
            hx=pg.evaluate("(()=>{ const G=window.__game; const p=G.toScreen(G.H.x,0.9,G.H.z); return p; })()"); chk('title_hero_right_of_text',hx and hx[0]>=560 if isinstance(hx,list) else (hx and hx.get('x',0)>=560),hx)
            pg.touchscreen.tap(40,40); pg.wait_for_function(g+".state==='play'||"+g+".state==='levelup'||"+g+".state==='select'",timeout=60000); pg.wait_for_timeout(500)
            chk('title_offset_cleared_in_play',not pg.evaluate("!!window.__game.cam3.view.enabled"))
        ctx.close()
    # ---------------------------------------------------------------- adaptive quality + resize debounce
    if 'adapt' in SECS:
        ctx,pg=page(); play(pg)
        J=lambda a: pg.evaluate("(a)=>{ window.__game.adaptJudge(a); return window.__game.adaptInfo; }",a)
        for i in range(5): J(33.3)
        i1=pg.evaluate(g+'.adaptInfo'); chk('30fps_display_not_downgraded',i1['scale']==1,i1)
        i2=J(70); chk('slow_window_downgrades',i2['scale']<1,i2)
        for i in range(6): i3=J(11)
        chk('hysteresis_recovers_after_calm_windows',i3['scale']>i2['scale'],[i2['scale'],i3['scale']])
        i4=J(70); i4=J(70); chk('relock_after_drop_soon_after_upscale',i4['lock'] is True,i4)
        for i in range(12): i5=J(11)
        chk('no_more_upscaling_when_locked',i5['scale']<=i4['scale']+1e-9,[i4['scale'],i5['scale']])
        ctx.close()
        ctx,pg=page(); play(pg); a=pg.evaluate(g+'.rtId')
        for w in (900,880,860,840,820,844):
            pg.set_viewport_size({'width':w,'height':VP[1]}); pg.wait_for_timeout(15)
        b0=pg.evaluate(g+'.rtId')
        try: pg.wait_for_function('window.__game.rtId!=='+json.dumps(a),timeout=10000)
        except Exception: pass
        b1=pg.evaluate(g+'.rtId')
        chk('resize_debounced_single_rebuild',b0==a and b1!=a,{'during_burst_same':b0==a,'after_changed':b1!=a}); ctx.close()
    # ---------------------------------------------------------------- cutscene video resumes after an OS pause
    if 'cutres' in SECS:
        ctx,pg=page('cutscenes=1&nocutskip=1')
        try:
            if MOB: pg.tap('#t-new')
            else: pg.keyboard.press('Enter')
            pg.wait_for_function(g+".state==='cutscene'",timeout=30000); pg.wait_for_timeout(1500)
            a=pg.evaluate("(()=>{ const v=document.getElementById('cs-video'); return {paused:v.paused,t:v.currentTime}; })()")
            pg.evaluate("document.getElementById('cs-video').pause()"); pg.wait_for_timeout(1200)
            c=pg.evaluate("(()=>{ const v=document.getElementById('cs-video'); return {paused:v.paused,t:v.currentTime,ended:v.ended}; })()")
            chk('cutscene_video_resumes_after_os_pause',(not c['paused']) or c['ended'] or pg.evaluate(g+".state")!='cutscene',{'before':a,'after':c,'state':pg.evaluate(g+".state")})
        except Exception as e: chk('cutscene_video_resumes_after_os_pause',False,str(e)[:200])
        ctx.close()
    b.close()
print('PAGE ERRORS',len(errs),errs[:3])
print('RESULT',MODE,'FAIL' if fails else 'PASS',fails)
sys.exit(1 if fails else 0)
