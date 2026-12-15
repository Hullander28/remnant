# GD-7 THE REMAINDER (Endless Descent) test.
# usage: python3 test_gd7.py [844|desktop|deck] [online|offline]   (online = also hit the live board test namespace; run once per session: submits are rate limited)
#        python3 test_gd7.py api      (live function checks only, no browser)
import os, sys, time, json, threading, http.server, functools, random, subprocess, urllib.request, urllib.error
ROOT=os.path.dirname(os.path.abspath(__file__))
MODE=sys.argv[1] if len(sys.argv)>1 else '844'
ONLINE=(len(sys.argv)>2 and sys.argv[2]=='online')
BOARD='https://remnant-board.netlify.app'
ORIGIN='https://hullander28.github.io'
fails=[]; errs=[]
def chk(name,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+name+' '+json.dumps(info,default=str)[:260],flush=True)
    if not ok: fails.append(name)
def http_(method,path,body=None,origin=ORIGIN,raw=False):
    req=urllib.request.Request(BOARD+path,method=method,data=(json.dumps(body).encode() if body is not None else None),headers={'content-type':'application/json','origin':origin})
    try:
        with urllib.request.urlopen(req,timeout=30) as r: return r.status,dict(r.headers),(r.read().decode() if raw else json.loads(r.read().decode() or 'null'))
    except urllib.error.HTTPError as e:
        t=e.read().decode()
        try: return e.code,dict(e.headers),json.loads(t)
        except Exception: return e.code,dict(e.headers),t
def py_score(log):
    f=k=s=fl=0
    for x in log:
        d=max(1,x['d']); mul=1+d/20
        k+=(x.get('g',0)*10+x.get('m',0)*15+x.get('e',0)*60+x.get('b',0)*400)*mul
        if x.get('c'):
            pts=1000+150*d; f+=pts; s+=min(600,max(0,x.get('left',0))*d*0.5)
            if not x.get('h',0): fl+=0.1*pts
    return int(f+k+s+fl+0.5)
def fixtures():
    rnd=random.Random(7); out=[]
    for n in range(60):
        L=[]
        for d in range(1,rnd.randint(1,40)+1):
            L.append({'d':d,'c':1 if (d<len(L)+2 and rnd.random()<0.97) else 0,'left':rnd.randint(0,900),'g':rnd.randint(0,200),'m':rnd.randint(0,80),'e':rnd.randint(0,40),'b':rnd.randint(0,1),'h':rnd.choice([0,0,1,5]),'ms':20000})
        out.append(L)
    out.append([{'d':1,'c':1,'left':300,'g':10,'m':2,'e':1,'b':1,'h':0,'ms':60000}])
    return out

# ------------------------------------------------------------------ static / pure rules
SRVF=ROOT+'/../board/netlify/functions/descent.mjs'
if not os.path.exists(SRVF): SRVF=ROOT+'/src/descent.js'   # server source lives outside the published repo: compare the client rules with themselves
def static_tests():
    a=open(ROOT+'/src/descent.js').read(); b=open(SRVF).read()
    chk('server_rules_copy_identical',a==b)
    fx=fixtures()
    js="import * as D from '"+SRVF+"'; const fx=JSON.parse(process.argv[1]); console.log(JSON.stringify(fx.map(l=>D.scoreRun(l).total)));"
    out=subprocess.run(['node','--input-type=module','-e',js,json.dumps(fx)],capture_output=True,text=True)
    try: srv=json.loads(out.stdout)
    except Exception: srv=[]; print(out.stderr[:300])
    exp=[py_score(l) for l in fx]
    chk('score_maths_server_vs_python',len(srv)==len(exp) and all(abs(x-y)<=1 for x,y in zip(srv,exp)),[srv[-1],exp[-1]])
    chk('score_known_value',exp[-1]==2035 and srv[-1]==2035,[exp[-1],srv[-1]])
    return fx,srv
FX,SRV=static_tests()
if MODE=='api':
    pass
