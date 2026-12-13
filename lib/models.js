import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213e';
// All models are built from primitives. Origin = feet, facing +Z. 1 unit ~= 1 meter.
export const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:0.85,metalness:0,flatShading:true,...o});
export const glow=(color,k=1,o={})=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k),...o});
export const add=(parent,geo,mat,p=[0,0,0],r=[0,0,0],s)=>{ const m=new THREE.Mesh(geo,mat); m.position.fromArray(p); m.rotation.set(r[0],r[1],r[2]); if(s) m.scale.fromArray(s); m.castShadow=m.receiveShadow=true; parent.add(m); return m; };
export const piv=(parent,p=[0,0,0],r=[0,0,0])=>{ const g=new THREE.Group(); g.position.fromArray(p); g.rotation.set(r[0],r[1],r[2]); parent.add(g); return g; };
export const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
export const Cy=(rt,rb,h,seg=6,open=false)=>new THREE.CylinderGeometry(rt,rb,h,seg,1,open);
export const Co=(r,h,seg=5)=>new THREE.ConeGeometry(r,h,seg);
export const Do=(r)=>new THREE.DodecahedronGeometry(r,0);
export const Ic=(r)=>new THREE.IcosahedronGeometry(r,0);
export const Sp=(r,w=6,h=4)=>new THREE.SphereGeometry(r,w,h);
export const To=(r,t,rs=4,ts=8,arc=Math.PI*2)=>new THREE.TorusGeometry(r,t,rs,ts,arc);
const PI=Math.PI;
export function uvBox(geo,w,h,d,unit=2){ const uv=geo.attributes.uv; const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++){ const [a,b]=dims[f]; for(let i=0;i<4;i++){ const k=f*4+i; uv.setXY(k,uv.getX(k)*a/unit,uv.getY(k)*b/unit); } } uv.needsUpdate=true; return geo; }
export function blob(parent,r,op=0.6){ const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),new THREE.MeshBasicMaterial({map:TEX.glow,color:0x000000,transparent:true,opacity:op,depthWrite:false})); m.rotation.x=-PI/2; m.position.y=0.03; m.renderOrder=2; parent.add(m); return m; }
const noGlowShadow=m=>{ m.castShadow=false; return m; };

// ---------- PROPS ----------
export function femur(mat){ const g=new THREE.Group(); add(g,Cy(0.035,0.035,0.5,5),mat,[0,0.04,0],[0,0,PI/2]); for(const s of[-1,1]) add(g,Sp(0.06,5,3),mat,[0.26*s,0.05,0]); return g; }
export function skull(mat,dk){ const g=new THREE.Group(); add(g,B(0.22,0.2,0.24),mat,[0,0.1,0]); add(g,B(0.16,0.07,0.12),mat,[0,0.03,0.08]); for(const s of[-1,1]) add(g,B(0.055,0.055,0.02),dk,[0.05*s,0.12,0.121]); add(g,B(0.03,0.04,0.02),dk,[0,0.07,0.121]); return g; }
export function ribcage(mat){ const g=new THREE.Group(); add(g,B(0.05,0.05,0.6),mat,[0,0.05,0]); for(let i=0;i<4;i++) add(g,To(0.17-i*0.015,0.02,3,6,PI),mat,[0,0.05,-0.2+i*0.13],[0,PI/2,PI/2-0.3]); return g; }
export function makeChest(){ const g=new THREE.Group(); const wood=std(0xffffff,{map:TEX.wood}), iron=std(0x3c3a38,{metalness:0.6,roughness:0.5}), gold=std(0xd9a93a,{metalness:0.8,roughness:0.3});
  add(g,B(1.0,0.55,0.62),wood,[0,0.28,0]); add(g,new THREE.CylinderGeometry(0.31,0.31,1.0,8,1,false,0,PI),wood,[0,0.55,0],[0,0,PI/2]);
  for(const s of[-1,1]){ add(g,B(0.08,0.57,0.64),iron,[0.36*s,0.28,0]); add(g,new THREE.CylinderGeometry(0.325,0.325,0.08,8,1,false,0,PI),iron,[0.36*s,0.55,0],[0,0,PI/2]); }
  add(g,B(0.14,0.18,0.06),gold,[0,0.52,0.33]); return g; }
