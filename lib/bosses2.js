// Floors 6-8 bosses and enemies. Same kit as lib/bosses.js. Origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213i';
import { add, piv, blob, glow } from './models.js?v=20261213i';
import { cmat, E, T, Te, Cn, Tor, Cp, Dome, RB, limb, bakeAO, tube } from './chars.js?v=20261213i';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };

// ============ FLOOR 6 BOSS: THE BRIAR MATRON (thorned gown, vine arms, antler crown of glowing spore pods) ============
export function makeBriar(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xb8ff6a,rimK:1.5,roughness:0.9,...o});
  const bark=mk(0x6b5a40,{normalMap:TEX.nFolds,ns:1.4}), bark2=mk(0x8a7554,{normalMap:TEX.nFolds,ns:1.2}), moss=mk(0x4f7a3c,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), moss2=mk(0x6a9a48,{side:THREE.DoubleSide}), thorn=mk(0xcfc7a0,{roughness:0.5}), skin=mk(0xcfc4a4,{roughness:0.6});
  const spore=glow(0xd8ff7a,2.6), bud=glow(0xff7a9a,2.2);
  blob(g,3.0,0.5);
  const root=piv(g,[0,0,0]);
  add(root,lathe([[0,0],[2.6,0],[2.5,0.4],[2.1,1.4],[1.6,2.8],[1.15,4.2],[0.95,5.0],[0,5.0]],26),moss,[0,0.02,0]);
  for(let i=0;i<9;i++){ const a=i/9*PI*2; const rt=piv(root,[Math.sin(a)*2.0,0.2,Math.cos(a)*2.0],[0,a,0]); add(rt,Cn(0.45,3.2,6),bark,[0,0.4,1.0],[1.2,0,0]); }
  for(let i=0;i<16;i++){ const a=i/16*PI*2, y=0.6+(i%4)*0.9, r=2.4-y*0.32; add(root,Cn(0.13,0.8,5),thorn,[Math.sin(a)*r,y,Math.cos(a)*r],[Math.cos(a)*1.2,0,-Math.sin(a)*1.2]); }
  for(let i=0;i<12;i++){ const a=i/12*PI*2; add(root,RB(0.5,1.5,0.08,0.03),moss2,[Math.sin(a)*2.3,0.9,Math.cos(a)*2.3],[0.15,a,0]); }
  const torso=piv(root,[0,4.9,0]);
  add(torso,Te(0.95,0.8,1.8,1.0,0.72,16),bark2,[0,0.8,0]); add(torso,E(1.35,0.6,0.85,16,8),bark,[0,1.8,0]);
  nos(add(torso,E(0.42,0.55,0.3,12,8),bud,[0,0.9,0.7])); for(let k=0;k<6;k++){ const a=k/6*PI*2; add(torso,E(0.22,0.5,0.1,6,5),moss2,[Math.sin(a)*0.5,0.9+Math.cos(a)*0.5,0.78],[0,0,-a]); }
  const neck=piv(torso,[0,2.2,0]); add(neck,T(0.3,0.4,0.7,10),bark2);
  const head=piv(neck,[0,0.4,0.1]);
  add(head,E(0.5,0.68,0.46,14,9),skin,[0,0.55,0.05]); add(head,E(0.55,0.5,0.5,12,8),moss,[0,0.95,-0.12]); for(const s of [-1,1]){ nos(add(head,RB(0.24,0.08,0.05,0.02),spore,[0.2*s,0.6,0.46],[0,0,-0.3*s])); } nos(add(head,RB(0.2,0.04,0.04,0.01),bark,[0,0.2,0.46]));
  for(let k=0;k<7;k++){ const s=k<4?-1:1, j=(k%4); const a=0.45+j*0.22; const br=piv(head,[0.25*s,1.1,-0.1],[0,0,-a*s]); add(br,Cn(0.09,1.2+j*0.35,5),bark,[0,0.7+j*0.15,0]); nos(add(br,new THREE.SphereGeometry(0.17,8,6),spore,[0.03,1.3+j*0.35,0])); }
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[1.2*s,1.9,0],2.0,0.28,0.2,bark2,true,[0.5,0,0.5*s]); const El=piv(A,[0,-2.0,0],[-0.8,0,-0.1*s]); add(El,T(0.18,0.12,2.2,8),bark,[0,-1.1,0]); for(let k=0;k<5;k++) add(El,Cn(0.08,0.4,4),thorn,[0.15*s,-0.5-k*0.4,0],[0,0,-1.3*s]);
    const hnd=piv(El,[0,-2.2,0]); for(let f=0;f<4;f++){ const fp=piv(hnd,[(f-1.5)*0.14,0,0],[0.3,0,(f-1.5)*0.18]); add(fp,Cn(0.05,0.9,4),bark,[0,-0.45,0],[PI,0,0]); } arms.push({A,E:El,hand:hnd}); }
  const pods=[]; for(let i=0;i<4;i++){ const p=piv(g,[0,0,0]); nos(add(p,new THREE.SphereGeometry(0.34,8,6),spore)); pods.push(p); }
  function update(t){ const b=Math.sin(t*0.8); torso.rotation.z=Math.sin(t*0.4)*0.05; torso.position.y=4.9+b*0.04; head.rotation.y=Math.sin(t*0.3)*0.25; arms[0].A.rotation.x=0.5+b*0.06; arms[1].A.rotation.x=0.5-b*0.06; spore.color.setRGB(0.85,1,0.48).multiplyScalar(2.3+Math.sin(t*2.2)*0.5);
    pods.forEach((p,i)=>{ const a=t*0.6+i*PI/2; p.position.set(Math.cos(a)*3.0,5.5+Math.sin(t*1.4+i)*0.6,Math.sin(a)*3.0); }); }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 7 BOSS: RIMEFANG (colossal frost-hound: ice-crystal mane, hoarfrost jaws) ============