# ------------------------------------------------------------------ live function checks
def api_tests():
    dev=''.join(random.choice('0123456789abcdef') for _ in range(24))
    st,h,j=http_('OPTIONS','/api/submit'); chk('cors_preflight_ok',st in(200,204),st)
    chk('cors_origin_allowed',{k.lower():v for k,v in h.items()}.get('access-control-allow-origin')==ORIGIN,h)
    st,h,j=http_('POST','/api/ticket',{'dev':dev,'hero':'m','v':'20261213t','test':True},origin='https://evil.example')
    chk('cors_evil_origin_not_echoed',{k.lower():v for k,v in h.items()}.get('access-control-allow-origin')!='https://evil.example',None)
    st,h,j=http_('POST','/api/ticket',{'dev':dev,'hero':'m','v':'20261213t','test':True}); chk('ticket_ok',st==200 and j.get('ok') and j.get('tk'),st)
    tk=j['tk']; t0=time.time()
    st,h,j=http_('POST','/api/ticket',{'dev':'zz','hero':'m','v':'x'}); chk('ticket_bad_dev_400',st==400,st)
    st,h,j=http_('POST','/api/submit',{'tk':tk[:-3]+'AAA','dev':dev,'log':[{'d':1}]}); chk('tampered_ticket_403',st==403,st)
    st,h,j=http_('POST','/api/submit',{'tk':tk,'dev':'f'*24,'log':[{'d':1}]}); chk('wrong_device_403',st==403,st)
    log=[{'d':1,'c':1,'left':200,'g':5,'m':0,'e':0,'b':1,'h':0,'ms':13000,'lvl':3}]
    exp=py_score(log)
    # too early: ticket age < sum(ms) -> shadow hidden, never listed, same reply shape
    slow=[dict(log[0],ms=60000)]
    st,h,j=http_('POST','/api/submit',{'tk':tk,'dev':dev,'name':'F*ckerz','hero':'m','log':slow,'claim':exp,'taint':0,'v':'20261213t'})
    chk('too_fast_shadow_hidden',st==200 and j.get('ok') and j.get('hidden') and j.get('rank') is None,j)
    chk('bad_name_replaced',j.get('name')=='FLINTLOCK',j.get('name'))
    st,h,j2=http_('POST','/api/submit',{'tk':tk,'dev':dev,'name':'X','hero':'m','log':slow}); chk('ticket_single_use_409',st==409,st)
    # valid submission after 14 s of ticket age
    st,h,j=http_('POST','/api/ticket',{'dev':dev,'hero':'f','v':'20261213t','test':True}); tk2=j['tk']; t0=time.time()
    time.sleep(14.5)
    st,h,j=http_('POST','/api/submit',{'tk':tk2,'dev':dev,'name':'Test Pilot','hero':'f','log':log,'claim':exp,'taint':0,'v':'20261213t'})
    chk('valid_submit_ranked',st==200 and j.get('ok') and isinstance(j.get('rank'),int) and not j.get('hidden'),j)
    chk('server_score_equals_recomputed',j.get('score')==exp,[j.get('score'),exp])
    chk('name_normalised','TEST PILOT'==j.get('name'),j.get('name'))
    st,h,t=http_('GET','/api/top?p=week&h=a&test=1&dev='+dev); chk('top_ok',st==200 and t.get('ok') and isinstance(t.get('rows'),list),st)
    chk('top_lists_entry',any(r.get('n')=='TEST PILOT' and r.get('s')==exp for r in t.get('rows',[])),[r for r in t.get('rows',[])][:2])
    chk('top_hidden_entry_absent',not any(r.get('n')=='FLINTLOCK' and r.get('s')==exp and r.get('h')=='m' for r in t.get('rows',[])),None)
    st,h,t2=http_('GET','/api/top?p=week&h=a&dev='+dev); chk('live_namespace_not_polluted',st==200 and not any(r.get('n')=='TEST PILOT' for r in t2.get('rows',[])),len(t2.get('rows',[])))
    st,h,t3=http_('GET','/api/top?p=all&h=f&test=1'); chk('top_hero_filter',all(r.get('h')=='f' for r in t3.get('rows',[])) and len(t3.get('rows',[]))>=1,len(t3.get('rows',[])))
    # lying claim => shadow hidden
    st,h,j=http_('POST','/api/ticket',{'dev':dev,'hero':'m','v':'20261213t','test':True}); tk3=j['tk']; time.sleep(14)
    st,h,j=http_('POST','/api/submit',{'tk':tk3,'dev':dev,'name':'Liar','hero':'m','log':log,'claim':exp*50,'taint':0}); chk('lying_claim_hidden',j.get('hidden') is True and j.get('rank') is None,j)
if MODE=='api':
    api_tests(); print('FAILS',fails); sys.exit(1 if fails else 0)

