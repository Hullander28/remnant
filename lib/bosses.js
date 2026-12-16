// Floor 3-5 bosses and elite variants (preview build, behind ?newfloors). Same kit as lib/chars.js: origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213w';
import { add, piv, blob, glow } from './models.js?v=20261213w';
import { cmat, E, T, Te, Cn, Tor, Cp, Dome, RB, limb, bakeAO } from './chars.js?v=20261213w';
const PI=Math.PI;
const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const bellGeo=(r,h)=>lathe([[0.02,h],[r*0.25,h*0.97],[r*0.42,h*0.85],[r*0.55,h*0.55],[r*0.75,h*0.25],[r,0.0],[r*0.9,0.0],[r*0.66,h*0.28],[r*0.46,h*0.58],[r*0.3,h*0.84],[0.02,h*0.9]],18);
function hand(parent,mat,bone,s=1){ const h=piv(parent,[0,0,0]); add(h,E(0.42*s,0.34*s,0.3*s,12,8),mat); for(let f=0;f<4;f++){ const fp=piv(h,[(f-1.5)*0.2*s,-0.26*s,0.06*s],[0.3,0,0]); add(fp,Cp(0.06*s,0.3*s,6),mat,[0,-0.2*s,0]); const f2=piv(fp,[0,-0.4*s,0],[0.5,0,0]); add(f2,Cp(0.05*s,0.24*s,6),mat,[0,-0.15*s,0]); add(f2,Cn(0.05*s,0.34*s,4),bone,[0,-0.42*s,0],[PI,0,0]); } return h; }