export function makeCrate(color){ const g=new THREE.Group(); const body=std(0x3a3532,{metalness:0.5,roughness:0.5,map:TEX.iron}), edge=glow(color,3.2), steel=std(0x8a8f95,{metalness:0.7,roughness:0.3});
  add(g,B(0.9,0.9,0.9),body); const e=0.47;
  for(const a of[-1,1])for(const b of[-1,1]){ noGlowShadow(add(g,B(0.98,0.07,0.07),edge,[0,a*e,b*e])); noGlowShadow(add(g,B(0.07,0.98,0.07),edge,[a*e,0,b*e])); noGlowShadow(add(g,B(0.07,0.07,0.98),edge,[a*e,b*e,0])); }
  for(const [x,y,z] of [[0,0,0.46],[0,0,-0.46],[0.46,0,0],[-0.46,0,0]]){ const m=noGlowShadow(add(g,B(0.26,0.26,0.03),edge,[x,y,z],[0,x?PI/2:0,PI/4])); }
  for(const a of[-1,1])for(const b of[-1,1])for(const c of[-1,1]) add(g,B(0.14,0.14,0.14),steel,[a*0.46,b*0.46,c*0.46]);
  return g; }
export function makeTorch(){ const g=new THREE.Group(); const iron=std(0x2c2a28,{metalness:0.6,roughness:0.5}), wood=std(0x4a3020);
  add(g,B(0.25,0.3,0.06),iron,[0,0,-0.03]); add(g,B(0.06,0.06,0.35),iron,[0,-0.05,0.17]); add(g,Cy(0.07,0.04,0.45,6),wood,[0,0.08,0.34],[-0.25,0,0]); add(g,Cy(0.1,0.08,0.1,6),iron,[0,0.28,0.39]);
  const flame=piv(g,[0,0.35,0.4]); noGlowShadow(add(flame,Co(0.13,0.45,6),glow(0xff6a1a,2.6),[0,0.2,0])); noGlowShadow(add(flame,Co(0.07,0.28,6),glow(0xffd27a,5),[0,0.13,0]));
  return {group:g,flame,firePos:new THREE.Vector3(0,0.55,0.4)}; }
export function makeBrazier(){ const g=new THREE.Group(); const iron=std(0x2c2a28,{metalness:0.6,roughness:0.5});
  for(let i=0;i<3;i++){ const a=i/3*PI*2; add(g,B(0.07,1.0,0.07),iron,[Math.sin(a)*0.3,0.45,Math.cos(a)*0.3],[Math.cos(a)*0.3,0,-Math.sin(a)*0.3]); }
  add(g,Cy(0.5,0.28,0.3,8,true),iron,[0,1.0,0]); add(g,Cy(0.28,0.28,0.04,8),iron,[0,0.86,0]); noGlowShadow(add(g,Cy(0.44,0.44,0.05,8),glow(0xff3a0a,2.5),[0,1.05,0]));
  const flame=piv(g,[0,1.05,0]); for(let i=0;i<5;i++){ const a=i/5*PI*2; noGlowShadow(add(flame,Co(0.16,0.7,5),glow(0xff6a1a,2.6),[Math.sin(a)*0.18,0.3,Math.cos(a)*0.18])); } noGlowShadow(add(flame,Co(0.2,0.9,6),glow(0xffd27a,4.5),[0,0.4,0]));
  return {group:g,flame,firePos:new THREE.Vector3(0,1.5,0)}; }
// Loot items
export function lootItem(kind){ const g=new THREE.Group(); const steel=std(0xb8c0c8,{metalness:0.8,roughness:0.25}), gold=std(0xe0b040,{metalness:0.8,roughness:0.3}), leather=std(0x4a3020), rope=std(0xb59a66), purple=glow(0xc070ff,2.5), red=glow(0xff3030,2);
  if(kind==='sword'){ const s=piv(g,[0,0.55,0],[0.15,0.3,0.12]); add(s,B(0.08,1.0,0.025),steel,[0,0.0,0]); add(s,B(0.35,0.06,0.08),gold,[0,0.52,0]); add(s,Cy(0.03,0.03,0.25,5),leather,[0,0.68,0]); add(s,Do(0.05),gold,[0,0.83,0]); noGlowShadow(add(s,B(0.02,0.8,0.03),glow(0xff8a1e,3),[0,-0.05,0])); }
  if(kind==='gauntlet'){ add(g,B(0.2,0.14,0.28),steel,[0,0.08,0]); add(g,B(0.22,0.18,0.18),std(0x5a6f9a,{metalness:0.6,roughness:0.4}),[0,0.1,-0.2]); for(let i=0;i<4;i++) add(g,B(0.04,0.05,0.12),steel,[-0.075+i*0.05,0.05,0.18]); }
  if(kind==='ring'){ add(g,To(0.12,0.03,4,8),gold,[0,0.06,0],[PI/2-0.3,0,0]); noGlowShadow(add(g,Do(0.05),purple,[0,0.1,0.12])); }
  if(kind==='rope'){ for(let i=0;i<3;i++) add(g,To(0.2-i*0.02,0.04,3,8),rope,[0,0.04+i*0.06,0],[PI/2,0,0]); }
  if(kind==='potion'){ add(g,Sp(0.13,6,4),glow(0xff2a2a,1.2),[0,0.13,0]); add(g,Cy(0.04,0.05,0.12,6),std(0x9ab,{}),[0,0.3,0]); }
  return g; }