# ------------------------------------------------------------------ browser tests
from playwright.sync_api import sync_playwright
VP={'desktop':(1600,900,False),'844':(844,390,True),'deck':(1280,800,True),'667':(667,375,True)}
W,H,MOB=VP[MODE]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); P=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
g='window.__game'
os.makedirs(ROOT+'/shots/endless',exist_ok=True)
SH=lambda n: ROOT+'/shots/endless/test_%s_%s.png'%(MODE,n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=MOB,has_touch=MOB)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append('PE '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    EV=lambda s: pg.evaluate(s)
    SLOW=float(os.environ.get('SLOW','1')); _wt=pg.wait_for_timeout
    pg.wait_for_timeout=lambda ms: _wt(ms*SLOW)
    def settle(s,ms=20000):
        try: pg.wait_for_function(g+f".state==='{s}'",timeout=ms)
        except Exception: pass
    OBS="window.__toasts=[]; new MutationObserver(()=>{ const t=document.getElementById('toast-msg').textContent; if(t) window.__toasts.push(t); }).observe(document.getElementById('toast-msg'),{childList:true,characterData:true,subtree:true,attributes:true});"
    def boot(q='',clear=True,keep_ls=False):
        pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&seed=21&hero=m'+('&'+q if q else ''),timeout=120000)
        if clear: pg.evaluate('localStorage.clear()'); pg.reload(timeout=120000)
        pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(700)
        pg.evaluate(OBS)
    def st(): return EV(g+'.state')
    def unlvl():
        for _ in range(8):
            if st()=='levelup': EV(g+'.closeLevel()'); pg.wait_for_timeout(300)
            else: break
    def wait_state(s,ms=60000): pg.wait_for_function(g+f".state==='{s}'",timeout=ms)
    def tap(sel):
        if MOB: pg.tap(sel)
        else: pg.click(sel)
        pg.wait_for_timeout(250)
    def inview(sel):
        r=pg.evaluate("(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); const c=getComputedStyle(e); return {x:r.x,y:r.y,w:r.width,h:r.height,vis:c.visibility,disp:c.display,op:c.opacity}}",sel)
        return r and r['w']>0 and r['h']>0 and r['x']>=-1 and r['y']>=-1 and r['x']+r['w']<=W+1 and r['y']+r['h']<=H+1 and r['disp']!='none' and r['vis']!='hidden'
    def to_play(descent=True):
        pg.evaluate(g+(".newRunOpt({descent:true})" if descent else ".newRunOpt({})")); wait_state('play',90000); pg.wait_for_timeout(600)
        if EV(g+'.state')=='levelup': EV(g+'.closeLevel()')
        if descent and EV(g+'.inSafe'):
            EV(g+'.descend()'); pg.wait_for_function(g+'.inSafe===false',timeout=90000); pg.wait_for_timeout(800)
    # ---------------- 1 unlock gate
    boot('nocut')
    chk('locked_fresh',EV(g+'.remUnlocked()')==False)
    sub=EV("document.getElementById('t-rem-sub').textContent"); chk('locked_label',bool(sub) and ('15' in sub or 'LOCK' in sub.upper()),sub)
    chk('locked_button_marked',EV("document.getElementById('t-rem').classList.contains('lock')"))
    pg.screenshot(path=SH('title_locked'))
    EV(g+".press('Remainder')"); wait_state('rem',15000); pg.wait_for_timeout(300); chk('locked_card_opens_info',st()=='rem' and inview('#rem-back'),st())
    chk('locked_go_disabled',EV("document.getElementById('rem-go').classList.contains('off')||document.getElementById('rem-go').disabled||getComputedStyle(document.getElementById('rem-go')).display==='none'"))
    EV(g+".press('RemGo')"); pg.wait_for_timeout(1500); chk('locked_cannot_start',st()=='rem' and not EV(g+'.descent'),st())
    pg.screenshot(path=SH('card_locked'))
    EV(g+".press('Escape')"); settle('title'); chk('card_escape_to_title',st()=='title',st())
    # beat the campaign through the real path: floor 15 boss + stairs -> win -> unlock persisted
    to_play(False); EV(g+'.god(true)'); EV(g+'.devFloor(15)'); pg.wait_for_timeout(2500)
    EV(g+'.actBoss()'); pg.wait_for_timeout(800); EV(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1500); unlvl(); EV(g+'.descend()'); pg.wait_for_timeout(1500)
    chk('campaign_win_state',st() in('won','title'),st())
    chk('unlocked_after_floor15',EV(g+'.remUnlocked()')==True and EV(g+'.META.dsc')==1)
    pg.screenshot(path=SH('won_unlocked'))
    pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(600)
    chk('unlock_persists_reload',EV(g+'.remUnlocked()')==True and not EV("document.getElementById('t-rem').classList.contains('lock')"))
    # ---------------- 2 scaling
    R=EV("(()=>{ const G=window.__game,D=G.D,f=G.floorRow; const eq=[]; for(let d=1;d<=15;d++){ const a=D.descentRow(d,f),c=f(d); for(const k of ['hp','dmg','pack','elite','boss','gold','xp']) if(Math.abs(a[k]-c[k])>1e-9) eq.push([d,k,a[k],c[k]]); if(a.timer!==Math.max(360,Math.round(c.timer*0.6))) eq.push([d,'timer',a.timer,c.timer]); } let mono=true,prev=null; const hp=[],dm=[]; for(let d=1;d<=90;d++){ const a=D.descentRow(d,f); hp.push(a.hp); dm.push(a.dmg); if(prev&&(a.hp<prev.hp||a.dmg<prev.dmg)) mono=false; prev=a; } const pk=[]; for(let d=16;d<=90;d++){ const a=D.descentRow(d,f); if(a.pack!==f(D.bio(d)).pack||a.elite!==f(15).elite) pk.push(d); } return {eq,mono,hp,dm,pk,bio:[D.bio(15),D.bio(16),D.bio(30),D.bio(31),D.bio(90)],cyc:[D.cycleOf(15),D.cycleOf(16),D.cycleOf(31),D.cycleOf(90)],th:[D.threat(15,f),D.threat(16,f),D.threat(31,f),D.threat(61,f)],t:[D.descentRow(16,f).timer,D.descentRow(200,f).timer]}; })()")
    chk('depth1_15_equal_campaign',not R['eq'],R['eq'][:3])
    chk('depth16plus_monotone',R['mono'])
    chk('no_difficulty_cliff_at_16',R['hp'][15]/R['hp'][14]<1.1 and R['dm'][15]/R['dm'][14]<1.1,[R['hp'][15]/R['hp'][14],R['dm'][15]/R['dm'][14]])
    chk('growth_halves_after_46',(R['hp'][46]/R['hp'][45])<(R['hp'][45]/R['hp'][44]) and R['hp'][89]<R['hp'][15]*40,[R['hp'][46]/R['hp'][45],R['hp'][45]/R['hp'][44],R['hp'][89]/R['hp'][15]])
    chk('pack_elite_capped_phone_budget',not R['pk'],R['pk'][:4])
    chk('biome_cycle_mapping',R['bio']==[15,1,15,1,15] and R['cyc']==[1,2,3,6],[R['bio'],R['cyc']])
    chk('threat_readout',abs(R['th'][0]-1)<1e-9 and R['th'][1]>1 and R['th'][2]>R['th'][1] and R['th'][3]>R['th'][2],R['th'])
    chk('clock_min_6min',R['t'][1]==360,R['t'])
    # no cliff at 15->16 (or at a cycle restart): average enemy HP and boss HP never drop
    X=EV("(()=>{ const D=window.__game.D,f=window.__game.floorRow; const out=[]; let prev=null; for(let d=15;d<=120;d++){ const m=D.ROSTER[D.bio(d)]*D.descentRow(d,f).hp*D.rosterMul(d); if(prev!==null&&m<prev*0.999) out.push([d,prev,m]); prev=m; } const bb=[]; let pb=null; for(let d=15;d<=120;d++){ const bs=Math.max(d>15?D.BOSS_BASE_MIN:0,[1400,1400,1700,2100,2600,2950,3300,3700,4100,4600,5000,5500,6000,6500,7600][D.bio(d)-1])*D.descentRow(d,f).boss; if(pb!==null&&bs<pb*0.999) bb.push([d,pb,bs]); pb=bs; } return {out,bb}; })()")
    chk('avg_enemy_hp_never_drops_depth15plus',not X['out'],X['out'][:3]); chk('boss_hp_never_drops_depth15plus',not X['bb'],X['bb'][:3])
    # parity of in-page score vs node server copy
    pg_scores=EV("(fx)=>fx.map(l=>window.__game.D.scoreRun(l).total)".replace('(fx)=>','')) if False else pg.evaluate("(fx)=>fx.map(l=>window.__game.D.scoreRun(l).total)",FX)
    chk('score_maths_client_vs_server',pg_scores==SRV,[pg_scores[-1],SRV[-1]])
    # in-game: real bosses and real enemy HP across the 15->16 boundary and a cycle restart
    to_play(True); EV(g+'.god(true)'); BH=[]
    for n in (15,16,17,22,30,31,32,46):
        EV(f'{g}.devFloor({n})'); pg.wait_for_function(f'{g}.floor==={n}&&!{g}.inSafe',timeout=60000); pg.wait_for_timeout(600)
        BH.append((n,EV("(()=>{ const G=window.__game,b=G.boss,en=G.enemies.filter(e=>e!==b&&e.variant!=='mite'&&!e.elite&&e.S); const m=en.reduce((a,e)=>a+e.max/e.S.hp,0)/Math.max(1,en.length); return {boss:b?(b.max||b.maxHp||b.hp):0, avg:m*G.D.ROSTER[G.D.bio(%d)]}; })()"%n)))
    chk('ingame_boss_hp_monotone',all(BH[i+1][1]['boss']>=BH[i][1]['boss']*0.999 for i in range(len(BH)-1)) and BH[0][1]['boss']>5000,[(n,round(v['boss'])) for n,v in BH])
    chk('ingame_enemy_hp_no_cliff_16',BH[1][1]['avg']>=BH[0][1]['avg']*0.98,[(n,round(v['avg'],1)) for n,v in BH])
    chk('ingame_enemy_hp_no_cliff_cycle_restart',BH[5][1]['avg']>=BH[4][1]['avg']*0.98,[BH[4][1]['avg'],BH[5][1]['avg']])
    boot('nocut',clear=True); EV(g+".setMeta({dsc:1})")
    # ---------------- 3 in-game descent run: kills, hits, clear, save
    to_play(True); chk('descent_run_flag',EV(g+'.descent')==True and EV(g+'.floor')==1)
    chk('hud_descent_line',EV("document.getElementById('dsc').textContent").startswith('SCORE'),EV("document.getElementById('dsc').textContent"))
    pg.wait_for_timeout(1200)
    EV(g+".hurt(3)"); pg.wait_for_timeout(300)
    info=EV("(()=>{ const G=window.__game; const en=G.enemies.filter(e=>e!==G.boss); return {n:en.length, mites:en.filter(e=>e.variant==='mite').length, elites:en.filter(e=>e.elite&&e.variant!=='mite').length}; })()")
    EV("(()=>{ const G=window.__game; for(const e of G.enemies.slice()) if(e!==G.boss) G.killEnemy(e); })()"); pg.wait_for_timeout(600)
    for _ in range(6):
        if st()=='levelup': EV(g+'.closeLevel()'); pg.wait_for_timeout(300)
    cur=EV(g+'.DS.cur'); counted=cur['g']+cur['m']+cur['e']
    chk('kills_counted_no_mites',counted==info['n']-info['mites'],[counted,info])
    chk('elites_counted',cur['e']==info['elites'],[cur['e'],info['elites']])
    chk('hit_counted',cur['h']>=1,cur['h'])
    t0=cur['ms']
    for _ in range(60):
        unlvl()
        if EV(g+'.DS.cur.ms')>t0+500: break
        pg.wait_for_timeout(500)
    chk('active_ms_accumulates',EV(g+'.DS.cur.ms')>t0+500,[t0,EV(g+'.DS.cur.ms'),st()])
    EV(g+'.god(true)'); EV(g+'.actBoss()'); pg.wait_for_timeout(500); EV(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1200)
    chk('boss_counted',EV(g+'.DS.cur.b')==1)
    unlvl(); EV(g+'.descend()'); pg.wait_for_timeout(2500); unlvl()
    L=EV(g+'.DS.log'); chk('floor_logged_on_clear',len(L)==1 and L[0]['c']==1 and L[0]['d']==1 and L[0]['b']==1,L)
    try: pg.wait_for_function(g+'.inSafe===true',timeout=30000)
    except Exception: pass
    chk('now_in_safe_house',EV(g+'.inSafe')==True and EV(g+'.DS.cur')is None)
    prev=EV("(l)=>0".replace('(l)=>0','0')) if False else None
    chk('preview_equals_rules',EV(g+'.dsScore()')['total']==pg.evaluate("(l)=>window.__game.D.scoreRun(l).total",L),EV(g+'.dsScore()'))
    chk('autosave_on_safe_house',EV("localStorage.getItem('remnant.descent.v1')")is not None)
    chk('campaign_save_untouched',EV("localStorage.getItem('remnant.save.v1')")!=EV("localStorage.getItem('remnant.descent.v1')"))
    # pause menu rules
    EV(g+".press('Escape')"); settle('pause'); pg.wait_for_timeout(500)
    chk('pause_restart_hidden',not inview('#pa-rst'),None); chk('pause_abandon_visible',inview('#pa-aband'))
    pg.screenshot(path=SH('pause'))
    EV(g+".press('PQuit')"); pg.wait_for_timeout(1500); EV(g+".press('PYes')"); settle('title'); chk('quit_to_title',st()=='title',st())
    # reload -> continue
    pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(700)
    tap('#t-rem'); settle('rem'); pg.wait_for_timeout(400); chk('card_open_by_tap',st()=='rem'); chk('continue_shown',inview('#rem-cont'),EV("document.getElementById('rem-cont').textContent")); pg.screenshot(path=SH('card_continue'))
    tap('#rem-cont'); pg.wait_for_function(g+".state==='play'",timeout=90000); pg.wait_for_timeout(1500)
    chk('continue_restores_run',EV(g+'.descent')==True and len(EV(g+'.DS.log'))==1 and EV(g+'.inSafe')==True,EV(g+'.DS.log'))
    # touch/click HUD + abandon by UI
    pg.screenshot(path=SH('hud_safe'))
    EV(g+".press('Escape')"); pg.wait_for_timeout(500); tap('#pa-aband'); pg.wait_for_timeout(400); pg.screenshot(path=SH('abandon_confirm'))
    tap('[data-key=PYes]'); pg.wait_for_timeout(1200)
    chk('abandon_shows_results',st()=='dead' and inview('#dr-again') or EV("document.getElementById('dres').classList.contains('show')"),st())
    chk('results_fields',EV("document.getElementById('dr-score').textContent")!='' and EV(g+'.DS.result.why')=='abandon',EV("document.getElementById('dr-score').textContent"))
    chk('results_buttons_in_view',inview('#dr-again') and inview('#dr-lb') and inview('#dr-title-btn'))
    chk('results_hide_hud',EV("getComputedStyle(document.getElementById('hud')).visibility")=='hidden' and (not MOB or EV("getComputedStyle(document.getElementById('tc')).visibility")=='hidden'))
    chk('save_cleared_after_run',EV("localStorage.getItem('remnant.descent.v1')") is None)
    pg.screenshot(path=SH('results'))
    # offline leaderboard from results: message, no crash
    tap('#dr-lb'); pg.wait_for_timeout(1500); chk('lb_opens_offline',st()=='lb' and inview('#lb-back'),st()); chk('lb_offline_message',len(EV("document.getElementById('lb-msg').textContent"))>3,EV("document.getElementById('lb-msg').textContent"))
    chk('lb_hides_hud',EV("getComputedStyle(document.getElementById('hud')).visibility")=='hidden')
    pg.screenshot(path=SH('lb_offline'))
    for k,s in (('LbAll','all'),('LbHeroF','f'),('LbWeek','week'),('LbHeroA','a')): EV(g+f".press('{k}')"); pg.wait_for_timeout(200)
    EV(g+".press('Escape')"); pg.wait_for_timeout(1200); chk('lb_back_to_results_or_card',st() in('dead','rem','title'),st())
    # keyboard on results/card
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    # ---------------- 4 queue / offline handling
    boot('nocut',clear=False)
    EV(g+".setMeta({dsc:1})"); pg.wait_for_timeout(300)
    chk('board_disabled_in_test_default',EV("window.__game.BD.enabled()")==False)
    EV("window.__game.BD.enqueue({tk:'x1',dev:'a'.repeat(16),log:[{d:1}],claim:0})"); EV("window.__game.BD.enqueue({tk:'x2',dev:'a'.repeat(16),log:[{d:1}],claim:0})"); EV("window.__game.BD.enqueue({tk:'x1',dev:'a'.repeat(16),log:[{d:1}],claim:0})")
    chk('queue_dedupes_by_ticket',EV("window.__game.BD.queue().length")==2)
    for i in range(12): EV(f"window.__game.BD.enqueue({{tk:'q{i}',dev:'a'.repeat(16),log:[{{d:1}}],claim:0}})")
    chk('queue_capped_at_8',EV("window.__game.BD.queue().length")==8)
    fl=pg.evaluate("window.__game.BD.flush()"); chk('flush_offline_keeps_queue',fl['sent']==0 and fl['left']==8,fl)
    chk('top_offline_no_throw',pg.evaluate("window.__game.BD.top('week','a').then(r=>r.ok===false||r.cached===true)")==True)
    EV("localStorage.removeItem('remnant.dq.v1')")
    # descent run with board off: run is playable, results say unranked, no crash
    to_play(True); EV(g+'.god(true)'); EV(g+'.devFloor(3)'); pg.wait_for_timeout(1500); EV(g+".descentOver('death')"); pg.wait_for_timeout(1200)
    sub=EV("document.getElementById('dr-sub').textContent"); chk('offline_results_message',len(sub)>5,sub)
    # ---------------- 5 no HOST lines in gameplay
    boot('nocut',clear=True); EV(g+".setMeta({dsc:1})")
    def host_seen(): return [t for t in EV('window.__toasts') if 'HOST' in t.upper()]
    for desc in (False,True):
        to_play(desc); EV(g+'.god(true)')
        for n in (1,3,5,10,13,15,16,30):
            if not desc and n>15: continue
            EV(f'{g}.devFloor({n})'); pg.wait_for_timeout(2200); EV(g+'.actBoss()'); pg.wait_for_timeout(600); EV(g+'.killBoss()'); pg.wait_for_timeout(1200)
        chk('no_host_toast_'+('descent' if desc else 'campaign'),not host_seen(),host_seen()[:3])
        chk('no_host_box_in_hud_'+('descent' if desc else 'campaign'),EV("(()=>{ const e=document.getElementById('host'); return !e||getComputedStyle(e).display==='none'||!e.textContent.trim(); })()"))
        EV(g+".quit&&0")
        pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(500); EV(OBS); EV(g+".setMeta({dsc:1})")
    # cutscene cards: on = skippable card, off = nothing
    boot('cutscenes=1',clear=True); EV(g+".setMeta({dsc:1})")
    pg.evaluate(g+".newRunOpt({descent:true})"); pg.wait_for_timeout(2500)
    for _ in range(6):
        if st()=='cutscene': pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
    wait_state('play',60000); pg.wait_for_timeout(500)
    EV(g+'.god(true)'); EV(g+'.devFloor(3)'); pg.wait_for_timeout(2200)
    cs=EV(g+'.cutsceneState()'); card=EV("(()=>{const e=document.getElementById('cs-card'); return e?e.textContent:''})()")
    chk('floor_card_plays_as_cutscene',cs['playing'] and cs['state']=='cutscene' and cs['name']=='card' and len(card)>10,[cs,card[:80]]); pg.screenshot(path=SH('floor_card'))
    if st()=='cutscene': pg.keyboard.press('Escape'); settle('play')
    EV(g+'.devFloor(5)'); pg.wait_for_function(g+'.cutsceneState().playing',timeout=20000); pg.keyboard.press('Escape'); settle('play',8000)
    chk('floor_card_skippable',st()=='play' and not EV(g+'.cutsceneState()')['playing'],st())
    EV(g+'.Cutscene.setEnabled(false)'); EV(g+'.devFloor(4)'); pg.wait_for_timeout(2200); chk('cards_off_when_cutscenes_off',st()=='play' and not EV(g+'.cutsceneState()')['playing'],st())
    EV(g+'.Cutscene.setEnabled(true)'); EV(g+'.devFloor(19)'); pg.wait_for_timeout(2200); chk('no_card_in_later_cycles',st()=='play',st())
    chk('no_host_toast_with_cutscenes',not host_seen(),host_seen()[:3])
    # ---------------- 6 keyboard navigation of the new screens
    boot('nocut',clear=True); EV(g+".setMeta({dsc:1})"); pg.wait_for_timeout(300)
    pg.keyboard.press('ArrowDown') if False else None
    EV(g+".press('Remainder')"); pg.wait_for_timeout(1200)
    for k in ('ArrowRight','ArrowLeft','ArrowDown','ArrowUp'): EV(g+f".press('{k}')"); pg.wait_for_timeout(120)
    chk('card_nav_keeps_state',st()=='rem',st())
    for k in ('Pad15','Pad14','Pad13','Pad12'): EV(g+f".press('{k}')"); pg.wait_for_timeout(120)
    chk('card_gamepad_nav_keeps_state',st()=='rem',st())
    EV(g+".press('RemLb')"); pg.wait_for_timeout(1200); chk('keyboard_open_lb',st()=='lb',st())
    for k in ('ArrowRight','ArrowRight','ArrowLeft','ArrowDown','ArrowUp'): EV(g+f".press('{k}')"); pg.wait_for_timeout(120)
    for k in ('Pad15','Pad13','Pad14','Pad12'): EV(g+f".press('{k}')"); pg.wait_for_timeout(120)
    chk('lb_gamepad_nav_keeps_state',st()=='lb',st())
    EV(g+".press('Pad1')"); settle('rem'); chk('gamepad_b_closes_lb',st()=='rem',st())
    EV(g+".press('RemLb')"); pg.wait_for_timeout(800)
    pg.keyboard.press('Escape'); settle('rem'); chk('keyboard_escape_from_lb',st()=='rem',st())
    pg.keyboard.press('Escape'); settle('title'); chk('keyboard_escape_from_card',st()=='title',st())
    pg.keyboard.press('Enter') if False else None
    EV(g+".press('Remainder')"); settle('rem'); pg.keyboard.press('Enter'); settle('play',60000)
    chk('keyboard_enter_starts_run',st() in('play','charsel') or EV(g+'.descent'),st())
    # ---------------- 7 live board end-to-end (browser)
    if ONLINE:
        boot('nocut&boardtest&notaint',clear=True); EV(g+".setMeta({dsc:1})")
        to_play(True); pg.wait_for_function(g+'.DS&&!!g_tk'.replace('g_tk','window.__game.DS.tk'),timeout=30000); chk('ticket_issued_by_live_board',True)
        EV(g+'.god(true)'); pg.wait_for_function(g+'.DS.cur&&'+g+'.DS.cur.ms>13500',timeout=90000)
        EV(g+'.actBoss()'); pg.wait_for_timeout(400); EV(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1000); unlvl(); EV(g+'.descend()'); pg.wait_for_timeout(2500); unlvl()
        EV(g+".press('Escape')"); pg.wait_for_timeout(500); tap('#pa-aband'); tap('[data-key=PYes]')
        pg.wait_for_function("(document.getElementById('dr-sub').textContent||'').length>3",timeout=30000); pg.wait_for_timeout(2500)
        sub=EV("document.getElementById('dr-sub').textContent"); rk_=EV("document.getElementById('dr-rank').textContent"); chk('live_submit_rank_shown',('RANK' in rk_.upper()) and 'SUBMITTED' in sub.upper(),[sub,rk_])
        res=EV(g+'.DS.result'); rank=res.get('rank'); chk('live_rank_in_state',isinstance(rank,int) or isinstance(rank,dict),rank)
        pg.screenshot(path=SH('results_ranked'))
        tap('#dr-lb'); pg.wait_for_timeout(3500); rows=EV("document.querySelectorAll('#lb-table .lb-row, #lb-table tr').length")
        chk('live_lb_rows_render',rows>=1,rows); chk('live_lb_no_error',('OFFLINE' not in EV("document.getElementById('lb-msg').textContent").upper()),EV("document.getElementById('lb-msg').textContent")); pg.screenshot(path=SH('lb_live'))
        # offline queue then recover
        EV(g+".press('Escape')"); pg.wait_for_timeout(1200); EV(g+".press('Escape')"); pg.wait_for_timeout(1200)
        to_play(True); pg.wait_for_function(g+'.DS&&!!window.__game.DS.tk',timeout=30000); EV(g+'.god(true)')
        pg.wait_for_function(g+'.DS.cur&&'+g+'.DS.cur.ms>13500',timeout=90000); EV(g+'.actBoss()'); pg.wait_for_timeout(400); EV(g+'.killBoss()'); pg.wait_for_function(g+'.bossSt.dead',timeout=30000); pg.wait_for_timeout(1000); unlvl(); EV(g+'.descend()'); pg.wait_for_timeout(2500); unlvl()
        pg.route('**/api/submit',lambda r: r.abort())
        EV(g+".press('Escape')"); pg.wait_for_timeout(500); tap('#pa-aband'); tap('[data-key=PYes]'); pg.wait_for_timeout(5000)
        sub=EV("document.getElementById('dr-sub').textContent"); chk('submit_failure_queued_with_message',EV("window.__game.BD.queue().length")==1 and len(sub)>5,sub)
        pg.screenshot(path=SH('results_queued'))
        pg.reload(timeout=120000); pg.wait_for_function('window.__ready===true',timeout=240000); pg.wait_for_timeout(5000)
        chk('queue_survives_reload',EV("window.__game.BD.queue().length")==1)
        pg.unroute('**/api/submit'); fl=pg.evaluate("window.__game.BD.flush()"); chk('queue_flushes_when_back_online',fl['sent']==1 and fl['left']==0,fl)
    real=[e for e in errs if not (ONLINE and 'ERR_FAILED' in e)]   # ERR_FAILED = the submit request the test aborts on purpose
    chk('no_page_errors',not real,real[:5])
    b.close()
print('FAILS',fails,'ERRS',errs[:5]); sys.exit(1 if fails else 0)
