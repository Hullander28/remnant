# GD-5 character select + Vesper test. usage: python3 test_chars_gd5.py [desktop|844|pad]
import sys, json
from playwright.sync_api import sync_playwright
MODE=sys.argv[1] if len(sys.argv)>1 else 'desktop'
PORT=sys.argv[2] if len(sys.argv)>2 else '8877'
W,Hh=(844,390) if MODE=='844' else (1280,800)
OUT='/workspace/games/remnant/gameG/shots/chars/'
TAG={'desktop':'desk','844':'844','pad':'pad'}[MODE]
fails=[]; errs=[]
def chk(n,ok,info=None):
    print(('OK  ' if ok else 'FAIL')+' '+n+' '+json.dumps(info,default=str)[:400],flush=True)
    if not ok: fails.append(n)
G='window.__game'
PAD_INIT="""(()=>{ window.__pad={buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0],connected:true,index:0,id:'Steam Deck Controller',mapping:'standard'}; navigator.getGamepads=()=>[window.__pad]; })()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':W,'height':Hh},has_touch=(MODE=='844'))
    pg=ctx.new_page()
    if MODE=='pad': pg.add_init_script(PAD_INIT)
    pg.on('console',lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append('pageerror: '+str(e)))
    def load(q=''):
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&charsel=1&nocut&seed=11'+q,timeout=120000)
        pg.wait_for_function('window.__ready===true',timeout=120000); pg.wait_for_timeout(500)
    def pad(i,ms=120):
        pg.evaluate(f'window.__pad.buttons[{i}]={{pressed:true,value:1}}'); pg.wait_for_timeout(max(ms,1200))
        pg.evaluate(f'window.__pad.buttons[{i}]={{pressed:false,value:0}}'); pg.wait_for_timeout(2500)
    def press(k):
        if MODE=='pad':
            pad({'Enter':0,'ArrowRight':15,'ArrowLeft':14,'Escape':1,'KeyE':5,'KeyQ':4}[k])
        else: pg.keyboard.press(k); pg.wait_for_timeout(700)
    def tap(sel):
        if MODE=='844': pg.tap(sel)
        else: pg.click(sel)
        pg.wait_for_timeout(800)
    st=lambda: pg.evaluate(G+'.state')
    hs=lambda: pg.evaluate(G+'.heroSel')
    sel=lambda: pg.evaluate(G+'.sel')
    # 1. title -> select
    load(); pg.evaluate('localStorage.clear()'); load()
    press('Enter'); pg.wait_for_timeout(400)
    chk('title Enter opens select', st()=='charsel', st())
    chk('touch controls hidden on select', pg.evaluate("(()=>{const t=document.getElementById('tc');return !t||getComputedStyle(t).visibility==='hidden'||getComputedStyle(t).display==='none'})()"))
    pg.screenshot(path=OUT+f'sel_{TAG}_1.png')
    # targets >= 44
    small=pg.evaluate("""[...document.querySelectorAll('#charsel button, #charsel input')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [e.className,Math.round(r.width),Math.round(r.height)]}).filter(a=>a[2]<43.5)""")
    chk('touch targets >= 44px tall', MODE!='844' or not small, small)
    # 2. back returns to title
    if MODE=='844': tap('.cs-back')
    else: press('Escape')
    chk('back -> title', st()=='title', st())
    press('Enter'); pg.wait_for_timeout(300)
    # 3. pick Vesper
    if MODE=='844': tap('.cs-card[data-hero="f"]')
    else: press('ArrowRight')
    chk('picked Vesper', sel() and sel()['hero']=='f', sel())
    press('KeyE')
    chk('palette changed', sel()['pal']==1, sel())
    # name
    tap('.cs-chip:nth-child(2)')
    chk('chip Vigil', sel()['name']=='Vigil', sel())
    if MODE!='pad':
        pg.fill('input.cs-name','Sol<ace>!!x'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        nm=sel()['name']; chk('name sanitized', '<' not in nm and '!' not in nm, nm)
        pg.fill('input.cs-name','Vigil'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT+f'sel_{TAG}_2.png')
    if MODE=='844': tap('.cs-go')
    else: press('Enter')
    pg.wait_for_timeout(2500)
    chk('start -> play', st()=='play', st())
    h=hs(); chk('Vesper active', h['id']=='f' and h['female'] and h['visF'] and not h['visM'], h)
    chk('name kept', h['name']=='Vigil', h)
    chk('palette ashen', h['pal']==1, h)
    chk('weapon glow on Vesper saw', h['glowParent'], h)
    print('palCols', json.dumps(h['palCols'])[:1500])
    pg.screenshot(path=OUT+f'vesper_{TAG}_safe.png')
    sv=pg.evaluate("(JSON.parse(localStorage.getItem('remnant.save.v1')||'null')||{}).hero")
    chk('save has hero', sv and sv['id']=='f' and sv['name']=='Vigil' and sv['pal']==1, sv)
    # 4. floors 1, 8, 15
    for fl in (1,8,15):
        pg.evaluate(f"{G}.buildLevel({fl})"); pg.wait_for_timeout(2500)
        h=hs(); calls=pg.evaluate(G+'.drawCalls')
        chk(f'floor {fl} Vesper still active', h['id']=='f' and h['visF'] and not h['visM'], h)
        print(f'floor {fl} draw calls {calls}', flush=True)
        # swing
        for k in range(3):
            pg.keyboard.press('KeyJ'); pg.wait_for_timeout(120 if k<2 else 500)
        pg.wait_for_timeout(600)
        pg.screenshot(path=OUT+f'vesper_{TAG}_f{fl}.png')
    # 5. reload + continue keeps Vesper
    load(); pg.wait_for_timeout(300)
    th=pg.evaluate("(document.getElementById('t-hero')||{}).textContent")
    chk('title shows saved hero', th and 'VIGIL' in th, th)
    press('Enter'); pg.wait_for_timeout(2500)
    h=hs(); chk('continue keeps Vesper', st()=='play' and h['id']=='f' and h['name']=='Vigil' and h['pal']==1, [st(),h])
    # 6. old save (no hero field) -> male
    pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('remnant.save.v1'));delete s.hero;localStorage.setItem('remnant.save.v1',JSON.stringify(s));})()")
    load(); press('Enter'); pg.wait_for_timeout(2500)
    h=hs(); chk('old save -> male Flintlock', h['id']=='m' and not h['visF'] and h['visM'] and h['name']=='Flintlock', h)
    # 7. new run -> select, choose male with custom name
    load(); 
    if MODE=='pad': pad(2)
    pg.keyboard.press('KeyN'); pg.wait_for_timeout(900)
    pg.keyboard.press('KeyN'); pg.wait_for_timeout(900)
    chk('new run opens select', st()=='charsel', st())
    if MODE=='844': tap('.cs-card[data-hero="m"]')
    else: press('ArrowLeft')
    if MODE!='pad':
        pg.fill('input.cs-name','Kindle'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT+f'sel_{TAG}_3.png')
    press('Enter'); pg.wait_for_timeout(2500)
    h=hs(); chk('male chosen', h['id']=='m' and h['visM'] and not h['visF'], h)
    if MODE!='pad': chk('male name Kindle', h['name']=='Kindle', h)
    pg.evaluate(G+'.buildLevel(1)'); pg.wait_for_timeout(2000)
    pg.screenshot(path=OUT+f'male_{TAG}_f1.png')
    # 8. pause label
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    print('pause label', pg.evaluate("(document.getElementById('p-hero')||{}).textContent"))
    # 9. TEST without charsel flag skips select (existing tests)
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&nocut&skipsafe=1',timeout=120000); pg.wait_for_function('window.__ready===true',timeout=120000)
    pg.evaluate(G+'.start()'); pg.wait_for_timeout(1500)
    chk('TEST start skips select', st()=='play', st())
    b.close()
print('ERRORS', len(errs), errs[:10])
print('FAILS', len(fails), fails)