// ================= FLOOR 3 BOSS: THE CANTOR =================
export function makeCantor(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffc060,rimK:1.6,roughness:0.85,...o});
  const robe=mk(0x4a3470,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), robe2=mk(0x6a4a9e,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), brass=mk(0xb48a3a,{metalness:0.75,roughness:0.35,normalMap:TEX.nMetal,ns:1.0}), bone=mk(0xd9d0bc,{roughness:0.6}), dk=mk(0x2a2038,{normalMap:TEX.nLeather}), gold=glow(0xffb640,2.2), eye=glow(0xffc860,3);
  blob(g,2.8,0.5);
  const hips=piv(g,[0,0.0,0]);
  add(hips,lathe([[0.0,0],[2.3,0],[2.25,0.25],[2.0,1.0],[1.6,2.3],[1.2,3.6],[0.95,4.8],[0.85,5.3],[0.0,5.3]],28),robe,[0,0.02,0]);
  for(let i=0;i<14;i++){ const a=i/14*PI*2; add(hips,RB(0.5,1.8,0.06,0.02),robe2,[Math.sin(a)*2.0,1.0,Math.cos(a)*2.0],[0,a,0]); }
  nos(add(hips,Tor(2.28,0.07,5,40),gold,[0,0.22,0],[PI/2,0,0])); nos(add(hips,Tor(1.62,0.04,5,30),gold,[0,2.3,0],[PI/2,0,0]));
  const torso=piv(hips,[0,5.0,0]);
  add(torso,Te(0.95,0.85,1.7,1.0,0.7,16),robe2,[0,0.5,0]); add(torso,E(1.5,0.55,0.9,16,8),robe,[0,1.5,0]);
  add(torso,RB(0.7,3.9,0.12,0.05),robe,[0,-0.9,0.78],[0.04,0,0]); nos(add(torso,RB(0.12,3.6,0.05,0.02),gold,[0,-0.9,0.86],[0.04,0,0]));
  for(const s of [-1,1]) add(torso,RB(0.32,3.7,0.14,0.05),robe,[0.88*s,0.2,0.5],[0.05,0,0.04*s]);
  const neck=piv(torso,[0,1.9,0]); add(neck,T(0.35,0.5,0.8,10),robe);
  const head=piv(neck,[0,0.45,0.1]);
  add(head,E(0.62,0.85,0.55,16,10),bone,[0,0.6,0.08]); add(head,E(0.5,0.3,0.4,12,8),bone,[0,0.1,0.28]);
  for(const s of [-1,1]){ nos(add(head,RB(0.3,0.09,0.05,0.02),eye,[0.25*s,0.78,0.55],[0,0,-0.28*s])); add(head,Cn(0.07,0.7,5),dk,[0.2*s,0.2,0.56],[PI,0,0.06*s]); }
  nos(add(head,RB(0.34,0.03,0.04,0.01),dk,[0,0.0,0.6])); add(head,RB(0.1,0.7,0.1,0.04),bone,[0,0.4,0.62]);
  add(head,Dome(1.05,1,1.25,1.0,20),robe,[0,0.35,-0.1],[-0.2,0,0]); add(head,Tor(0.98,0.12,6,24,PI*1.3),robe2,[0,0.55,0.0],[PI/2-0.2,0,-PI*0.15]);
  add(head,Cn(0.5,2.2,10),robe,[0,2.0,-0.65],[-0.5,0,0]);
  const halo=piv(torso,[0,2.7,-0.9]); const pipes=[]; for(let k=0;k<11;k++){ const a=(k-5)/5*1.15; const len=2.4+Math.cos(a*1.3)*1.6; const p=piv(halo,[Math.sin(a)*1.7,Math.cos(a)*1.0,0],[0,0,-a]); add(p,T(0.17,0.2,len,12),brass,[0,len/2+0.5,0]); add(p,Tor(0.18,0.03,4,12),brass,[0,0.55,0],[PI/2,0,0]); add(p,Tor(0.18,0.03,4,12),brass,[0,len+0.45,0],[PI/2,0,0]); nos(add(p,T(0.1,0.1,0.04,10),gold,[0,len+0.5,0])); pipes.push(p); }
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[1.45*s,1.6,0],2.1,0.32,0.26,robe,true,[0.4,0,0.3*s]); add(A,Cone(0.9,0.55,robe2),robe2,[0.0,-1.4,0]); const El=piv(A,[0,-2.1,0],[-0.9,0,-0.1*s]); add(El,T(0.24,0.2,2.0,10),robe,[0,-1.0,0]); const hnd=piv(El,[0,-2.1,0]); hand(hnd,bone,bone,0.9); arms.push({A,E:El,hand:hnd}); }
  function Cone(r,h,m){ return new THREE.ConeGeometry(r,h,12,1,true); }
  const staff=piv(arms[1].hand,[0,-0.1,0.25],[PI/2-0.2,0,0]); add(staff,T(0.07,0.07,7,8),dk,[0,0,0]); const bell=piv(staff,[0,3.7,0]); add(bell,bellGeo(0.8,1.1),brass,[0,-1.0,0]); nos(add(bell,new THREE.SphereGeometry(0.17,8,6),gold,[0,-1.0,0]));
  const orb=[]; for(let i=0;i<3;i++){ const b=piv(g,[0,0,0]); add(b,bellGeo(0.4,0.55),brass,[0,-0.3,0]); add(b,T(0.02,0.02,0.6,4),dk,[0,0.3,0]); orb.push(b); }
  function update(t){ const b=Math.sin(t*0.9); torso.rotation.z=Math.sin(t*0.45)*0.04; torso.position.y=5.0+b*0.05; head.rotation.y=Math.sin(t*0.3)*0.25; head.rotation.x=0.08+b*0.02;
    halo.rotation.z=Math.sin(t*0.5)*0.04; pipes.forEach((p,i)=>{ p.scale.y=1+Math.sin(t*2.4+i*0.7)*0.025; }); arms[0].A.rotation.x=0.4+b*0.05; arms[1].A.rotation.x=0.4-b*0.05; bell.rotation.z=Math.sin(t*2.2)*0.16;
    orb.forEach((o,i)=>{ const a=t*0.7+i*PI*2/3; o.position.set(Math.cos(a)*3.1,6.2+Math.sin(t*1.3+i)*0.4,Math.sin(a)*3.1); o.rotation.z=Math.sin(t*2+i)*0.3; }); }
  update(0); bakeAO(g,11);
  return {group:g,update,head,neck,torso,arms};
}