export function makeRimefang(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xa8f0ff,rimK:1.7,roughness:0.55,...o});
  const fur=mk(0x8aa2b8,{normalMap:TEX.nFolds,ns:1.2}), fur2=mk(0xb4c8d8,{normalMap:TEX.nFolds,ns:1.0}), dark=mk(0x2c3848,{normalMap:TEX.nLeather,ns:1.0}), ice=mk(0xcff4ff,{roughness:0.2,metalness:0.2,transparent:false}), bone=mk(0xe6e2d4,{roughness:0.6});
  const glowI=glow(0x7ae8ff,2.6), eye=glow(0xe8ffff,3.2);
  blob(g,3.6,0.5);
  const body=piv(g,[0,3.1,0]);
  add(body,E(1.9,1.7,3.2,18,10),fur,[0,0.4,0]); add(body,E(1.6,1.3,1.8,14,8),fur2,[0,0.2,1.8]); add(body,E(1.5,1.4,1.9,14,8),fur,[0,0.2,-2.4]);
  for(let k=0;k<9;k++){ const z=2.2-k*0.62; const h=1.4+Math.sin(k*0.9)*0.4; add(body,Cn(0.26,h,5),ice,[0,1.8+(k<4?0.4-k*0.1:0),z],[-0.25+k*0.05,0,0]); nos(add(body,Cn(0.1,h*0.8,4),glowI,[0,1.85+(k<4?0.4-k*0.1:0),z],[-0.25+k*0.05,0,0])); }
  const legs=[]; for(const [x,z,i] of [[-1.2,1.6,0],[1.2,1.6,1],[-1.2,-2.2,1],[1.2,-2.2,0]]){ const L=limb(body,[x,-0.5,z],1.6,0.55,0.42,fur,true); const K=piv(L,[0,-1.6,0]); add(K,T(0.4,0.3,1.5,10),fur2,[0,-0.75,0]); add(K,E(0.55,0.3,0.8,10,7),dark,[0,-1.5,0.3]); for(const q of [-0.2,0,0.2]) add(K,Cn(0.07,0.4,4),bone,[q,-1.55,0.95],[PI/2,0,0]); legs.push({L,K}); }
  const neck=piv(body,[0,0.8,2.6],[-0.35,0,0]); add(neck,Te(0.9,1.0,1.4,1,1,12),fur,[0,0.3,0.2]);
  const head=piv(neck,[0,0.9,0.7]); add(head,E(0.85,0.75,1.0,14,9),fur,[0,0,0]); add(head,E(0.55,0.4,0.9,12,8),fur2,[0,-0.2,0.85]); add(head,RB(0.7,0.2,0.9,0.08),dark,[0,-0.55,0.7]); nos(add(head,RB(0.12,0.12,0.06,0.03),dark,[0.2,-0.05,1.6])); nos(add(head,RB(0.12,0.12,0.06,0.03),dark,[-0.2,-0.05,1.6]));
  for(const s of [-1,1]){ nos(add(head,RB(0.3,0.1,0.05,0.02),eye,[0.4*s,0.35,0.78],[0,0,-0.3*s])); add(head,Cn(0.28,0.9,5),fur,[0.45*s,0.9,-0.2],[0,0,-0.25*s]); for(let k=0;k<3;k++) add(head,Cn(0.07,0.32,4),bone,[0.28*s-k*0.0,-0.6,0.55+k*0.22],[PI,0,0]); add(head,Cn(0.16,1.6,5),ice,[0.55*s,0.95,-0.45],[0.3,0,-0.5*s]); }
  const tail=piv(body,[0,0.4,-3.6],[0.6,0,0]); add(tail,Cp(0.45,2.2,8),fur,[0,0,-1.1],[PI/2,0,0]); for(let k=0;k<5;k++) add(tail,Cn(0.14,0.9-k*0.1,4),ice,[0,0.35,-0.4-k*0.45],[-0.3,0,0]);
  function update(t){ const b=Math.sin(t*1.1); body.position.y=3.1+b*0.05; head.rotation.y=Math.sin(t*0.5)*0.25; head.rotation.x=0.05+b*0.03; tail.rotation.y=Math.sin(t*1.3)*0.3; glowI.color.setRGB(0.48,0.9,1).multiplyScalar(2.3+Math.sin(t*2.4)*0.4); }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,legs,head,torso:body};
}

