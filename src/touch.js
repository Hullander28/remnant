// Touch controls: customizable layout (drag/pinch/size), opacity, left-handed, floating/fixed joystick, haptics.
const KEY='remnant.controls.v1';
const IDS=['stick','attack','dodge','bomb','potion','pause','stats','inv'];
const NAMES={stick:'JOYSTICK',attack:'ATTACK',dodge:'ROLL',bomb:'BOMB',potion:'POTION',pause:'PAUSE',stats:'STAT POINTS',inv:'INVENTORY'};
const BASE={stick:112,attack:92,dodge:62,bomb:62,potion:56,pause:44,stats:44,inv:44};  /* >=44px touch targets */
const SMALL=new Set(['pause','stats','inv']);
// default centres as fractions of the screen (right-handed)
const DEF={stick:{x:.13,y:.72},attack:{x:.915,y:.815},dodge:{x:.807,y:.874},bomb:{x:.823,y:.674},potion:{x:.919,y:.59},inv:{x:.44,y:.065},pause:{x:.5,y:.065},stats:{x:.56,y:.065}};
const DEF_PORT={stick:{x:.18,y:.82},attack:{x:.86,y:.86},dodge:{x:.64,y:.90},bomb:{x:.90,y:.73},potion:{x:.90,y:.62},inv:{x:.34,y:.048},pause:{x:.50,y:.048},stats:{x:.66,y:.048}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function load(){ const d={layout:{},opacity:1,lefty:false,joy:'floating',haptics:true}; try{ const j=JSON.parse(localStorage.getItem(KEY)||'null'); if(j&&typeof j==='object'){ if(j.layout&&typeof j.layout==='object') for(const id of IDS){ const l=j.layout[id]; if(l&&isFinite(l.x)&&isFinite(l.y)) d.layout[id]={x:clamp(+l.x,0,1),y:clamp(+l.y,0,1),s:clamp(+l.s||1,.6,1.8)}; } if(isFinite(j.opacity)) d.opacity=clamp(+j.opacity,.2,1); d.lefty=!!j.lefty; d.joy=j.joy==='fixed'?'fixed':'floating'; d.haptics=j.haptics!==false; } }catch(e){} return d; }
export function setupTouch(hooks){
  let cfg=load(); const canVib=typeof navigator.vibrate==='function';
  const root=document.createElement('div'); root.id='tc';
  root.innerHTML='<div id="stick-zone"></div><div id="stick"><div id="knob"></div></div>'+
    '<button class="tb" id="tb-attack" data-b="attack"><svg viewBox="0 0 16 16"><path d="M3 13 L10 6 L9 3 L13 2 L14 6 L11 7 L4 14Z" fill="#e6e2da"/><path d="M2 14 L4 12 L5 13 L3 15Z" fill="#a86a2a"/></svg></button>'+
    '<button class="tb" id="tb-dodge" data-b="dodge"><svg viewBox="0 0 16 16"><path d="M2 10 Q8 2 14 10" stroke="#7fd0ff" stroke-width="2" fill="none"/><path d="M11 10 L14 10 L14 7Z" fill="#7fd0ff"/></svg><span>ROLL</span><i class="tcd" id="tcd-dodge"></i></button>'+
    '<button class="tb" id="tb-bomb" data-b="bomb"><svg viewBox="0 0 16 16"><circle cx="7" cy="10" r="4.5" fill="#3a3a3a" stroke="#999"/><path d="M10 6 L12 3" stroke="#a87a3a" stroke-width="1.5"/><circle cx="12.5" cy="2.5" r="1.5" fill="#ffb030"/></svg><span>BOMB</span><em id="tb-bombn">3</em><i class="tcd" id="tcd-bomb"></i></button>'+
    '<button class="tb" id="tb-potion" data-b="potion"><svg class="pot-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/></svg><svg viewBox="0 0 16 16"><rect x="6" y="1.5" width="4" height="3" fill="#9ab"/><path d="M5 5 L11 5 L13 9 Q13 14 8 14 Q3 14 3 9Z" fill="#d22"/></svg><em id="tb-potn">3</em><i class="tcd" id="tcd-potion"></i></button>'+
    '<button class="tb sm" id="tb-pause" data-b="pause">❚❚</button><button class="tb sm" id="tb-stats" data-b="stats">+</button><button class="tb sm" id="tb-inv" data-b="inv">▤</button>';
  document.body.appendChild(root);
  const stick=root.querySelector('#stick'), knob=root.querySelector('#knob'), zone=root.querySelector('#stick-zone');
  const elOf=id=>id==='stick'?stick:root.querySelector('#tb-'+id);
  // safe-area insets
  const probe=document.createElement('div'); probe.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(probe);
  const ins=()=>{ const s=getComputedStyle(probe); return {t:parseFloat(s.paddingTop)||0,r:parseFloat(s.paddingRight)||0,b:parseFloat(s.paddingBottom)||0,l:parseFloat(s.paddingLeft)||0}; };
  const P=id=>{ const d=(innerHeight>innerWidth?DEF_PORT:DEF)[id], l=cfg.layout[id]; return l?{x:l.x,y:l.y,s:l.s}:{x:d.x,y:d.y,s:1}; };
  const kk=()=>Math.min(innerWidth,innerHeight)<520?0.88:1;
  const sizeOf=id=>BASE[id]*(SMALL.has(id)?1:kk())*P(id).s;
  const scr=id=>{ const p=P(id); return {x:(cfg.lefty?1-p.x:p.x)*innerWidth,y:p.y*innerHeight}; };
  function clampC(id,cx,cy){ const I=ins(), h=sizeOf(id)/2+4; return [clamp(cx,I.l+h,innerWidth-I.r-h),clamp(cy,I.t+h,innerHeight-I.b-h)]; }
  function setCanon(id,cx,cy){ const [x,y]=clampC(id,cx,cy); const l=P(id); cfg.layout[id]={x:clamp((cfg.lefty?innerWidth-x:x)/innerWidth,0,1),y:clamp(y/innerHeight,0,1),s:l.s}; }
  function apply(){ for(const id of IDS){ const e=elOf(id), sz=sizeOf(id); const c=scr(id); const [x,y]=clampC(id,c.x,c.y); e.style.width=e.style.height=sz+'px'; e.style.margin='0'; e.style.right='auto'; e.style.bottom='auto';
      if(id==='stick'&&sid!==null) continue; e.style.left=(x-sz/2)+'px'; e.style.top=(y-sz/2)+'px'; }
    knob.style.width=knob.style.height=(sizeOf('stick')*0.45)+'px'; root.style.opacity=cfg.opacity; stick.classList.toggle('fixed',cfg.joy==='fixed');
    zone.style.left=cfg.lefty?'54%':'0'; zone.style.width='46%'; if(cfg.joy==='fixed'){ const c=scr('stick'), r=sizeOf('stick')*0.9; zone.style.left=(c.x-r)+'px'; zone.style.width=(2*r)+'px'; zone.style.top=(c.y-r)+'px'; zone.style.bottom='auto'; zone.style.height=(2*r)+'px'; } else { zone.style.top='22%'; zone.style.bottom='0'; zone.style.height='auto'; } }
  // ---- joystick ----
  let sid=null, cx=0, cy=0, R=52;
  const home=()=>{ stick.classList.remove('on'); knob.style.transform='translate(-50%,-50%)'; hooks.move(0,0,0); apply(); };
  zone.addEventListener('touchstart',e=>{ if(editing) return; e.preventDefault(); hooks.any(e); if(sid!==null){ let live=false; for(const q of e.touches) if(q.identifier===sid) live=true; if(live) return; sid=null; home(); } const t=e.changedTouches[0]; sid=t.identifier; R=sizeOf('stick')*0.46;
    if(cfg.joy==='fixed'){ const c=scr('stick'); cx=c.x; cy=c.y; } else { cx=t.clientX; cy=t.clientY; const sz=sizeOf('stick'); stick.style.left=(cx-sz/2)+'px'; stick.style.top=(cy-sz/2)+'px'; }
    stick.classList.add('on'); mv(e); },{passive:false});
  function mv(e){ for(const t of e.changedTouches){ if(t.identifier!==sid) continue; e.preventDefault(); let dx=t.clientX-cx, dy=t.clientY-cy; const d=Math.hypot(dx,dy);
      if(cfg.joy!=='fixed'&&d>R*1.6){ cx+=dx/d*(d-R*1.6); cy+=dy/d*(d-R*1.6); const sz=sizeOf('stick'); stick.style.left=(cx-sz/2)+'px'; stick.style.top=(cy-sz/2)+'px'; dx=t.clientX-cx; dy=t.clientY-cy; }
      const dd=Math.min(R,Math.hypot(dx,dy)); const a=Math.atan2(dy,dx); knob.style.transform='translate(calc(-50% + '+(Math.cos(a)*dd)+'px),calc(-50% + '+(Math.sin(a)*dd)+'px))';
      let m=Math.hypot(dx,dy)/R; m=m<0.12?0:Math.min(1,(m-0.12)/0.88); hooks.move(m?Math.cos(a)*m:0,m?-Math.sin(a)*m:0,m); } }
  const end=e=>{ for(const t of e.changedTouches){ if(t.identifier===sid){ sid=null; home(); } } };
  zone.addEventListener('touchmove',e=>{ if(!editing) mv(e); },{passive:false}); zone.addEventListener('touchend',end); zone.addEventListener('touchcancel',end);
  for(const b of root.querySelectorAll('.tb')){ const name=b.dataset.b;
    b.addEventListener('touchstart',e=>{ e.preventDefault(); if(editing) return; hooks.any(e); b.classList.add('down'); hooks.press(name); },{passive:false});
    const up=e=>{ e.preventDefault(); if(editing) return; b.classList.remove('down'); hooks.release(name); }; b.addEventListener('touchend',up,{passive:false}); b.addEventListener('touchcancel',up,{passive:false}); }
  // ---- editor ----
  let editing=false, sel='attack', ed=null, snap='', onDone=null;
  const panel=document.createElement('div'); panel.id='cc-panel';
  panel.innerHTML='<div class="cc-title" id="cc-title"><span class="cc-grip">⠿</span><span class="cc-h">CUSTOMIZE CONTROLS</span><small>drag &amp; pinch to resize</small><button class="cc-fold" id="cc-fold">▲ HIDE</button></div><button class="ub" id="cc-show">▼ SETTINGS</button><div class="cc-sliders"></div><div class="cc-toggles"></div><div class="cc-btns"><button class="ub" id="cc-save">SAVE</button><button class="ub" id="cc-cancel">CANCEL</button><button class="ub" id="cc-reset">RESET</button></div>';
  document.body.appendChild(panel);
  const overControl=(x,y)=>{ for(const id of IDS){ if(id==='stats'&&!editing&&!elOf(id).classList.contains('glow')) continue; const c=scr(id); if(Math.hypot(x-c.x,y-c.y)<Math.max(sizeOf(id)/2,18)) return true; } return false; };
  const sl=panel.querySelector('.cc-sliders'), tg=panel.querySelector('.cc-toggles'); const sliders=[];
  function mkSlider(label,min,max,get,set,fmt){ const w=document.createElement('div'); w.className='cs'; w.innerHTML='<label></label><div class="trk"><div class="fill"></div><div class="thumb"></div></div><b></b>'; sl.appendChild(w);
    const trk=w.querySelector('.trk'), fill=w.querySelector('.fill'), th=w.querySelector('.thumb'), lab=w.querySelector('label'), val=w.querySelector('b');
    const upd=()=>{ const f=clamp((get()-min)/(max-min),0,1); fill.style.width=(f*100)+'%'; th.style.left=(f*100)+'%'; lab.textContent=typeof label==='function'?label():label; val.textContent=fmt(get()); };
    const fromEv=e=>{ const r=trk.getBoundingClientRect(); const f=clamp((e.clientX-r.left)/r.width,0,1); set(min+f*(max-min)); apply(); refresh(); };
    let down=false; trk.addEventListener('pointerdown',e=>{ if(editing&&overControl(e.clientX,e.clientY)) return; down=true; try{ trk.setPointerCapture(e.pointerId); }catch(_){} e.preventDefault(); fromEv(e); }); trk.addEventListener('pointermove',e=>{ if(down) fromEv(e); }); const up=()=>{ down=false; }; trk.addEventListener('pointerup',up); trk.addEventListener('pointercancel',up);
    sliders.push(upd); return upd; }
  const setS=(id,v)=>{ const l=P(id); cfg.layout[id]={x:l.x,y:l.y,s:clamp(v,.6,1.8)}; };
  mkSlider(()=>NAMES[sel]+' SIZE',0.6,1.8,()=>P(sel).s,v=>setS(sel,v),v=>Math.round(v*100)+'%');
  mkSlider('OPACITY',0.2,1,()=>cfg.opacity,v=>{ cfg.opacity=clamp(v,.2,1); },v=>Math.round(v*100)+'%');
  mkSlider('JOYSTICK SIZE',0.6,1.8,()=>P('stick').s,v=>setS('stick',v),v=>Math.round(v*100)+'%');
  const stickRow=sl.lastElementChild;
  const tgl=[]; function mkToggle(get,txt,flip,dis){ const b=document.createElement('button'); b.className='ctg'; tg.appendChild(b); const upd=()=>{ b.textContent=txt(); b.classList.toggle('on',get()); b.disabled=!!dis; }; b.addEventListener('click',e=>{ if(dis) return; if(editing&&e.detail>0&&overControl(e.clientX,e.clientY)) return; flip(); apply(); refresh(); }); tgl.push(upd); return b; }
  const tiny=()=>panel.classList.contains('narrow')&&innerWidth<=720;
  mkToggle(()=>cfg.lefty,()=>(tiny()?'LEFT-HAND: ':'LEFT-HANDED: ')+(cfg.lefty?'ON':'OFF'),()=>{ cfg.lefty=!cfg.lefty; });
  mkToggle(()=>cfg.joy==='fixed',()=>(tiny()?'STICK: ':'JOYSTICK: ')+(cfg.joy==='fixed'?'FIXED':'FLOATING'),()=>{ cfg.joy=cfg.joy==='fixed'?'floating':'fixed'; });
  mkToggle(()=>canVib&&cfg.haptics,()=>canVib?'HAPTICS: '+(cfg.haptics?'ON':'OFF'):'HAPTICS: N/A ON IPHONE',()=>{ cfg.haptics=!cfg.haptics; if(cfg.haptics) haptic(25); },!canVib);
  function refresh(){ stickRow.style.display=sel==='stick'?'none':''; sliders.forEach(f=>f()); tgl.forEach(f=>f()); for(const id of IDS) elOf(id).classList.toggle('sel',editing&&id===sel); }
  function select(id){ sel=id; refresh(); }

  // ---- panel docking, collapse, drag-by-title ----
  let collapsed=false, dock='top', userMoved=false, pd=null, ptx=0, pty=0;
  const foldBtn=panel.querySelector('#cc-fold'), showBtn=panel.querySelector('#cc-show');
  function panelRect(){ const r=panel.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height}; }
  function overlapScore(px,py,pw,ph){ let s=0; for(const id of IDS){ if(id==='stats'&&!elOf(id).classList.contains('glow')&&!editing) continue; const c=scr(id), rr=sizeOf(id)/2+6; const nx=clamp(c.x,px,px+pw), ny=clamp(c.y,py,py+ph); const d=Math.hypot(c.x-nx,c.y-ny); if(d<rr){ const ins2=d<=0.01; s+=ins2?Math.PI*rr*rr:rr*rr*Math.acos(clamp(d/rr,-1,1))-d*Math.sqrt(Math.max(0,rr*rr-d*d)); } } return s; }
  function collapsedSpot(pw,ph,I){ // small tab: prefer top-centre, else the free corner/edge with the least overlap
    const cands=[[(innerWidth-pw)/2,I.t+6],[I.l+8,I.t+6],[innerWidth-I.r-pw-8,I.t+6],[(innerWidth-pw)/2,innerHeight-I.b-ph-6],[I.l+8,innerHeight-I.b-ph-6],[innerWidth-I.r-pw-8,innerHeight-I.b-ph-6]];
    let best=1e18, bi=0; cands.forEach((p,i)=>{ const sc=overlapScore(p[0],p[1],pw,ph)+i*0.5; if(sc<best-0.1){ best=sc; bi=i; } }); return cands[bi]; }
  function hudRects(){ const out=[]; for(const el of document.querySelectorAll('#bottom .orb,#bottom #mid,#floor,#floorinfo,#timer')){ const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden') out.push(r); } return out; }
  function hudOverlap(px,py,pw,ph){ let s=0; for(const r of hudRects()){ const w=Math.min(px+pw,r.right)-Math.max(px,r.left), h=Math.min(py+ph,r.bottom)-Math.max(py,r.top); if(w>0&&h>0) s+=w*h; } return s; }
  function bestSpot(pw,ph,I,prefs){ // scan the screen for the spot that covers the fewest controls (HUD counts a little), preferring the given anchors
    const x0=I.l+6, x1=innerWidth-I.r-pw-6, y0=I.t+6, y1=innerHeight-I.b-ph-6, step=6; const cands=prefs.map(p=>[clamp(p[0],x0,Math.max(x0,x1)),clamp(p[1],y0,Math.max(y0,y1))]);
    for(let y=y0;y<=y1+0.5;y+=step) for(let x=x0;x<=x1+0.5;x+=step) cands.push([Math.min(x,Math.max(x0,x1)),Math.min(y,Math.max(y0,y1))]);
    cands.push([Math.max(x0,x1),Math.max(y0,y1)]);
    let best=null, bs=Infinity; const diag=Math.hypot(innerWidth,innerHeight);
    for(const p of cands){ let pref=Infinity; prefs.forEach((q,i)=>{ pref=Math.min(pref,Math.hypot(p[0]-q[0],p[1]-q[1])/diag+i*0.002); });
      const sc=overlapScore(p[0],p[1],pw,ph)+0.3*hudOverlap(p[0],p[1],pw,ph)+pref*40;
      if(sc<bs-0.5){ bs=sc; best=p; } }
    return best; }
  function placePanel(){ panel.classList.toggle('collapsed',collapsed); foldBtn.textContent=collapsed?'▼ SHOW':'▲ HIDE';
    const I=ins(); panel.style.transform='none'; panel.style.right='auto'; panel.style.bottom='auto';
    let x,y;
    if(collapsed){ panel.classList.remove('narrow'); const pw=panel.offsetWidth, ph=panel.offsetHeight; const cc=bestSpot(pw,ph,I,[[(innerWidth-pw)/2,I.t+6],[I.l+8,I.t+6],[innerWidth-I.r-pw-8,I.t+6],[I.l+8,innerHeight-I.b-ph-6]]); x=cc[0]; y=cc[1]; }
    else if(userMoved){ x=ptx; y=pty; }
    else { // full-size panel first; if every spot would cover a control, try the narrow variant and keep whichever covers less
      panel.classList.remove('narrow'); let pw=panel.offsetWidth, ph=panel.offsetHeight;
      let b=bestSpot(pw,ph,I,[[(innerWidth-pw)/2,innerHeight-I.b-ph-6],[(innerWidth-pw)/2,I.t+6]]); let sc=overlapScore(b[0],b[1],pw,ph);
      if(sc>1){ panel.classList.add('narrow'); const nw=panel.offsetWidth, nh=panel.offsetHeight; const nb=bestSpot(nw,nh,I,[[(innerWidth-nw)/2,innerHeight-I.b-nh-6],[(innerWidth-nw)/2,I.t+6]]); const ns=overlapScore(nb[0],nb[1],nw,nh);
        if(ns<sc-1){ b=nb; } else panel.classList.remove('narrow'); }
      x=b[0]; y=b[1]; }
    const pw=panel.offsetWidth, ph=panel.offsetHeight;
    panel.style.left=clamp(x,I.l+4,Math.max(I.l+4,innerWidth-I.r-pw-4))+'px'; panel.style.top=clamp(y,I.t+4,Math.max(I.t+4,innerHeight-I.b-ph-4))+'px'; }
  function setCollapsed(v){ collapsed=v; if(v) userMoved=false; placePanel(); }
  foldBtn.addEventListener('click',()=>setCollapsed(!collapsed)); showBtn.addEventListener('click',()=>setCollapsed(false));
  const title=panel.querySelector('#cc-title');
  title.addEventListener('pointerdown',e=>{ if(e.target.closest('.cc-fold')) return; const r=panel.getBoundingClientRect(); pd={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top}; try{ title.setPointerCapture(e.pointerId); }catch(_){} e.preventDefault(); });
  title.addEventListener('pointermove',e=>{ if(!pd||e.pointerId!==pd.id) return; userMoved=true; ptx=e.clientX-pd.dx; pty=e.clientY-pd.dy; placePanel(); });
  const pend=e=>{ pd=null; }; title.addEventListener('pointerup',pend); title.addEventListener('pointercancel',pend);
  function dragVisual(on){ root.classList.toggle('dragging',on); panel.classList.toggle('passthru',on); if(!on){ panel.classList.remove('passthru'); } placePanel(); }
  function open(done){ snap=JSON.stringify(cfg); onDone=done; editing=true; ed=null; sel='attack'; collapsed=false; dock='top'; userMoved=false; root.classList.add('editing'); panel.classList.add('show'); document.body.classList.add('cust'); apply(); refresh(); placePanel(); }
  function close(){ editing=false; ed=null; root.classList.remove('editing'); panel.classList.remove('show'); document.body.classList.remove('cust'); for(const id of IDS) elOf(id).classList.remove('sel'); apply(); const f=onDone; onDone=null; if(f) f(); }
  panel.querySelector('#cc-save').addEventListener('click',e=>{ if(editing&&e.detail>0&&overControl(e.clientX,e.clientY)) return; try{ localStorage.setItem(KEY,JSON.stringify(cfg)); }catch(e){} close(); });
  panel.querySelector('#cc-cancel').addEventListener('click',e=>{ if(editing&&e.detail>0&&overControl(e.clientX,e.clientY)) return; cfg=JSON.parse(snap); close(); });
  panel.querySelector('#cc-reset').addEventListener('click',e=>{ if(editing&&e.detail>0&&overControl(e.clientX,e.clientY)) return; cfg={layout:{},opacity:1,lefty:false,joy:'floating',haptics:true}; apply(); refresh(); });
  function separate(id){ for(let it=0;it<6;it++){ let moved=false; const a=scr(id), ra=sizeOf(id)/2; for(const o of IDS){ if(o===id) continue; const b=scr(o), rb=sizeOf(o)/2; const dx=a.x-b.x, dy=a.y-b.y, d=Math.hypot(dx,dy); const min=(ra+rb)*0.95; if(d<min){ const ux=d<1?1:dx/d, uy=d<1?0:dy/d, push=min-d; a.x+=ux*push; a.y+=uy*push; moved=true; } } const [x,y]=clampC(id,a.x,a.y); setCanon(id,x,y); if(!moved) break; } }
  function resolve(id){ for(let it=0;it<8;it++){ let moved=false; const a=scr(id), ra=sizeOf(id)/2; for(const o of IDS){ if(o===id) continue; const b=scr(o), rb=sizeOf(o)/2; let dx=a.x-b.x, dy=a.y-b.y; let d=Math.hypot(dx,dy); const min=(ra+rb)*0.95; if(d<min){ if(d<1){ dx=1; dy=0; d=1; } a.x+=dx/d*(min-d); a.y+=dy/d*(min-d); moved=true; } } if(!moved) break; const [x,y]=clampC(id,a.x,a.y); a.x=x; a.y=y; setCanon(id,x,y); } }
  // touches that land on the panel but over a control (and not on a panel widget) pick that control up
  const WIDGET='#cc-fold,#cc-show'; // title bar (incl. HIDE) and the collapsed tab keep their own behaviour; sliders/toggles/buttons under a control pass the touch to that control
  const fwd=(type,handler)=>panel.addEventListener(type,e=>{ if(!editing) return; if(type==='touchstart'){ const t=e.changedTouches[0]; if(e.target&&e.target.closest&&e.target.closest(WIDGET)) return; let hit=false; for(const id of IDS){ const c=scr(id); if(Math.hypot(t.clientX-c.x,t.clientY-c.y)<Math.max(sizeOf(id)/2,18)) hit=true; } if(!hit) return; }
    else if(!ed) return; e.preventDefault(); e.stopPropagation(); handler(e); },{passive:false});
  fwd('touchstart',e=>{ const list=[...e.changedTouches].map(t=>({identifier:t.identifier,clientX:t.clientX,clientY:t.clientY,target:null})); onEditStart({preventDefault(){},changedTouches:list,touches:list}); });
  function onEditStart(e){ if(!editing) return; e.preventDefault(); for(const t of e.changedTouches){ let el=t.target&&t.target.closest&&t.target.closest('.tb,#stick'); if(!el){ let bd=Infinity; for(const id of IDS){ const c=scr(id), rr=Math.max(sizeOf(id)/2,18); if(id==='stats'&&!editing&&!elOf(id).classList.contains('glow')) continue; const d=Math.hypot(t.clientX-c.x,t.clientY-c.y); if(d<rr&&d<bd){ bd=d; el=elOf(id); } } } if(!el) continue; const id=el.id==='stick'?'stick':el.dataset.b; if(ed&&ed.id!==id) continue;
      if(!ed){ select(id); const c=scr(id); ed={id,ids:new Set([t.identifier]),ox:t.clientX-c.x,oy:t.clientY-c.y,d0:0,s0:1,pinch:false}; }
      else if(!ed.ids.has(t.identifier)){ ed.ids.add(t.identifier); const ts=[...e.touches].filter(q=>ed.ids.has(q.identifier)); if(ts.length>=2){ ed.pinch=true; ed.d0=Math.max(8,Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY)); ed.s0=P(id).s; } } } }
  root.addEventListener('touchstart',onEditStart,{passive:false});
  function onEditMove(e){ if(!editing||!ed) return; e.preventDefault(); dragVisual(true); const ts=[...e.touches].filter(q=>ed.ids.has(q.identifier)); if(!ts.length) return;
    if(ts.length>=2&&ed.pinch){ const d=Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY); setS(ed.id,ed.s0*d/ed.d0); }
    else { setCanon(ed.id,ts[0].clientX-ed.ox,ts[0].clientY-ed.oy); separate(ed.id); } apply(); refresh(); }
  root.addEventListener('touchmove',onEditMove,{passive:false});
  const tend=e=>{ if(!editing||!ed) return; e.preventDefault(); for(const t of e.changedTouches) ed.ids.delete(t.identifier); if(ed.ids.size===0){ resolve(ed.id); ed=null; apply(); refresh(); if(userMoved){ const I0=ins(); if(overlapScore(panelRect().x,panelRect().y,panel.offsetWidth,panel.offsetHeight)>1) userMoved=false; } dragVisual(false); } else { const t=[...e.touches].find(q=>ed.ids.has(q.identifier)); if(t){ const c=scr(ed.id); ed.ox=t.clientX-c.x; ed.oy=t.clientY-c.y; ed.pinch=false; } } };
  root.addEventListener('touchend',tend,{passive:false}); root.addEventListener('touchcancel',tend,{passive:false});
  fwd('touchmove',onEditMove); fwd('touchend',tend); fwd('touchcancel',tend);
  function haptic(p){ if(cfg.haptics&&canVib){ try{ navigator.vibrate(p); }catch(e){} } }
  // GD-8: drop every held control (focus loss, page hide, pause, rotation)
  function reset(){ if(sid!==null){ sid=null; home(); } else { stick.classList.remove('on'); hooks.move(0,0,0); } for(const b of root.querySelectorAll('.tb.down')){ b.classList.remove('down'); hooks.release(b.dataset.b); } }
  addEventListener('resize',()=>{ apply(); if(editing) placePanel(); }); addEventListener('orientationchange',()=>setTimeout(apply,200)); apply();
  return { root, haptic, reset, openEditor:open, get editing(){ return editing; }, get cfg(){ return cfg; }, setCooldown(id,v){ const n=root.querySelector('#tcd-'+id); if(n) n.style.setProperty('--cd',typeof v==='number'?v.toFixed(3):String(parseFloat(v)/100||0)); }, setPotions(n){ root.querySelector('#tb-potn').textContent=n; }, setStats(n){ root.querySelector('#tb-stats').classList.toggle('glow',n>0); }, setPotionLow(on){ const b=root.querySelector('#tb-potion'); if(b) b.classList.toggle('lowhp',!!on); }, setPotionHold(f){ const c=root.querySelector('#tb-potion .pot-ring circle'); if(c){ c.style.strokeDashoffset=(113.1*(1-Math.max(0,Math.min(1,f)))).toFixed(1); c.parentNode.classList.toggle('on',f>0.01); } } };
}