// ================= FLOOR 4 BOSS: THE SMELTER =================
export function makeSmelter(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff7a2a,rimK:1.9,roughness:0.7,metalness:0.55,...o});
  const iron=mk(0x4c4d58,{normalMap:TEX.nMetal,ns:1.4,roughnessMap:TEX.rMetal}), iron2=mk(0x6a6c7a,{normalMap:TEX.nMetal,ns:1.2,roughnessMap:TEX.rMetal}), plate=mk(0x8a6450,{normalMap:TEX.nRune,ns:1.4,emissiveMap:TEX.eRune,emissive:0xff6a20,emissiveIntensity:0.35}), soot=mk(0x15130f,{metalness:0.2,roughness:0.95}), brass=mk(0x9a6a2a,{metalness:0.8,roughness:0.4});
  const lava=glow(0xff7a1c,2.6), hot=glow(0xffd070,3.2);
  blob(g,3.2,0.55);
  const hips=piv(g,[0,3.0,0]);
  const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[1.0*s,-0.1,0],1.6,0.75,0.65,iron,true); const K=piv(L,[0,-1.6,0]); add(K,T(0.62,0.58,1.4,10),iron2,[0,-0.7,0]); add(K,RB(1.15,0.55,1.7,0.2),iron,[0,-1.45,0.3]); add(K,Tor(0.64,0.09,5,16),plate,[0,-0.2,0],[PI/2,0,0]); nos(add(K,Tor(0.6,0.05,4,16),lava,[0,-1.1,0],[PI/2,0,0])); legs.push({L,K}); }
  add(hips,RB(2.8,1.0,1.7,0.35),iron,[0,0.2,0]);
  const torso=piv(hips,[0,0.7,0]);
  add(torso,Te(1.75,1.5,2.6,1.2,0.95,18),iron2,[0,1.3,0]); // furnace drum
  add(torso,E(2.1,1.2,1.4,16,10),iron,[0,3.0,0]);
  for(let i=0;i<4;i++) add(torso,Tor(1.8-i*0.04,0.12,5,24),plate,[0,0.5+i*0.75,0],[PI/2,0,0],[1.2,0.95,1]);
  add(torso,RB(1.9,1.7,0.35,0.15),soot,[0,1.3,1.35]); nos(add(torso,RB(1.55,1.35,0.12,0.04),lava,[0,1.3,1.55])); for(let i=-2;i<=2;i++) add(torso,RB(0.08,1.4,0.12,0.03),iron,[i*0.3,1.3,1.6]); nos(add(torso,E(0.7,0.55,0.12,10,6),hot,[0,1.15,1.52]));
  for(let i=0;i<6;i++) add(torso,new THREE.SphereGeometry(0.07,6,5),brass,[-1.5+i*0.6,2.35,1.15]);
  const stacks=[]; for(const s of [-1,1]){ add(torso,T(0.42,0.52,2.9,12),iron,[0.95*s,4.0,-0.85]); add(torso,Tor(0.46,0.08,5,16),plate,[0.95*s,5.5,-0.85],[PI/2,0,0]); nos(add(torso,T(0.34,0.34,0.05,12),lava,[0.95*s,5.46,-0.85])); const em=nos(add(torso,new THREE.SphereGeometry(0.36,8,6),lava,[0.95*s,5.9,-0.85])); stacks.push(em); }
  const neck=piv(torso,[0,3.55,0.35]); const head=piv(neck,[0,0.3,0.2]); add(head,Dome(0.85,1,0.95,1.0,16),iron2,[0,0.1,0]); add(head,Te(0.85,0.7,0.8,1,0.95,14),iron2,[0,-0.3,0]); add(head,RB(1.1,0.28,0.4,0.1),soot,[0,0.0,0.62]); nos(add(head,RB(0.9,0.09,0.05,0.02),lava,[0,0.0,0.84])); add(head,Cn(0.2,0.5,5),brass,[0,0.9,0]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[2.2*s,3.0,0],2.2,0.62,0.52,iron,true,[0.1,0,0.2*s]); add(A,Dome(0.95,1.2,0.8,1.2,14),plate,[0,0.25,0],[0,0,-0.3*s]); add(A,T(0.68,0.62,1.3,12),plate,[0,-1.0,0]); const El=piv(A,[0,-2.2,0],[-0.5,0,0]); add(El,new THREE.SphereGeometry(0.55,12,8),iron2); add(El,T(0.5,0.42,2.2,12),iron,[0,-1.1,0]); for(let k=0;k<3;k++) add(El,Tor(0.52,0.07,4,14),plate,[0,-0.6-k*0.5,0],[PI/2,0,0]); const hnd=piv(El,[0,-2.3,0]); arms.push({A,E:El,hand:hnd}); }
  { const h=arms[0].hand; add(h,E(0.55,0.5,0.45,10,8),iron2); for(const s of [-1,1]){ const c=piv(h,[0.3*s,-0.4,0.1],[0.2,0,0.2*s]); add(c,RB(0.3,1.3,0.28,0.1),iron,[0,-0.6,0]); add(c,Cn(0.22,0.8,4),iron2,[0.05*s,-1.5,0.1],[PI,0,0]); } } // tong claw
  { const h=arms[1].hand; add(h,E(0.5,0.45,0.4,10,8),iron2); const lad=piv(h,[0,-0.3,0.4],[PI/2-0.15,0,0]); add(lad,T(0.12,0.12,3.6,8),dk(iron),[0,1.5,0]); add(lad,Dome(1.0,1,0.8,1,18),iron2,[0,3.35,0],[PI,0,0]); nos(add(lad,new THREE.CircleGeometry(0.93,20),lava,[0,3.33,0],[PI/2,0,0])); }
  function dk(m){ return m; }
  function update(t){ const b=Math.sin(t*0.7); torso.scale.set(1.0+b*0.01,1+b*0.012,1); head.rotation.y=Math.sin(t*0.35)*0.25; arms[0].A.rotation.x=0.1+b*0.04; arms[1].A.rotation.x=0.1-b*0.04; lava.color.setRGB(1,0.48,0.11).multiplyScalar(2.3+Math.sin(t*3.1)*0.5); stacks.forEach((s,i)=>{ s.position.y=5.9+Math.sin(t*2.2+i*2)*0.18; s.scale.setScalar(0.9+Math.sin(t*3+i)*0.25); }); }
  update(0); bakeAO(g,10);
  return {group:g,update,legs,head,neck,torso,arms};
}