// ============ FLOOR 8 BOSS: THE ASTRONOMER (hovering robed figure, lens-eye head, orbiting armillary rings) ============
export function makeAstronomer(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9ac8ff,rimK:1.6,roughness:0.6,...o});
  const robe=mk(0x2a3a7a,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), robe2=mk(0x4a5ea8,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), brass=mk(0xc9a24a,{metalness:0.8,roughness:0.3,normalMap:TEX.nMetal,ns:1.0}), dk=mk(0x1a1e3a), pale=mk(0xe8e4d8,{roughness:0.6});
  const star=glow(0xfff0b8,3.0), lens=glow(0x8ad8ff,3.0), gold=glow(0xffd070,2.4);
  blob(g,2.6,0.45);
  const root=piv(g,[0,1.2,0]);
  add(root,lathe([[0,0],[0.3,0],[0.9,0.6],[1.6,1.8],[1.9,3.2],[1.4,4.6],[1.0,5.4],[0,5.4]],24),robe,[0,0,0]);
  for(let i=0;i<10;i++){ const a=i/10*PI*2; add(root,Cn(0.3,1.6+(i%3)*0.4,4),robe2,[Math.sin(a)*0.9,0.2,Math.cos(a)*0.9],[Math.cos(a)*0.5,0,-Math.sin(a)*0.5]); }
  for(let i=0;i<22;i++){ const a=i*2.4, y=1.2+((i*7)%11)*0.35; nos(add(root,new THREE.SphereGeometry(0.06,5,4),star,[Math.sin(a)*(1.9-y*0.2),y,Math.cos(a)*(1.9-y*0.2)])); }
  nos(add(root,Tor(1.95,0.06,5,36),gold,[0,3.15,0],[PI/2,0,0]));
  const torso=piv(root,[0,5.2,0]); add(torso,E(1.3,0.6,0.85,16,8),robe2,[0,0.2,0]); add(torso,Tor(0.9,0.12,6,20),brass,[0,0.5,0],[PI/2,0,0],[1.3,1,1]);
  const neck=piv(torso,[0,0.7,0]); const head=piv(neck,[0,0.5,0.05]);
  add(head,E(0.6,0.7,0.55,14,9),dk,[0,0.4,0]); add(head,Dome(0.8,1,1.3,1,16),robe,[0,0.2,-0.1]); add(head,Cn(0.5,2.0,10),robe,[0,1.9,-0.5],[-0.4,0,0]);
  add(head,T(0.38,0.46,0.8,16),brass,[0,0.4,0.55],[PI/2,0,0]); add(head,Tor(0.46,0.07,5,18),brass,[0,0.4,0.98]); nos(add(head,T(0.32,0.32,0.05,16),lens,[0,0.4,1.0],[PI/2,0,0])); for(let k=0;k<3;k++) add(head,Tor(0.4-k*0.07,0.02,4,14),brass,[0,0.4,0.62+k*0.12]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[1.2*s,0.2,0],1.9,0.24,0.2,robe,true,[0.2,0,0.4*s]); add(A,Cone(0.8,0.5),robe2,[0,-1.2,0]); const El=piv(A,[0,-1.9,0],[-0.7,0,0]); add(El,T(0.16,0.13,1.8,8),robe,[0,-0.9,0]); const hnd=piv(El,[0,-1.9,0]); add(hnd,E(0.2,0.2,0.16,8,6),pale); for(let f=0;f<3;f++) add(hnd,Cn(0.03,0.5,4),pale,[(f-1)*0.1,-0.35,0.05],[PI,0,0]); arms.push({A,E:El,hand:hnd}); }
  function Cone(r,h,m){ return new THREE.ConeGeometry(r,h,12,1,true); }
  const rings=[]; for(let i=0;i<3;i++){ const r=piv(g,[0,6.6,0]); add(r,Tor(2.6+i*0.55,0.08,6,48),brass,[0,0,0],[PI/2,0,0]); for(let k=0;k<4;k++){ const a=k*PI/2; nos(add(r,new THREE.SphereGeometry(0.16,8,6),k===0?lens:star,[Math.cos(a)*(2.6+i*0.55),0,Math.sin(a)*(2.6+i*0.55)])); } rings.push(r); }
  function update(t){ const b=Math.sin(t*0.9); root.position.y=1.2+b*0.15; torso.rotation.z=Math.sin(t*0.5)*0.04; head.rotation.y=Math.sin(t*0.35)*0.25; arms[0].A.rotation.x=0.2+b*0.05; arms[1].A.rotation.x=0.2-b*0.05;
    rings.forEach((r,i)=>{ r.rotation.set(0.5+i*0.9+Math.sin(t*0.3+i)*0.15,t*(0.4+i*0.15),i*0.7); }); }
  update(0); bakeAO(g,11); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ ELITES (one per floor) ============
