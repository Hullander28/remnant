// Floors 11-12 bosses and enemies (PREVIEW, gameD only). Same kit as lib/bosses.js. Origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213x';
import { add, piv, blob, glow } from './models.js?v=20261213x';
import { cmat, E, T, Te, Cn, Tor, Cp, Dome, RB, limb, bakeAO, tube } from './chars.js?v=20261213x';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };
const OC=(r,h)=>new THREE.ConeGeometry(r,h,14,1,true);

// ============ FLOOR 11 BOSS: THE PALE GARDENER (gaunt keeper of the bone orchard: long coat of bark, lantern-skull, giant shears) ============
export function makeGardener(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xd8f0ff,rimK:1.8,roughness:0.7,...o});  // pale linen + cold rim: reads against the red orchard floor on phones
  const coat=mk(0xb8b0a0,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), coat2=mk(0x8a8070,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), bone=mk(0xe8e0cc,{roughness:0.5}), iron=mk(0x3a3a40,{metalness:0.75,roughness:0.35,normalMap:TEX.nMetal,ns:1.0}), leaf=mk(0x8a2a34,{side:THREE.DoubleSide});
  const lamp=glow(0xff6a5a,2.8), eye=glow(0xffd0a0,3);
  blob(g,2.2,0.45);
  const root=piv(g,[0,0.2,0]);
  add(root,lathe([[0,0],[1.4,0],[1.5,0.3],[1.2,1.6],[0.95,3.2],[0.85,4.4],[0,4.4]],22),coat,[0,0,0]);
  for(let i=0;i<9;i++){ const a=i/9*PI*2; add(root,Cn(0.18,1.0+(i%3)*0.3,4),coat2,[Math.sin(a)*1.35,0.35,Math.cos(a)*1.35],[PI,0,0]); }
  for(let k=0;k<5;k++) add(root,new THREE.SphereGeometry(0.07,8,6),bone,[0,1.2+k*0.6,0.98-k*0.03]);
  const torso=piv(root,[0,4.4,0]); add(torso,E(0.95,0.85,0.6,16,10),coat2,[0,0.4,0]); add(torso,Tor(0.7,0.08,5,18),iron,[0,0.75,0],[PI/2,0,0],[1.3,1,1]);
  for(const s of [-1,1]) add(torso,Dome(0.45,1,0.6,1,12),bone,[0.85*s,0.85,0]);
  const head=piv(torso,[0,1.25,0.05]); add(head,E(0.42,0.5,0.42,14,10),bone,[0,0.35,0]); for(const s of [-1,1]) nos(add(head,new THREE.SphereGeometry(0.07,8,6),eye,[0.14*s,0.38,0.36]));
  add(head,new THREE.BoxGeometry(0.34,0.1,0.2),bone,[0,0.08,0.3]);
  add(head,lathe([[0,0],[0.8,0],[0.85,0.06],[0.4,0.12],[0.38,0.6],[0.42,0.66],[0,0.68]],20),coat,[0,0.62,0]);
  for(let k=0;k<6;k++){ const a=k/6*PI*2; add(head,new THREE.PlaneGeometry(0.22,0.34),leaf,[Math.cos(a)*0.42,0.95,Math.sin(a)*0.42],[0.4,a,0]); }
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.95*s,0.75,0],1.7,0.16,0.13,coat2,true,[0.2,0,0.3*s]); const El=piv(A,[0,-1.7,0],[-0.8,0,0]); add(El,T(0.1,0.08,1.6,8),bone,[0,-0.8,0]); const hnd=piv(El,[0,-1.7,0]); add(hnd,E(0.16,0.18,0.12,8,6),bone); for(let f=0;f<4;f++) add(hnd,Cn(0.025,0.45,4),bone,[(f-1.5)*0.07,-0.3,0.04],[PI,0,0]); arms.push({A,E:El,hand:hnd}); }
  // giant shears (right) and skull lantern on a hook (left)
  const sh=piv(arms[1].hand,[0,-0.1,0.1]); for(const s of [-1,1]){ const blade=piv(sh,[0,0,0],[0,0,s*0.14]); add(blade,new THREE.BoxGeometry(0.12,3.0,0.05),iron,[0,-1.6,0]); add(blade,Cn(0.09,0.5,4),iron,[0,-3.35,0],[PI,0,0]); add(blade,Tor(0.18,0.05,5,14),iron,[0,0.25,0]); }
  const lan=piv(arms[0].hand,[0,-0.4,0.1]); add(lan,T(0.02,0.02,0.6,4),iron,[0,0.1,0]); const lk=piv(lan,[0,-0.35,0]); add(lk,E(0.26,0.28,0.26,12,9),bone); nos(add(lk,new THREE.SphereGeometry(0.17,10,8),lamp,[0,0,0.05])); for(const s of [-1,1]) nos(add(lk,new THREE.SphereGeometry(0.05,6,5),eye,[0.09*s,0.04,0.24]));
  function update(t){ const b=Math.sin(t*0.8); root.position.y=0.2+b*0.05; torso.rotation.z=Math.sin(t*0.45)*0.04; head.rotation.y=Math.sin(t*0.35)*0.3; lk.rotation.z=Math.sin(t*1.4)*0.25; sh.children.forEach((c,i)=>{ c.rotation.z=(i?1:-1)*(0.14+Math.max(0,Math.sin(t*1.6))*0.25); }); }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 12 BOSS: THE HOROLOGIST (towering clockwork reliquary: clock-face chest with sweeping hands, bone pendulum, gear halo) ============
