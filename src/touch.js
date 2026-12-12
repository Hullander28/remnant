// Touch controls for phones/tablets: floating left joystick + right-hand action buttons.
// hooks: { move(x,y,m) — screen-space stick (y up), press(name), release(name), any() }
export function setupTouch(hooks){
  const root=document.createElement('div'); root.id='tc';
  root.innerHTML='<div id="stick-zone"></div><div id="stick"><div id="knob"></div></div>'+
    '<button class="tb" id="tb-attack" data-b="attack"><svg viewBox="0 0 16 16"><path d="M3 13 L10 6 L9 3 L13 2 L14 6 L11 7 L4 14Z" fill="#e6e2da"/><path d="M2 14 L4 12 L5 13 L3 15Z" fill="#a86a2a"/></svg></button>'+
    '<button class="tb" id="tb-dodge" data-b="dodge"><svg viewBox="0 0 16 16"><path d="M2 10 Q8 2 14 10" stroke="#7fd0ff" stroke-width="2" fill="none"/><path d="M11 10 L14 10 L14 7Z" fill="#7fd0ff"/></svg><span>ROLL</span></button>'+
    '<button class="tb" id="tb-bomb" data-b="bomb"><svg viewBox="0 0 16 16"><circle cx="7" cy="10" r="4.5" fill="#3a3a3a" stroke="#999"/><path d="M10 6 L12 3" stroke="#a87a3a" stroke-width="1.5"/><circle cx="12.5" cy="2.5" r="1.5" fill="#ffb030"/></svg><span>BOMB</span><i class="tcd" id="tcd-bomb"></i></button>'+
    '<button class="tb" id="tb-potion" data-b="potion"><svg viewBox="0 0 16 16"><rect x="6" y="1.5" width="4" height="3" fill="#9ab"/><path d="M5 5 L11 5 L13 9 Q13 14 8 14 Q3 14 3 9Z" fill="#d22"/></svg><em id="tb-potn">3</em></button>'+
    '<button class="tb sm" id="tb-pause" data-b="pause">❚❚</button><button class="tb sm" id="tb-stats" data-b="stats">+</button><button class="tb sm" id="tb-inv" data-b="inv">▤</button>';
  document.body.appendChild(root);
  const stick=root.querySelector('#stick'), knob=root.querySelector('#knob'), zone=root.querySelector('#stick-zone');
  let sid=null, cx=0, cy=0; const R=52;
  const home=()=>{ stick.classList.remove('on'); knob.style.transform='translate(-50%,-50%)'; hooks.move(0,0,0); };
  zone.addEventListener('touchstart',e=>{ e.preventDefault(); hooks.any(); if(sid!==null) return; const t=e.changedTouches[0]; sid=t.identifier; cx=t.clientX; cy=t.clientY; stick.style.left=cx+'px'; stick.style.top=cy+'px'; stick.classList.add('on'); },{passive:false});
  const mv=e=>{ for(const t of e.changedTouches){ if(t.identifier!==sid) continue; e.preventDefault(); let dx=t.clientX-cx, dy=t.clientY-cy; const d=Math.hypot(dx,dy);
      if(d>R*1.6){ cx+= dx/d*(d-R*1.6); cy+=dy/d*(d-R*1.6); stick.style.left=cx+'px'; stick.style.top=cy+'px'; dx=t.clientX-cx; dy=t.clientY-cy; } // stick follows the thumb
      const dd=Math.min(R,Math.hypot(dx,dy)); const a=Math.atan2(dy,dx); knob.style.transform='translate(calc(-50% + '+(Math.cos(a)*dd)+'px),calc(-50% + '+(Math.sin(a)*dd)+'px))';
      let m=Math.hypot(dx,dy)/R; m=m<0.12?0:Math.min(1,(m-0.12)/0.88); hooks.move(m?Math.cos(a)*m:0,m?-Math.sin(a)*m:0,m); } };
  const end=e=>{ for(const t of e.changedTouches){ if(t.identifier===sid){ sid=null; home(); } } };
  zone.addEventListener('touchmove',mv,{passive:false}); zone.addEventListener('touchend',end); zone.addEventListener('touchcancel',end);
  for(const b of root.querySelectorAll('.tb')){ const name=b.dataset.b;
    b.addEventListener('touchstart',e=>{ e.preventDefault(); hooks.any(); b.classList.add('down'); hooks.press(name); },{passive:false});
    const up=e=>{ e.preventDefault(); b.classList.remove('down'); hooks.release(name); }; b.addEventListener('touchend',up,{passive:false}); b.addEventListener('touchcancel',up,{passive:false}); }
  return { root, setCooldown(id,v){ const n=root.querySelector('#tcd-'+id); if(n) n.style.height=v; }, setPotions(n){ root.querySelector('#tb-potn').textContent=n; }, setStats(n){ root.querySelector('#tb-stats').classList.toggle('glow',n>0); } };
}
