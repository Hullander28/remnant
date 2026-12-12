// Touch controls: customizable layout (drag/pinch/size), opacity, left-handed, floating/fixed joystick, haptics.
const KEY='remnant.controls.v1';
const IDS=['stick','attack','dodge','bomb','potion','pause','stats','inv'];
const NAMES={stick:'JOYSTICK',attack:'ATTACK',dodge:'ROLL',bomb:'BOMB',potion:'POTION',pause:'PAUSE',stats:'STAT POINTS',inv:'INVENTORY'};
const BASE={stick:112,attack:92,dodge:62,bomb:62,potion:56,pause:40,stats:40,inv:40};
const SMALL=new Set(['pause','stats','inv']);
// default centres as fractions of the screen (right-handed)
const DEF={stick:{x:.13,y:.72},attack:{x:.915,y:.815},dodge:{x:.807,y:.874},bomb:{x:.823,y:.674},potion:{x:.919,y:.59},inv:{x:.44,y:.065},pause:{x:.5,y:.065},stats:{x:.56,y:.065}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function load(){ const d={layout:{},opacity:1,lefty:false,joy:'floating',haptics:true}; try{ const j=JSON.parse(localStorage.getItem(KEY)||'null'); if(j&&typeof j==='object'){ if(j.layout&&typeof j.layout==='object') for(const id of IDS){ const l=j.layout[id]; if(l&&isFinite(l.x)&&isFinite(l.y)) d.layout[id]={x:clamp(+l.x,0,1),y:clamp(+l.y,0,1),s:clamp(+l.s||1,.6,1.8)}; } if(isFinite(j.opacity)) d.opacity=clamp(+j.opacity,.2,1); d.lefty=!!j.lefty; d.joy=j.joy==='fixed'?'fixed':'floating'; d.haptics=j.haptics!==false; } }catch(e){} return d; }
export function setupTouch(hooks){
  let cfg=load(); const canVib=typeof navigator.vibrate==='function';
  const root=document.createElement('div'); root.id='tc';
  root.innerHTML='<div id="stick-zone"></div><div id="stick"><div id="knob"></div></div>'+
    '<button class="tb" id="tb-attack" data-b="attack"><svg viewBox="0 0 16 16"><path d="M3 13 L10 6 L9 3 L13 2 L14 6 L11 7 L4 14Z" fill="#e6e2da"/><path d="M2 14 L4 12 L5 13 L3 15Z" fill="#a86a2a"/></svg></button>'+
    '<button class="tb" id="tb-dodge" data-b="dodge"><svg viewBox="0 0 16 16"><path d="M2 10 Q8 2 14 10" stroke="#7fd0ff" stroke-width="2" fill="none"/><path d="M11 10 L14 10 L14 7Z" fill="#7fd0ff"/></svg><span>ROLL</span></button>'+
    '<button class="tb" id="tb-bomb" data-b="bomb"><svg viewBox="0 0 16 16"><circle cx="7" cy="10" r="4.5" fill="#3a3a3a" stroke="#999"/><path d="M10 6 L12 3" stroke="#a87a3a" stroke-width="1.5"/><circle cx="12.5" cy="2.5" r="1.5" fill="#ffb030"/></svg><span>BOMB</span><i class="tcd" id="tcd-bomb"></i></button>'+
    '<button class="tb" id="tb-potion" data-b="potion"><svg viewBox="0 0 16 16"><rect x="6" y="1.5" width="4" height="3" fill="#9ab"/><path d="M5 5 L11 5 L13 9 Q13 14 8 14 Q3 14 3 9Z" fill="#d22"/></svg><em id="tb-potn">3</em></button>'+
    '<button class="tb sm" id="tb-pause" data-b="pause">❚❚</button><button class="tb sm" id="tb-stats" data-b="stats">+</button><button class="tb sm" id="tb-inv" data-b="inv">▤</button>';
  document.body.appendChild(root);
  const stick=root.querySelector('#stick'), knob=root.querySelector('#knob'), zone=root.querySelector('#stick-zone');
  const elOf=id=>id==='stick'?stick:root.querySelector('#tb-'+id);
  // safe-area insets
  const probe=document.createElement('div'); probe.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(probe);
  const ins=()=>{ const s=getComputedStyle(probe); return {t:parseFloat(s.paddingTop)||0,r:parseFloat(s.paddingRight)||0,b:parseFloat(s.paddingBottom)||0,l:parseFloat(s.paddingLeft)||0}; };
  const P=id=>{ const d=DEF[id], l=cfg.layout[id]; return l?{x:l.x,y:l.y,s:l.s}:{x:d.x,y:d.y,s:1}; };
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
  zone.addEventListener('touchstart',e=>{ if(editing) return; e.preventDefault(); hooks.any(e); if(sid!==null) return; const t=e.changedTouches[0]; sid=t.identifier; R=sizeOf('stick')*0.46;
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
  panel.innerHTML='<div class="cc-title">CUSTOMIZE CONTROLS <small>drag a control · pinch it to resize</small></div><div class="cc-sliders"></div><div class="cc-toggles"></div><div class="cc-btns"><button class="ub" id="cc-save">SAVE</button><button class="ub" id="cc-cancel">CANCEL</button><button class="ub" id="cc-reset">RESET</button></div>';
  document.body.appendChild(panel);
  const sl=panel.querySelector('.cc-sliders'), tg=panel.querySelector('.cc-toggles'); const sliders=[];
  function mkSlider(label,min,max,get,set,fmt){ const w=document.createElement('div'); w.className='cs'; w.innerHTML='<label></label><div class="trk"><div class="fill"></div><div class="thumb"></div></div><b></b>'; sl.appendChild(w);
    const trk=w.querySelector('.trk'), fill=w.querySelector('.fill'), th=w.querySelector('.thumb'), lab=w.querySelector('label'), val=w.querySelector('b');
    const upd=()=>{ const f=clamp((get()-min)/(max-min),0,1); fill.style.width=(f*100)+'%'; th.style.left=(f*100)+'%'; lab.textContent=typeof label==='function'?label():label; val.textContent=fmt(get()); };
    const fromEv=e=>{ const r=trk.getBoundingClientRect(); const f=clamp((e.clientX-r.left)/r.width,0,1); set(min+f*(max-min)); apply(); refresh(); };
    let down=false; trk.addEventListener('pointerdown',e=>{ down=true; try{ trk.setPointerCapture(e.pointerId); }catch(_){} e.preventDefault(); fromEv(e); }); trk.addEventListener('pointermove',e=>{ if(down) fromEv(e); }); const up=()=>{ down=false; }; trk.addEventListener('pointerup',up); trk.addEventListener('pointercancel',up);
    sliders.push(upd); return upd; }
  const setS=(id,v)=>{ const l=P(id); cfg.layout[id]={x:l.x,y:l.y,s:clamp(v,.6,1.8)}; };
  mkSlider(()=>NAMES[sel]+' SIZE',0.6,1.8,()=>P(sel).s,v=>setS(sel,v),v=>Math.round(v*100)+'%');
  mkSlider('OPACITY',0.2,1,()=>cfg.opacity,v=>{ cfg.opacity=clamp(v,.2,1); },v=>Math.round(v*100)+'%');
  mkSlider('JOYSTICK SIZE',0.6,1.8,()=>P('stick').s,v=>setS('stick',v),v=>Math.round(v*100)+'%');
  const tgl=[]; function mkToggle(get,txt,flip,dis){ const b=document.createElement('button'); b.className='ctg'; tg.appendChild(b); const upd=()=>{ b.textContent=txt(); b.classList.toggle('on',get()); b.disabled=!!dis; }; b.addEventListener('click',()=>{ if(dis) return; flip(); apply(); refresh(); }); tgl.push(upd); return b; }
  mkToggle(()=>cfg.lefty,()=>'LEFT-HANDED: '+(cfg.lefty?'ON':'OFF'),()=>{ cfg.lefty=!cfg.lefty; });
  mkToggle(()=>cfg.joy==='fixed',()=>'JOYSTICK: '+(cfg.joy==='fixed'?'FIXED':'FLOATING'),()=>{ cfg.joy=cfg.joy==='fixed'?'floating':'fixed'; });
  mkToggle(()=>canVib&&cfg.haptics,()=>canVib?'HAPTICS: '+(cfg.haptics?'ON':'OFF'):'HAPTICS: N/A ON IPHONE',()=>{ cfg.haptics=!cfg.haptics; if(cfg.haptics) haptic(25); },!canVib);
  function refresh(){ sliders.forEach(f=>f()); tgl.forEach(f=>f()); for(const id of IDS) elOf(id).classList.toggle('sel',editing&&id===sel); }
  function select(id){ sel=id; refresh(); }
  function open(done){ snap=JSON.stringify(cfg); onDone=done; editing=true; ed=null; sel='attack'; root.classList.add('editing'); panel.classList.add('show'); document.body.classList.add('cust'); apply(); refresh(); }
  function close(){ editing=false; ed=null; root.classList.remove('editing'); panel.classList.remove('show'); document.body.classList.remove('cust'); for(const id of IDS) elOf(id).classList.remove('sel'); apply(); const f=onDone; onDone=null; if(f) f(); }
  panel.querySelector('#cc-save').addEventListener('click',()=>{ try{ localStorage.setItem(KEY,JSON.stringify(cfg)); }catch(e){} close(); });
  panel.querySelector('#cc-cancel').addEventListener('click',()=>{ cfg=JSON.parse(snap); close(); });
  panel.querySelector('#cc-reset').addEventListener('click',()=>{ cfg={layout:{},opacity:1,lefty:false,joy:'floating',haptics:true}; apply(); refresh(); });
  function resolve(id){ for(let it=0;it<8;it++){ let moved=false; const a=scr(id), ra=sizeOf(id)/2; for(const o of IDS){ if(o===id) continue; const b=scr(o), rb=sizeOf(o)/2; let dx=a.x-b.x, dy=a.y-b.y; let d=Math.hypot(dx,dy); const min=(ra+rb)*0.95; if(d<min){ if(d<1){ dx=1; dy=0; d=1; } a.x+=dx/d*(min-d); a.y+=dy/d*(min-d); moved=true; } } if(!moved) break; const [x,y]=clampC(id,a.x,a.y); a.x=x; a.y=y; setCanon(id,x,y); } }
  root.addEventListener('touchstart',e=>{ if(!editing) return; e.preventDefault(); for(const t of e.changedTouches){ const el=t.target.closest&&t.target.closest('.tb,#stick'); if(!el) continue; const id=el.id==='stick'?'stick':el.dataset.b; if(ed&&ed.id!==id) continue;
      if(!ed){ select(id); const c=scr(id); ed={id,ids:new Set([t.identifier]),ox:t.clientX-c.x,oy:t.clientY-c.y,d0:0,s0:1,pinch:false}; }
      else if(!ed.ids.has(t.identifier)){ ed.ids.add(t.identifier); const ts=[...e.touches].filter(q=>ed.ids.has(q.identifier)); if(ts.length>=2){ ed.pinch=true; ed.d0=Math.max(8,Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY)); ed.s0=P(id).s; } } } },{passive:false});
  root.addEventListener('touchmove',e=>{ if(!editing||!ed) return; e.preventDefault(); const ts=[...e.touches].filter(q=>ed.ids.has(q.identifier)); if(!ts.length) return;
    if(ts.length>=2&&ed.pinch){ const d=Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY); setS(ed.id,ed.s0*d/ed.d0); }
    else { setCanon(ed.id,ts[0].clientX-ed.ox,ts[0].clientY-ed.oy); } apply(); refresh(); },{passive:false});
  const tend=e=>{ if(!editing||!ed) return; e.preventDefault(); for(const t of e.changedTouches) ed.ids.delete(t.identifier); if(ed.ids.size===0){ resolve(ed.id); ed=null; apply(); refresh(); } else { const t=[...e.touches].find(q=>ed.ids.has(q.identifier)); if(t){ const c=scr(ed.id); ed.ox=t.clientX-c.x; ed.oy=t.clientY-c.y; ed.pinch=false; } } };
  root.addEventListener('touchend',tend,{passive:false}); root.addEventListener('touchcancel',tend,{passive:false});
  function haptic(p){ if(cfg.haptics&&canVib){ try{ navigator.vibrate(p); }catch(e){} } }
  addEventListener('resize',apply); addEventListener('orientationchange',()=>setTimeout(apply,200)); apply();
  return { root, haptic, openEditor:open, get editing(){ return editing; }, get cfg(){ return cfg; }, setCooldown(id,v){ const n=root.querySelector('#tcd-'+id); if(n) n.style.height=v; }, setPotions(n){ root.querySelector('#tb-potn').textContent=n; }, setStats(n){ root.querySelector('#tb-stats').classList.toggle('glow',n>0); } };
}