// ================= FLOOR 5 BOSS: THE HOLLOW KING =================
export function makeKing(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff4a5a,rimK:1.8,roughness:0.35,metalness:0.7,...o});
  const ob=mk(0x566072,{normalMap:TEX.nMetal,ns:1.1,roughnessMap:TEX.rMetal}), ob2=mk(0x7a8498,{normalMap:TEX.nMetal,ns:1.1}), trim=mk(0xb8922e,{metalness:0.85,roughness:0.3}), cape=cmat(0xa01428,{rim:0xff5a6a,rimK:1.4,roughness:0.9,normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), under=mk(0x3a0a14,{metalness:0.1,roughness:0.9});
  const red=glow(0xff2a46,2.6), white=glow(0xe8f4ff,3.4);
  blob(g,2.6,0.5);
  const hips=piv(g,[0,3.4,0]);
  const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.62*s,-0.1,0],1.8,0.5,0.4,under,true); add(L,Dome(0.55,1,0.7,1.2,12),ob2,[0,0.1,0.15]); const K=piv(L,[0,-1.8,0]); add(K,T(0.4,0.34,1.7,10),under,[0,-0.85,0]); add(K,T(0.48,0.4,1.4,10),ob,[0,-0.9,0.02]); add(K,Dome(0.46,1,0.8,1.1,10),ob2,[0,0.0,0.3]); add(K,RB(0.7,0.35,1.2,0.14),ob,[0,-1.75,0.3]); nos(add(K,Tor(0.42,0.04,4,14),trim,[0,-0.25,0],[PI/2,0,0])); legs.push({L,K}); }
  add(hips,RB(1.9,0.8,1.2,0.28),ob,[0,0.2,0]); nos(add(hips,Tor(0.95,0.06,5,20),trim,[0,0.45,0],[PI/2,0,0],[1,0.65,1]));
  add(hips,RB(1.2,2.2,0.1,0.04),cape,[0,-0.9,0.72],[0.05,0,0]); add(hips,RB(1.2,2.0,0.1,0.04),cape,[0,-0.9,-0.72],[-0.05,0,0]);
  const torso=piv(hips,[0,0.5,0]);
  add(torso,Te(0.95,1.2,2.1,1.1,0.72,16),ob,[0,1.0,0]); add(torso,Te(1.3,0.95,1.5,1.1,0.72,16),ob2,[0,2.15,0.02]); for(const s of [-1,1]) add(torso,RB(1.05,0.95,0.22,0.12),ob2,[0.55*s,2.35,0.72],[0.12,0.28*s,0]); add(torso,RB(0.14,1.5,0.12,0.05),trim,[0,2.05,0.86]); add(torso,Tor(0.55,0.12,6,20),trim,[0,2.95,0.05],[PI/2,0,0],[1.4,1,1]);
  add(torso,RB(1.05,3.0,0.08,0.03),cape,[0,0.0,0.85],[0.06,0,0]); for(const s of [-1,1]) add(torso,RB(0.07,3.0,0.1,0.02),trim,[0.53*s,0.0,0.87],[0.06,0,0]); add(torso,RB(1.1,0.08,0.1,0.02),trim,[0,-1.5,0.95]);
  for(let i=0;i<3;i++) add(torso,RB(1.9-i*0.05,0.32,0.34,0.12),ob,[0,0.55+i*0.5,0.68]); nos(add(torso,new THREE.OctahedronGeometry(0.28,0),red,[0,1.7,0.85],[0,0,0],[0.8,1.5,0.7]));
  nos(add(torso,Tor(0.8,0.05,5,22,PI),trim,[0,2.2,0.62],[0.4,0,PI]));
  for(const s of [-1,1]){ add(torso,Dome(1.1,1.2,0.8,1.2,16),ob2,[1.65*s,2.8,0],[0,0,-0.35*s]); nos(add(torso,Tor(1.0,0.07,5,22,PI),trim,[1.65*s,2.8,0],[0,0,-0.35*s+PI*0.0])); for(let k=0;k<3;k++) add(torso,Cn(0.17,1.2-Math.abs(k-1)*0.3,5),ob,[1.95*s,3.5,(k-1)*0.5],[0,0,-0.5*s]); }
  const capeNodes=[]; const cp=piv(torso,[0,2.9,-0.85]); let par=cp; for(let i=0;i<4;i++){ const w=3.0-i*0.25; const pg=new THREE.PlaneGeometry(w,1.4,12,3); const pp=pg.attributes.position; for(let q=0;q<pp.count;q++){ const X=pp.getX(q); pp.setZ(q,Math.sin(X/w*PI*5+i)*0.1-Math.abs(X/w)*0.3); } pg.computeVertexNormals(); add(par,pg,cape,[0,-0.7,0]); const n=piv(par,[0,-1.35,0]); capeNodes.push(n); par=n; }
  const neck=piv(torso,[0,3.1,0.1]); add(neck,T(0.4,0.5,0.6,10),ob);
  const head=piv(neck,[0,0.35,0.1]);
  add(head,E(0.6,0.72,0.62,16,10),ob,[0,0.5,0]); add(head,RB(0.95,0.5,0.55,0.18),ob2,[0,0.2,0.3]); nos(add(head,RB(0.72,0.085,0.05,0.02),white,[0,0.52,0.6])); nos(add(head,RB(0.07,0.7,0.05,0.02),white,[0,0.25,0.62]));
  add(head,T(0.72,0.66,0.32,20),trim,[0,1.0,0]);
  for(let k=0;k<9;k++){ const a=k/9*PI*2; const len=k%2?1.3:2.2; add(head,Cn(0.12,len,6),trim,[Math.cos(a)*0.68,1.0+len/2,Math.sin(a)*0.68],[Math.sin(a)*0.12,0,-Math.cos(a)*0.12]); }
  nos(add(head,new THREE.OctahedronGeometry(0.2,0),red,[0,1.02,0.72]));
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[1.9*s,2.7,0],2.1,0.46,0.38,under,true,[0.35,0,0.12*s]); add(A,T(0.52,0.44,1.2,10),ob,[0,-0.9,0]); const El=piv(A,[0,-2.1,0],[-1.0,0,-0.1*s]); add(El,new THREE.SphereGeometry(0.44,10,8),ob2); add(El,T(0.36,0.3,2.0,10),under,[0,-1.0,0]); add(El,T(0.46,0.4,1.3,10),ob,[0,-1.2,0]); add(El,Dome(0.4,1,0.8,1,8),trim,[0,-0.2,0.2]); const hnd=piv(El,[0,-2.2,0]); add(hnd,E(0.42,0.36,0.34,10,8),ob); arms.push({A,E:El,hand:hnd}); }
  const sword=piv(arms[1].hand,[0,-0.1,0.3],[PI/2+0.2,0,0]); add(sword,T(0.07,0.07,1.1,8),trim,[0,0,0]); add(sword,RB(1.3,0.14,0.2,0.05),trim,[0,0.62,0]); add(sword,RB(0.34,6.3,0.07,0.03),ob2,[0,4.0,0]); nos(add(sword,RB(0.06,6.0,0.1,0.02),red,[0,4.0,0.0])); add(sword,Cn(0.17,0.7,4),ob2,[0,7.5,0]); add(sword,new THREE.SphereGeometry(0.17,8,6),trim,[0,-0.65,0]);
  const shards=[]; for(let i=0;i<5;i++){ const s=piv(g,[0,0,0]); add(s,new THREE.OctahedronGeometry(0.42,0),ob2,[0,0,0],[0,0,0],[0.55,1.5,0.55]); nos(add(s,new THREE.OctahedronGeometry(0.2,0),red,[0,0,0],[0,0,0],[0.5,1.4,0.5])); shards.push(s); }
  function update(t){ const b=Math.sin(t*0.8); torso.position.y=0.5+b*0.05; head.rotation.y=Math.sin(t*0.33)*0.22; arms[0].A.rotation.x=0.35+b*0.04; arms[1].A.rotation.x=0.35-b*0.03; capeNodes.forEach((n,i)=>n.rotation.x=0.04+Math.sin(t*1.2+i*0.8)*0.05);
    shards.forEach((s,i)=>{ const a=t*0.9+i*PI*2/5; s.position.set(Math.cos(a)*3.4,6.0+Math.sin(t*1.7+i)*0.5,Math.sin(a)*3.4); s.rotation.y=t+i; }); red.color.setRGB(1,0.16,0.27).multiplyScalar(2.3+Math.sin(t*2.6)*0.5); }
  update(0); bakeAO(g,11);
  return {group:g,update,legs,head,neck,torso,arms};
}