export function makeHorologist(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffd070,rimK:1.6,roughness:0.5,...o});
  const brass=mk(0xc89a40,{metalness:0.85,roughness:0.28,normalMap:TEX.nMetal,ns:1.0}), brass2=mk(0x8a6a2a,{metalness:0.8,roughness:0.35}), steel=mk(0x6a707a,{metalness:0.8,roughness:0.3}), bone=mk(0xe8dcc4,{roughness:0.5}), dark=mk(0x241c18,{roughness:0.6}), face=mk(0xf0e6cc,{roughness:0.6});
  const glowB=glow(0x8ae0ff,2.8), amber=glow(0xffc060,2.6);
  blob(g,2.4,0.45);
  const legs=[]; const hips=piv(g,[0,2.4,0]); add(hips,E(1.2,0.5,0.9,16,8),brass2);
  for(const s of [-1,1]){ const L=limb(hips,[0.7*s,0,0],1.2,0.28,0.24,steel,true); add(L,Tor(0.3,0.06,5,16),brass,[0,-0.6,0],[PI/2,0,0]); const K=piv(L,[0,-1.2,0],[0.2,0,0]); add(K,T(0.22,0.28,1.1,10),bone,[0,-0.55,0]); add(K,new THREE.BoxGeometry(0.6,0.2,0.9),brass,[0,-1.15,0.15]); legs.push({L,K}); }
  const torso=piv(hips,[0,0.4,0]); add(torso,T(1.3,1.1,2.4,24),brass2,[0,1.2,0]); add(torso,Tor(1.3,0.1,6,32),brass,[0,2.4,0],[PI/2,0,0]); add(torso,Tor(1.12,0.1,6,32),brass,[0,0.05,0],[PI/2,0,0]);
  // clock face with hands on the chest
  add(torso,T(1.0,1.0,0.12,32),face,[0,1.25,1.05],[PI/2,0,0]); add(torso,Tor(1.0,0.07,6,32),brass,[0,1.25,1.12]);
  for(let k=0;k<12;k++){ const a=k/12*PI*2; add(torso,new THREE.BoxGeometry(0.06,0.18,0.03),dark,[Math.sin(a)*0.82,1.25+Math.cos(a)*0.82,1.13],[0,0,-a]); }
  const hh=piv(torso,[0,1.25,1.16]); add(hh,new THREE.BoxGeometry(0.08,0.55,0.03),dark,[0,0.27,0]); const mh=piv(torso,[0,1.25,1.18]); add(mh,new THREE.BoxGeometry(0.05,0.82,0.03),dark,[0,0.4,0]); nos(add(torso,new THREE.SphereGeometry(0.08,8,6),amber,[0,1.25,1.2]));
  // bone pendulum below
  const pen=piv(torso,[0,0.1,0.6]); add(pen,T(0.03,0.03,1.6,6),brass,[0,-0.8,0]); add(pen,E(0.28,0.32,0.26,12,9),bone,[0,-1.7,0]); nos(add(pen,new THREE.SphereGeometry(0.06,6,5),glowB,[0.1,-1.66,0.22])); nos(add(pen,new THREE.SphereGeometry(0.06,6,5),glowB,[-0.1,-1.66,0.22]));
  // head: domed bell-jar with a skull inside
  const head=piv(torso,[0,2.5,0]); add(head,T(0.7,0.8,0.3,20),brass,[0,0.15,0]); add(head,E(0.4,0.48,0.42,14,10),bone,[0,0.7,0]); for(const s of [-1,1]) nos(add(head,new THREE.SphereGeometry(0.07,8,6),glowB,[0.15*s,0.75,0.35]));
  const jar=new THREE.Mesh(new THREE.SphereGeometry(0.72,20,14,0,PI*2,0,PI*0.62),new THREE.MeshStandardMaterial({color:0x9ad8ff,transparent:true,opacity:0.22,roughness:0.05,metalness:0.2,depthWrite:false})); jar.position.y=0.3; nos(jar); head.add(jar); add(head,Tor(0.12,0.04,5,12),brass,[0,1.05,0],[PI/2,0,0]);
  // gear halo
  const halo=piv(torso,[0,2.9,-0.7]); const gearG=(r,n)=>{ const gg=new THREE.Group(); gg.add(new THREE.Mesh(new THREE.TorusGeometry(r,0.09,6,28),brass)); for(let k=0;k<n;k++){ const a=k/n*PI*2; const tt=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.22,0.12),brass); tt.position.set(Math.cos(a)*(r+0.12),Math.sin(a)*(r+0.12),0); tt.rotation.z=a; gg.add(tt); } for(let k=0;k<4;k++){ const sp=new THREE.Mesh(new THREE.BoxGeometry(0.06,r*2,0.05),brass2); sp.rotation.z=k*PI/4; gg.add(sp); } return gg; };
  const g1=gearG(1.0,16); halo.add(g1); const g2=gearG(0.55,10); g2.position.set(1.45,0.5,0.05); halo.add(g2); const g3=gearG(0.45,8); g3.position.set(-1.35,0.65,0.05); halo.add(g3);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[1.45*s,2.0,0],1.5,0.24,0.2,steel,true,[0.2,0,0.4*s]); add(A,Tor(0.28,0.06,5,14),brass,[0,-0.1,0],[PI/2,0,0]); const El=piv(A,[0,-1.5,0],[-0.7,0,0]); add(El,T(0.2,0.16,1.4,10),bone,[0,-0.7,0]); const hnd=piv(El,[0,-1.5,0]); add(hnd,new THREE.BoxGeometry(0.4,0.32,0.3),brass); for(let f=0;f<3;f++) add(hnd,Cn(0.05,0.4,5),steel,[(f-1)*0.13,-0.32,0.06],[PI,0,0]); arms.push({A,E:El,hand:hnd}); }
  function update(t){ hh.rotation.z=-t*0.25; mh.rotation.z=-t*1.6; pen.rotation.z=Math.sin(t*2.2)*0.35; g1.rotation.z=t*0.6; g2.rotation.z=-t*1.1; g3.rotation.z=-t*1.3; torso.rotation.y=Math.sin(t*0.4)*0.06; head.rotation.y=Math.sin(t*0.5)*0.2; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms,legs};
}