export function makeWretch(){ // F6: thorn wretch -- hunched, vine-limbed
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xb8ff6a,rimK:1.3,roughness:0.9,...o});
  const bark=mk(0x6b5a40,{normalMap:TEX.nFolds,ns:1.3}), moss=mk(0x5a8a40,{side:THREE.DoubleSide}), thorn=mk(0xd8d0aa), skin=mk(0xcdc3a2); const spore=glow(0xd8ff7a,2.8);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.9,0]); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.2*s,0,0],0.5,0.13,0.1,bark,true); const K=piv(L,[0,-0.5,0],[0.6,0,0]); add(K,T(0.1,0.07,0.55,6),bark,[0,-0.27,0]); add(K,Cn(0.12,0.4,4),thorn,[0,-0.6,0.2],[PI/2,0,0]); legs.push(L); }
  const torso=piv(hips,[0,0.1,0],[0.5,0,0]); add(torso,Te(0.3,0.36,0.9,1.1,0.8,10),bark,[0,0.45,0]); add(torso,E(0.42,0.3,0.3,10,8),moss,[0,0.95,0]); nos(add(torso,new THREE.SphereGeometry(0.16,8,6),spore,[0,0.55,0.3]));
  for(let k=0;k<7;k++) add(torso,Cn(0.06,0.4,4),thorn,[(k-3)*0.1,1.1,-0.2],[-0.8,0,(k-3)*0.2]);
  const head=piv(torso,[0,1.15,0.1],[-0.5,0,0]); add(head,E(0.2,0.24,0.2,10,8),skin,[0,0.1,0]); add(head,Dome(0.26,1,1.1,1,10),moss,[0,0.1,-0.02]); nos(add(head,new THREE.SphereGeometry(0.035,6,5),spore,[0.08,0.14,0.17])); nos(add(head,new THREE.SphereGeometry(0.035,6,5),spore,[-0.08,0.14,0.17])); add(head,Cn(0.05,0.6,4),bark,[0.12,0.45,-0.05],[0,0,-0.4]); add(head,Cn(0.05,0.6,4),bark,[-0.12,0.45,-0.05],[0,0,0.4]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.5*s,0.85,0],1.0,0.07,0.05,bark,true,[-0.6,0,0.2*s]); const El=piv(A,[0,-1.0,0],[-0.5,0,0]); add(El,T(0.05,0.03,1.1,5),bark,[0,-0.55,0]); for(let k=0;k<4;k++) add(El,Cn(0.04,0.2,4),thorn,[0.06*s,-0.3-k*0.25,0],[0,0,-1.2*s]); add(El,Cn(0.05,0.5,4),bark,[0,-1.3,0.05],[PI,0,0]); arms.push({A,E:El}); }
  function update(t){ const w=Math.sin(t*1.5); torso.rotation.z=w*0.04; head.rotation.y=Math.sin(t*0.8)*0.25; arms[0].A.rotation.x=-0.6+w*0.1; arms[1].A.rotation.x=-0.6-w*0.1; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.62),update,legs,head,arms};
}
export function makeSentinel(){ // F7: rime sentinel -- crystal-armoured knight, one big ice shard arm
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xa8f0ff,rimK:1.6,roughness:0.4,metalness:0.2,...o});
  const ice=mk(0xbfeaf8), ice2=mk(0x8ac4dc), dk=mk(0x2c3a50), bone=mk(0xe6e2d4); const glowI=glow(0x7ae8ff,2.8), eye=glow(0xe8ffff,3.4);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.95,0]); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.22*s,0,0],0.5,0.14,0.11,dk,true); add(L,Dome(0.18,1,0.8,1.1,8),ice,[0,0.02,0.05]); const K=piv(L,[0,-0.5,0]); add(K,T(0.12,0.09,0.5,8),dk,[0,-0.25,0]); add(K,T(0.15,0.12,0.42,6),ice2,[0,-0.26,0]); add(K,RB(0.22,0.1,0.36,0.04),ice,[0,-0.52,0.08]); legs.push(L); }
  add(hips,RB(0.6,0.28,0.36,0.08),ice2,[0,0.1,0]);
  const torso=piv(hips,[0,0.2,0]); add(torso,Te(0.3,0.36,0.66,1.1,0.75,8),ice,[0,0.38,0]); add(torso,E(0.44,0.28,0.3,10,8),ice2,[0,0.72,0]); nos(add(torso,new THREE.OctahedronGeometry(0.1,0),glowI,[0,0.5,0.28],[0,0,0],[0.8,1.5,0.7]));
  for(const s of [-1,1]){ for(let k=0;k<3;k++) add(torso,Cn(0.1-k*0.015,0.7+k*0.2,5),ice,[0.5*s+k*0.05*s,0.85+k*0.05,(k-1)*0.15],[0,0,-0.5*s-k*0.15*s]); }
  const head=piv(torso,[0,0.95,0.02]); add(head,E(0.2,0.25,0.22,10,8),ice2,[0,0.12,0]); add(head,RB(0.3,0.2,0.2,0.06),dk,[0,0.08,0.08]); nos(add(head,RB(0.24,0.03,0.03,0.01),eye,[0,0.16,0.2])); for(let k=0;k<5;k++) add(head,Cn(0.04,0.4+(k%2)*0.2,4),ice,[(k-2)*0.07,0.34,-0.05],[-0.2,0,(k-2)*0.14]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.52*s,0.8,0],0.55,0.1,0.085,dk,true,[0.3,0,0.12*s]); const El=piv(A,[0,-0.55,0],[-1.0,0,0]); add(El,T(0.075,0.065,0.5,6),dk,[0,-0.25,0]); const hn=piv(El,[0,-0.55,0]); add(hn,E(0.08,0.07,0.07,6,5),ice2); arms.push({A,E:El,hand:hn}); }
  const shard=piv(arms[1].hand,[0,-0.05,0.1],[PI/2+0.1,0,0]); add(shard,Cn(0.16,2.2,5),ice,[0,1.1,0]); nos(add(shard,Cn(0.07,2.0,4),glowI,[0,1.1,0]));
  add(arms[0].hand,RB(0.1,1.0,0.8,0.04),ice2,[-0.15,0.1,0.12]);
  function update(t){ const b=Math.sin(t*1.1); torso.position.y=0.2+b*0.008; head.rotation.y=Math.sin(t*0.5)*0.18; glowI.color.setRGB(0.48,0.9,1).multiplyScalar(2.4+Math.sin(t*2.4)*0.5); }
  update(0); bakeAO(g,2); return {group:wrap(g,0.78),update,legs,head,arms};
}
export function makeLensWisp(){ // F8: floating armillary eye
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9ac8ff,rimK:1.4,roughness:0.5,...o}); const brass=mk(0xc9a24a,{metalness:0.8,roughness:0.3}), dk=mk(0x1a1e3a); const lens=glow(0x8ad8ff,3.2), star=glow(0xfff0b8,3);
  blob(g,0.7,0.4);
  const core=piv(g,[0,1.3,0]); add(core,new THREE.SphereGeometry(0.42,14,10),dk); nos(add(core,new THREE.SphereGeometry(0.26,12,8),lens,[0,0,0.22])); add(core,Tor(0.3,0.04,5,18),brass,[0,0,0.36]);
  for(let k=0;k<6;k++){ const a=k/6*PI*2; add(core,Cn(0.07,0.4,4),brass,[Math.sin(a)*0.45,Math.cos(a)*0.45,-0.05],[0,0,-a+PI]); }
  const rings=[]; for(let i=0;i<2;i++){ const r=piv(core,[0,0,0]); add(r,Tor(0.7+i*0.18,0.04,5,28),brass,[0,0,0],[PI/2,0,0]); nos(add(r,new THREE.SphereGeometry(0.07,6,5),star,[0.7+i*0.18,0,0])); rings.push(r); }
  const trail=[]; for(let k=0;k<4;k++){ const q=nos(add(g,Cn(0.14-k*0.025,0.5,5),mk(0x2a3a7a),[0,0.8-k*0.2,-0.1-k*0.12],[0.3,0,0])); trail.push(q); }
  function update(t){ core.position.y=1.3+Math.sin(t*1.8)*0.15; rings.forEach((r,i)=>r.rotation.set(0.6+i*1.1+Math.sin(t*0.7)*0.2,t*(1.2+i*0.5),0)); core.rotation.y=Math.sin(t*0.6)*0.4; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.85),update,head:core};
}