// ================= ELITE VARIANTS (one per floor) =================
export function makeAcolyte(){ // F3: hooded censer-bearer
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffc060,rimK:1.3,roughness:0.85,...o});
  const robe=mk(0x553a82,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), robe2=mk(0x7a5aae,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), brass=mk(0xb48a3a,{metalness:0.75,roughness:0.35}), bone=mk(0xd9d0bc), gold=glow(0xffb640,2.6), eye=glow(0xffc860,3.2), dk=mk(0x15101c);
  blob(g,0.9,0.5);
  const b=piv(g,[0,0,0]); add(b,lathe([[0,0],[0.85,0],[0.8,0.2],[0.6,0.9],[0.42,1.5],[0.3,1.75],[0,1.75]],18),robe,[0,0.02,0]); nos(add(b,Tor(0.84,0.03,4,24),gold,[0,0.15,0],[PI/2,0,0]));
  const torso=piv(b,[0,1.5,0]); add(torso,E(0.5,0.3,0.34,12,8),robe2,[0,0.1,0]); add(torso,RB(0.22,1.2,0.05,0.02),robe2,[0,-0.5,0.3]); nos(add(torso,RB(0.04,1.1,0.03,0.01),gold,[0,-0.5,0.33]));
  const head=piv(torso,[0,0.35,0.05]); add(head,E(0.23,0.28,0.22,12,8),dk,[0,0.15,0]); add(head,Dome(0.38,1,1.3,1.05,14),robe2,[0,0.05,-0.04]); add(head,Cn(0.22,0.9,8),robe2,[0,0.65,-0.28],[-0.7,0,0]); nos(add(head,new THREE.SphereGeometry(0.035,6,5),eye,[0.08,0.18,0.18])); nos(add(head,new THREE.SphereGeometry(0.035,6,5),eye,[-0.08,0.18,0.18]));
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.48*s,0.1,0],0.7,0.1,0.08,robe,true,[0.5,0,0.2*s]); const El=piv(A,[0,-0.7,0],[-0.9,0,0]); add(El,T(0.075,0.06,0.7,8),robe2,[0,-0.35,0]); add(El,Cone2(0.2,0.4),robe2,[0,-0.3,0]); const hh=piv(El,[0,-0.75,0]); add(hh,E(0.07,0.07,0.06,8,6),bone); arms.push({A,E:El,hand:hh}); }
  function Cone2(r,h){ return new THREE.ConeGeometry(r,h,10,1,true); }
  const chain=piv(arms[1].hand,[0,0,0.05]); add(chain,T(0.012,0.012,0.7,4),brass,[0,-0.35,0]); const cens=piv(chain,[0,-0.72,0]); add(cens,E(0.17,0.15,0.17,10,8),brass,[0,-0.1,0]); add(cens,Tor(0.16,0.02,4,12),dk,[0,-0.1,0],[PI/2,0,0]); nos(add(cens,new THREE.SphereGeometry(0.1,8,6),gold,[0,-0.1,0]));
  const smoke=[]; for(let i=0;i<4;i++) smoke.push(nos(add(cens,new THREE.SphereGeometry(0.09,6,5),new THREE.MeshBasicMaterial({color:0xb8a0e0,transparent:true,opacity:0.3,depthWrite:false}),[0,0,0])));
  function update(t){ const w=Math.sin(t*1.4); b.rotation.z=w*0.015; head.rotation.y=Math.sin(t*0.6)*0.2; chain.rotation.z=Math.sin(t*2.1)*0.28; chain.rotation.x=Math.sin(t*1.7)*0.1; arms[0].A.rotation.x=0.5+w*0.04; smoke.forEach((s,i)=>{ const u=((t*0.5+i/4)%1); s.position.set(Math.sin(i*2+t)*0.08*u,0.1+u*0.8,0); s.scale.setScalar(0.6+u*1.8); s.material.opacity=0.3*(1-u); }); }
  update(0); bakeAO(g,2); g.scale.setScalar(0.5); const w=new THREE.Group(); w.add(g);
  return {group:w,update,head,arms};
}
export function makeSlagger(){ // F4: molten furnace-beetle
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff7a2a,rimK:1.6,roughness:0.6,metalness:0.5,...o});
  const iron=mk(0x484952,{normalMap:TEX.nMetal,ns:1.3,roughnessMap:TEX.rMetal}), iron2=mk(0x666878,{normalMap:TEX.nMetal}), plate=mk(0x8a6450,{emissiveMap:TEX.eRune,emissive:0xff6a20,emissiveIntensity:0.3,normalMap:TEX.nRune});
  const lava=glow(0xff7a1c,2.8), hot=glow(0xffd070,3.4);
  blob(g,1.1,0.55);
  const body=piv(g,[0,0.62,0]); add(body,E(0.95,0.5,1.25,16,10),iron,[0,0.25,0]); add(body,E(0.8,0.3,1.0,14,8),plate,[0,0.5,-0.05]);
  for(let i=0;i<5;i++) nos(add(body,RB(0.04,0.04,0.5+i*0.02,0.015),lava,[(i-2)*0.2,0.78-Math.abs(i-2)*0.03,-0.1],[0.08*(i-2),0,0]));
  nos(add(body,E(0.3,0.1,0.38,10,6),hot,[0,0.7,-0.1])); add(body,Tor(0.55,0.06,5,16),iron2,[0,0.55,-0.05],[PI/2,0,0],[1,1.3,1]);
  const head=piv(body,[0,0.2,1.05]); add(head,E(0.46,0.34,0.4,12,8),iron,[0,0,0]); add(head,RB(0.6,0.12,0.3,0.06),iron2,[0,-0.15,0.2]); nos(add(head,RB(0.5,0.07,0.04,0.015),lava,[0,0.05,0.34]));
  for(const s of [-1,1]){ const m=piv(head,[0.3*s,-0.15,0.3],[0,0.4*s,0]); add(m,Cn(0.08,0.7,5),iron2,[0,0,0.35],[PI/2,0,0]); nos(add(m,Cn(0.05,0.3,4),lava,[0,0,0.65],[PI/2,0,0])); }
  const legs=[]; for(let i=0;i<4;i++){ const s=i%2?1:-1, k=(i>>1); const L=piv(body,[0.7*s,0.15,0.4-k*0.8],[0,0,0]); add(L,T(0.09,0.07,0.8,6),iron2,[0.4*s,-0.05,0],[0,0,PI/2*0.0+1.0*s]); const K=piv(L,[0.7*s,-0.45,0]); add(K,T(0.07,0.04,0.7,6),iron,[0.12*s,-0.28,0],[0,0,-0.3*s]); add(K,Cn(0.06,0.2,4),iron,[0.2*s,-0.7,0],[PI,0,0]); legs.push({L,K,s,k}); }
  const vents=[]; for(let i=0;i<2;i++){ add(body,T(0.1,0.13,0.4,8),iron2,[(i?0.35:-0.35),0.75,-0.55]); vents.push(nos(add(body,new THREE.SphereGeometry(0.12,6,5),lava,[(i?0.35:-0.35),1.0,-0.55]))); }
  function update(t){ const w=t*6; legs.forEach((l,i)=>{ const ph=w+(i%2)*PI+l.k*1.1; l.L.rotation.y=Math.sin(ph)*0.35; l.K.rotation.z=Math.max(0,Math.cos(ph))*0.3*l.s; }); body.position.y=0.62+Math.abs(Math.sin(w))*0.03; head.rotation.y=Math.sin(t*1.3)*0.15; lava.color.setRGB(1,0.48,0.11).multiplyScalar(2.4+Math.sin(t*4)*0.5); vents.forEach((v,i)=>{ v.position.y=1.0+Math.sin(t*3+i*2)*0.1; }); }
  update(0); bakeAO(g,1.2); g.scale.setScalar(0.52); const w=new THREE.Group(); w.add(g);
  return {group:w,update,head};
}
export function makeGuard(){ // F5: obsidian royal guard with tower shield
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff4a5a,rimK:1.5,roughness:0.35,metalness:0.7,...o});
  const ob=mk(0x566072,{normalMap:TEX.nMetal,ns:1.1}), ob2=mk(0x7a8498,{normalMap:TEX.nMetal}), trim=mk(0xb8922e,{metalness:0.85,roughness:0.3}), under=mk(0x6a1020,{metalness:0.1,roughness:0.9}), plume=cmat(0x8a1226,{rim:0xff5a6a,rimK:1.2,roughness:0.9});
  const red=glow(0xff2a46,2.6), white=glow(0xe8f4ff,3.4);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.95,0]); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.2*s,0,0],0.5,0.13,0.11,under,true); add(L,Dome(0.15,1,0.8,1.1,8),ob2,[0,0.02,0.05]); const K=piv(L,[0,-0.5,0]); add(K,T(0.11,0.09,0.5,8),under,[0,-0.25,0]); add(K,T(0.13,0.11,0.42,8),ob,[0,-0.26,0]); add(K,RB(0.2,0.1,0.34,0.04),ob,[0,-0.52,0.07]); legs.push(L); }
  add(hips,RB(0.55,0.28,0.34,0.08),ob,[0,0.1,0]); add(hips,RB(0.4,0.6,0.04,0.02),under,[0,-0.2,0.2],[0.05,0,0]);
  const torso=piv(hips,[0,0.2,0]); add(torso,Te(0.27,0.33,0.62,1.1,0.75,12),ob,[0,0.35,0]); add(torso,E(0.4,0.26,0.28,12,8),ob2,[0,0.68,0]); nos(add(torso,Tor(0.22,0.02,4,14),trim,[0,0.5,0.0],[PI/2,0,0],[1.2,0.9,1]));
  nos(add(torso,new THREE.OctahedronGeometry(0.07,0),red,[0,0.48,0.27],[0,0,0],[0.8,1.4,0.7]));
  for(const s of [-1,1]){ add(torso,Dome(0.26,1.2,0.8,1.2,10),ob2,[0.45*s,0.82,0],[0,0,-0.35*s]); nos(add(torso,Tor(0.24,0.02,4,12,PI),trim,[0.45*s,0.82,0],[0,0,-0.35*s])); }
  const head=piv(torso,[0,0.92,0.02]); add(head,E(0.2,0.24,0.22,12,8),ob,[0,0.12,0]); add(head,RB(0.34,0.2,0.2,0.07),ob2,[0,0.05,0.08]); nos(add(head,RB(0.26,0.035,0.03,0.01),white,[0,0.16,0.2])); add(head,Cn(0.03,0.55,5),plume,[0,0.4,-0.1],[-0.9,0,0]); add(head,Tor(0.2,0.03,4,14,PI*1.1),plume,[0,0.32,-0.05],[0.3,0,-0.5]);
  add(head,RB(0.04,0.3,0.12,0.02),trim,[0,0.35,0.0]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.5*s,0.8,0],0.55,0.1,0.085,under,true,[0.3,0,0.12*s]); const El=piv(A,[0,-0.55,0],[-1.1,0,0]); add(El,T(0.075,0.065,0.5,8),under,[0,-0.25,0]); add(El,T(0.1,0.085,0.35,8),ob,[0,-0.3,0]); const hn=piv(El,[0,-0.55,0]); add(hn,E(0.08,0.07,0.07,8,6),ob); arms.push({A,E:El,hand:hn}); }
  const shield=piv(arms[0].hand,[-0.12,0,0.1]); add(shield,RB(0.12,1.5,0.7,0.05),ob2,[-0.05,0.1,0.15]); add(shield,RB(0.06,1.52,0.72,0.025),trim,[-0.13,0.1,0.15]); nos(add(shield,new THREE.OctahedronGeometry(0.14,0),red,[-0.17,0.15,0.15],[0,0,0],[0.4,1.3,0.9])); add(shield,Cn(0.35,0.3,4),ob2,[-0.05,-0.75,0.15],[PI,0,PI/4]);
  const spear=piv(arms[1].hand,[0,-0.05,0.1],[PI/2+0.2,0,0]); add(spear,T(0.03,0.03,2.4,6),trim,[0,0.4,0]); add(spear,Cn(0.07,0.5,4),ob2,[0,1.85,0]); nos(add(spear,Cn(0.03,0.4,4),red,[0,1.85,0]));
  function update(t){ const b=Math.sin(t*1.1); torso.position.y=0.2+b*0.008; head.rotation.y=Math.sin(t*0.5)*0.18; arms[1].A.rotation.x=0.3+Math.sin(t*0.9)*0.05; red.color.setRGB(1,0.16,0.27).multiplyScalar(2.3+Math.sin(t*2.6)*0.5); }
  update(0); bakeAO(g,2); g.scale.setScalar(0.78); const w=new THREE.Group(); w.add(g);
  return {group:w,update,legs,head,arms};
}