// ============ ENEMIES ============
export function makeRevenant(){ // F11: rootbound revenant -- skeletal orchard hand bound in roots; gets back up unless finished off
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff5a6a,rimK:1.3,roughness:0.7,...o});
  const bone=mk(0xe0d6bc,{roughness:0.5}), root=mk(0x5a4030,{normalMap:TEX.nFolds,ns:1.2}), cloth=mk(0x5a3438,{side:THREE.DoubleSide,normalMap:TEX.nFolds,ns:1.1}); const eye=glow(0xff4a5a,2.8);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.95,0]); add(hips,E(0.26,0.14,0.18,10,6),bone); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.16*s,0,0],0.5,0.06,0.05,bone,true); const K=piv(L,[0,-0.5,0],[0.15,0,0]); add(K,T(0.05,0.04,0.48,6),bone,[0,-0.24,0]); add(K,Tor(0.07,0.025,4,10),root,[0,-0.2,0],[PI/2,0,0.3]); legs.push(L); }
  add(hips,lathe([[0.18,0.05],[0.36,-0.1],[0.42,-0.5],[0.2,-0.52]],12),cloth);
  const torso=piv(hips,[0,0.1,0],[0.15,0,0]); add(torso,T(0.04,0.04,0.6,6),bone,[0,0.3,0]); for(let k=0;k<4;k++) add(torso,Tor(0.2-k*0.012,0.022,4,12,PI*1.4),bone,[0,0.18+k*0.11,0.02],[PI/2,0,PI*0.8]);
  for(let k=0;k<3;k++) add(torso,Tor(0.24,0.03,4,14),root,[0,0.15+k*0.18,0],[PI/2+0.3*(k-1),0.4*k,0]);
  const head=piv(torso,[0,0.68,0.04]); add(head,E(0.16,0.18,0.17,10,8),bone,[0,0.08,0]); add(head,new THREE.BoxGeometry(0.16,0.06,0.12),bone,[0,-0.06,0.05]); for(const s of [-1,1]) nos(add(head,new THREE.SphereGeometry(0.03,6,5),eye,[0.06*s,0.1,0.14])); for(let k=0;k<3;k++) add(head,Cn(0.02,0.25,4),root,[(k-1)*0.07,0.26,-0.02],[-0.3,0,(k-1)*0.4]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.24*s,0.55,0],0.42,0.045,0.04,bone,true,[-0.3,0,0.2*s]); const El=piv(A,[0,-0.42,0],[-0.6,0,0]); add(El,T(0.04,0.03,0.42,5),bone,[0,-0.21,0]); arms.push({A,E:El}); }
  // rusty sickle
  const sk=piv(arms[1].E,[0,-0.45,0]); add(sk,T(0.025,0.025,0.5,5),root,[0,0,0.1],[PI/2,0,0]); add(sk,Tor(0.22,0.025,4,14,PI*1.1),mk(0x6a5a4a,{metalness:0.6,roughness:0.5}),[0,0.12,0.45],[0,PI/2,0]);
  function update(t){ const w=Math.sin(t*1.5); torso.rotation.z=w*0.05; head.rotation.y=Math.sin(t*0.9)*0.3; head.rotation.z=Math.sin(t*0.6)*0.1; arms[0].A.rotation.x=-0.3+w*0.12; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.7),update,legs,head,arms};
}
export function makeAutomaton(){ // F12: ossuary automaton -- bone-and-brass clockwork skeleton with a spinning gear blade arm
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffd070,rimK:1.3,roughness:0.5,...o});
  const brass=mk(0xc89a40,{metalness:0.85,roughness:0.3}), bone=mk(0xe6dcc4,{roughness:0.5}), steel=mk(0x6a707a,{metalness:0.8,roughness:0.3}); const blueG=glow(0x8ae0ff,2.8);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.95,0]); add(hips,T(0.2,0.24,0.18,12),brass); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.17*s,0,0],0.5,0.07,0.06,steel,true); add(L,new THREE.SphereGeometry(0.07,8,6),brass,[0,-0.5,0]); const K=piv(L,[0,-0.5,0],[0.15,0,0]); add(K,T(0.05,0.04,0.48,6),bone,[0,-0.24,0]); add(K,new THREE.BoxGeometry(0.14,0.06,0.22),brass,[0,-0.5,0.05]); legs.push(L); }
  const torso=piv(hips,[0,0.1,0],[0.1,0,0]); add(torso,Te(0.24,0.28,0.6,0.72,0.55,12),bone,[0,0.32,0]); add(torso,Tor(0.18,0.03,5,16),brass,[0,0.36,0.17]); nos(add(torso,new THREE.CircleGeometry(0.14,14),blueG,[0,0.36,0.18]));
  const gear=piv(torso,[0,0.36,0.19]); for(let k=0;k<4;k++){ const sp=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.24,0.01),brass); sp.rotation.z=k*PI/4; gear.add(sp); }
  const head=piv(torso,[0,0.72,0.03]); add(head,E(0.15,0.17,0.16,10,8),bone,[0,0.08,0]); add(head,T(0.17,0.17,0.05,14),brass,[0,0.0,0]); nos(add(head,new THREE.SphereGeometry(0.045,6,5),blueG,[0.05,0.1,0.13])); add(head,Tor(0.05,0.015,4,10),brass,[0.05,0.1,0.14]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.3*s,0.6,0],0.42,0.05,0.045,steel,true,[-0.3,0,0.2*s]); const El=piv(A,[0,-0.42,0],[-0.7,0,0]); add(El,T(0.04,0.035,0.42,6),bone,[0,-0.21,0]); arms.push({A,E:El}); }
  const saw=piv(arms[1].E,[0,-0.5,0.05]); const sb=new THREE.Group(); sb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.03,20),steel)); for(let k=0;k<12;k++){ const a=k/12*PI*2; const tt=new THREE.Mesh(new THREE.ConeGeometry(0.04,0.1,4),steel); tt.position.set(Math.cos(a)*0.3,0,Math.sin(a)*0.3); tt.rotation.set(0,-a,PI/2); sb.add(tt); } sb.rotation.x=PI/2; saw.add(sb); add(saw,new THREE.SphereGeometry(0.05,8,6),brass,[0,0,0.03]);
  function update(t){ const w=Math.sin(t*1.8); sb.rotation.y=t*9; gear.rotation.z=t*2; torso.rotation.z=w*0.03; head.rotation.y=Math.sin(t*1.2)*0.3; arms[0].A.rotation.x=-0.3+w*0.1; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.72),update,legs,head,arms};
}
