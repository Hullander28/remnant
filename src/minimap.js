// Mini map: larger, brighter 2D canvas mid-right with gold frame. Fog of war: only cells the hero has seen are drawn.
// Updated ~5x per second; never touches the 3D scene.
import { N } from './grid.js?v=20261231a';
let cv=null, dot=null, cx=null, seen=null, L=null, acc=0, stairSeen=false, bounds=null, visible=false;
export const Minimap={
  init(){ if(cv) return; cv=document.getElementById('minimap'); dot=document.getElementById('mmdot'); if(cv){ cv.width=200; cv.height=200; cx=cv.getContext('2d'); } },
  reset(layout){ L=layout; seen=layout?new Uint8Array(N*N):null; stairSeen=false; acc=1;
    if(layout){ let x0=N,z0=N,x1=0,z1=0; for(let j=0;j<N;j++) for(let i=0;i<N;i++) if(layout.grid[j*N+i]){ if(i<x0)x0=i; if(i>x1)x1=i; if(j<z0)z0=j; if(j>z1)z1=j; } bounds={x0:x0-1,z0:z0-1,x1:x1+2,z1:z1+2}; } },
  update(dt,H,show,pins){ if(!cv) this.init(); if(!cv) return; const on=!!(show&&L&&seen); if(on!==visible){ visible=on; cv.style.display=on?'block':'none'; if(dot) dot.style.display=on?'block':'none'; } if(!on) return; layoutV2();
    acc+=dt; if(acc<0.2) return; acc=0; const G=L.grid, hx=H.x|0, hz=H.z|0, R=7;
    for(let j=Math.max(0,hz-R);j<=Math.min(N-1,hz+R);j++) for(let i=Math.max(0,hx-R);i<=Math.min(N-1,hx+R);i++){ if((i-hx)*(i-hx)+(j-hz)*(j-hz)<=R*R){ seen[j*N+i]=1; if(G[j*N+i]===2) stairSeen=true; } }
    for(const r of L.rooms){ if(H.x>r.x&&H.x<r.x+r.w&&H.z>r.z&&H.z<r.z+r.h){ for(let j=r.z-1;j<=r.z+r.h;j++) for(let i=r.x-1;i<=r.x+r.w;i++) if(i>=0&&j>=0&&i<N&&j<N){ seen[j*N+i]=1; if(G[j*N+i]===2) stairSeen=true; } } }
    this.place(); const W=cv.width, Hh=cv.height, b=bounds, span=Math.max(b.x1-b.x0,b.z1-b.z0), s=W/span, ox=(W-(b.x1-b.x0)*s)/2, oz=(Hh-(b.z1-b.z0)*s)/2;
    cx.clearRect(0,0,W,Hh);
    cx.fillStyle='rgba(14,10,12,0.82)'; cx.fillRect(0,0,W,Hh);
    // subtle wall halo around explored cells so corridors pop
    cx.fillStyle='rgba(184,145,78,0.28)';
    for(let j=b.z0;j<b.z1;j++){ for(let i=b.x0;i<b.x1;i++){ const k=j*N+i; if(seen[k]&&G[k]&&G[k]!==2) cx.fillRect(ox+(i-b.x0)*s-1.2,oz+(j-b.z0)*s-1.2,s+2.8,s+2.8); } }
    // bright explored stone floor
    cx.fillStyle='#f4e6c6';
    for(let j=b.z0;j<b.z1;j++){ for(let i=b.x0;i<b.x1;i++){ const k=j*N+i; if(seen[k]&&G[k]&&G[k]!==2) cx.fillRect(ox+(i-b.x0)*s,oz+(j-b.z0)*s,s+0.7,s+0.7); } }
    if(stairSeen){ const p=L.pit; cx.fillStyle='#4ff0c8'; cx.fillRect(ox+(p.x0-b.x0)*s-1,oz+(p.z0-b.z0)*s-1,(p.x1-p.x0)*s+2,(p.z1-p.z0)*s+2); cx.fillStyle='#ff4830'; cx.fillRect(ox+(p.x0-b.x0)*s+1,oz+(p.z0-b.z0)*s+1,Math.max(2,(p.x1-p.x0)*s-2),Math.max(2,(p.z1-p.z0)*s-2)); }
    if(pins&&pins.length){ for(const pn of pins){ const px=ox+(pn.x-b.x0)*s, pz=oz+(pn.z-b.z0)*s; cx.save(); cx.translate(px,pz); cx.rotate(Math.PI/4); cx.fillStyle=pn.color||'#ffd470'; cx.fillRect(-4,-4,8,8); cx.restore(); } }
    const hxp=ox+(H.x-b.x0)*s, hzp=oz+(H.z-b.z0)*s; if(dot){ const r=cv.getBoundingClientRect(), pr=cv.offsetParent?cv.offsetParent.getBoundingClientRect():{left:0,top:0}; dot.style.transform='translate('+(r.left-pr.left+hxp/W*r.width).toFixed(1)+'px,'+(r.top-pr.top+hzp/Hh*r.height).toFixed(1)+'px)'; } },
  place(){ layoutV2(); },
  info(){ if(!cv) return null; const r=cv.getBoundingClientRect(); let n=0; if(seen) for(let k=0;k<seen.length;k++) n+=seen[k]; const dr=dot?dot.getBoundingClientRect():null; return {visible,seen:n,stairSeen,dot:dr?{x:dr.x+dr.width/2,y:dr.y+dr.height/2,opacity:getComputedStyle(dot).opacity,shown:getComputedStyle(dot).display!=='none'}:null,rect:{x:r.x,y:r.y,w:r.width,h:r.height},opacity:getComputedStyle(cv).opacity}; }
};
// v2 layout: sit mid-right, vertically centred between the floor info (top right) and the right-hand touch buttons (or the screen bottom on desktop / Deck); shrink if a short screen can't fit the full size.
let _pk='';
function layoutV2(){ if(!cv) return; const f=document.getElementById('floor'); const fr=f&&getComputedStyle(f).display!=='none'?f.getBoundingClientRect():null; const top0=(fr&&fr.height?fr.bottom:44)+10;
  cv.style.width=''; cv.style.height=''; const want=parseFloat(getComputedStyle(cv).width)||168; let bot=innerHeight-14;
  for(const b of document.querySelectorAll('#touch button,.tbtn,#tc button,.tb,[id^=tb-]')){ const st=getComputedStyle(b); if(st.display==='none'||st.visibility==='hidden') continue; const r=b.getBoundingClientRect(); if(!r.width||r.top<top0||r.right<innerWidth-want-40) continue; bot=Math.min(bot,r.top-10); }
  const avail=Math.max(48,bot-top0); const sz=Math.min(want,avail); const top=top0+(avail-sz)/2; const k=sz+'|'+top.toFixed(0); if(k!==_pk){ _pk=k; } cv.style.width=sz+'px'; cv.style.height=sz+'px'; cv.style.top=top.toFixed(1)+'px'; }
