import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213s';
import { add, piv, blob, glow } from './models.js?v=20261213s';
// Character kit v2 — rounded / tapered geometry, soft shading, fresnel rim light. Origin = feet, facing +Z.
const PI=Math.PI;
export function cmat(color,o={}){ const {rim=0x7fa8ff,rimK=0.8,flat=false,metalness=0,roughness=0.72,physical=false,ns=1,...rest}=o; for(const k in rest) if(rest[k]===undefined) delete rest[k];  /* missing texture keys (e.g. a map not built on this floor) must be omitted, not passed as undefined: avoids THREE 'value of undefined' warning spam */
  const m=new (physical?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({color,roughness,metalness,flatShading:flat,...rest}); if(rest.normalMap) m.normalScale.set(ns,ns); const rc=new THREE.Color(rim);
  const f=v=>v.toFixed(4);
  m.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ float fr=1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0); fr=pow(fr,3.0); totalEmissiveRadiance+=vec3('+f(rc.r)+','+f(rc.g)+','+f(rc.b)+')*fr*'+f(rimK*0.5)+'; }'); };
  m.customProgramCacheKey=()=>'rim'+rim+'_'+rimK; return m; }
export const E=(rx,ry,rz,ws=12,hs=8)=>new THREE.SphereGeometry(1,ws,hs).scale(rx,ry,rz);
export const T=(rt,rb,h,seg=10)=>new THREE.CylinderGeometry(rt,rb,h,seg,1);
export const Te=(rt,rb,h,sx,sz,seg=12)=>T(rt,rb,h,seg).scale(sx,1,sz);
export const Cn=(r,h,seg=6)=>new THREE.ConeGeometry(r,h,seg);
export const Tor=(r,t,rs=5,ts=12,arc=PI*2)=>new THREE.TorusGeometry(r,t,rs,ts,arc);
export const Cp=(r,len,seg=8)=>new THREE.CapsuleGeometry(r,len,3,seg);
export const Dome=(r,sx=1,sy=0.6,sz=1,seg=12)=>new THREE.SphereGeometry(r,seg,7,0,PI*2,0,PI/2).scale(sx,sy,sz);
export function RB(w,h,d,r=0.03,s=2){ const g=new THREE.BoxGeometry(w,h,d,s,s,s); const p=g.attributes.position,n=g.attributes.normal;
  const hx=Math.max(0,w/2-r),hy=Math.max(0,h/2-r),hz=Math.max(0,d/2-r); const v=new THREE.Vector3(),c=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); c.set(Math.max(-hx,Math.min(hx,v.x)),Math.max(-hy,Math.min(hy,v.y)),Math.max(-hz,Math.min(hz,v.z))); q.copy(v).sub(c);
    if(q.lengthSq()>1e-9){ q.normalize(); v.copy(c).addScaledVector(q,r); n.setXYZ(i,q.x,q.y,q.z); p.setXYZ(i,v.x,v.y,v.z); } }
  return g; }
// limb segment: pivot at its top joint, tapered cylinder hangs down, ball at the joint
export function limb(parent,pos,len,rt,rb,mat,joint=true,rot=[0,0,0]){ const p=piv(parent,pos,rot); add(p,T(rt,rb,len,12),mat,[0,-len/2,0]); if(joint) add(p,new THREE.SphereGeometry(rt*1.04,12,8),mat); return p; }
const nos=m=>{ m.castShadow=false; return m; };
// fake AO: darken each part toward its underside and the whole character toward the floor
export function bakeAO(g,H){ g.updateMatrixWorld(true); const v=new THREE.Vector3();
  g.traverse(o=>{ if(!o.isMesh) return; const m=o.material; if(!(m&&m.isMeshStandardMaterial)||m.alphaTest>0) return; const geo=o.geometry; if(geo.attributes.color) return; geo.computeBoundingBox(); const bb=geo.boundingBox, p=geo.attributes.position, col=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const ly=(v.y-bb.min.y)/Math.max(1e-4,bb.max.y-bb.min.y); v.applyMatrix4(o.matrixWorld); const gy=Math.min(1,Math.max(0,v.y/H)); const a=(0.6+0.4*Math.sqrt(ly))*(0.7+0.3*gy); col[i*3]=col[i*3+1]=col[i*3+2]=a; }
    geo.setAttribute('color',new THREE.BufferAttribute(col,3)); m.vertexColors=true; });
  g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.vertexColors&&!o.geometry.attributes.color){ const n=o.geometry.attributes.position.count; o.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3)); } }); }
// fur shells: extruded copies with alpha-tested strand texture
export function shells(mesh,n,len,color){ const out=[]; for(let i=1;i<=n;i++){ const g=mesh.geometry.clone(); const p=g.attributes.position, nn=g.attributes.normal; for(let k=0;k<p.count;k++) p.setXYZ(k,p.getX(k)+nn.getX(k)*len*i/n,p.getY(k)+nn.getY(k)*len*i/n,p.getZ(k)+nn.getZ(k)*len*i/n);
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(0.8+0.35*i/n),map:TEX.aFur,alphaTest:0.3+0.55*i/n,roughness:1})); m.position.copy(mesh.position); m.rotation.copy(mesh.rotation); m.scale.copy(mesh.scale); m.castShadow=false; mesh.parent.add(m); out.push(m); } return out; }
export const tube=(pts,r,seg=24,rs=6)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,rs,false);
function plateGeo(w,h,d,bev){ const s=new THREE.Shape(); const rr=Math.min(w,h)*0.18, x=-w/2, y=-h/2; s.moveTo(x+rr,y); s.lineTo(x+w-rr,y); s.quadraticCurveTo(x+w,y,x+w,y+rr); s.lineTo(x+w,y+h-rr); s.quadraticCurveTo(x+w,y+h,x+w-rr,y+h); s.lineTo(x+rr,y+h); s.quadraticCurveTo(x,y+h,x,y+h-rr); s.lineTo(x,y+rr); s.quadraticCurveTo(x,y,x+rr,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:5}); g.translate(0,0,-d/2); const p=g.attributes.position, uv=g.attributes.uv; for(let i=0;i<p.count;i++){ const X=p.getX(i); p.setZ(i,p.getZ(i)-X*X*1.6); } for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/w,uv.getY(i)/h); g.computeVertexNormals(); return g; }
export { plateGeo };
const spr=(parent,color,size,op,pos)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); s.scale.set(size,size,1); s.position.fromArray(pos); parent.add(s); return s; };

// ================= HERO =================
export function makeHero(){
  const g=new THREE.Group(); blob(g,0.6);
  const mk=(c,o)=>cmat(c,{rim:0x86acff,rimK:0.85,...o});
  const M={ leather:mk(0x7a4b30,{map:TEX.aLeather,normalMap:TEX.nLeather,ns:0.9,roughness:0.62}), leatherD:mk(0x40291c,{map:TEX.aLeather,normalMap:TEX.nLeather,ns:0.9,roughness:0.6}), pants:mk(0x56593b,{map:TEX.weave,normalMap:TEX.nCloth,ns:0.8}), stitch:mk(0x1b120b,{rimK:0.1}), glint:glow(0xffffff,9), boot:mk(0x2d211a), skin:mk(0xd7a47c,{roughness:0.75,normalMap:TEX.nSkin,ns:0.15,roughnessMap:TEX.rSkin}), stub:mk(0x8a6450), hair:mk(0x32210f),
    steel:mk(0x969ca4,{metalness:0.6,roughness:0.62,normalMap:TEX.nMetal,roughnessMap:TEX.rMetal,ns:0.55}), rust:mk(0x92512c,{metalness:0.35,roughness:0.8,normalMap:TEX.nMetal,ns:1.2}), scarf:mk(0xcc2a26,{rim:0xff7a6a,rimK:0.7}), tape:mk(0xa5a398), cloth:mk(0x6b7249,{map:TEX.weave,normalMap:TEX.nCloth,ns:0.9}),
    hazard:mk(0xffffff,{map:TEX.hazard,normalMap:TEX.nHazard,roughnessMap:TEX.rMetal,metalness:0.35,roughness:0.65,ns:1.0}), gold:mk(0xd9a93a,{metalness:0.7,roughness:0.35}), white:mk(0xf0ece0,{roughness:0.4}), dark:mk(0x14100e), roll:mk(0x7b4a45),
    lens:mk(0xe09a30,{metalness:0.5,roughness:0.25,emissive:0x5a2c00}), lampG:glow(0xffc27a,6), cage:mk(0x24211f,{metalness:0.7}) };
  const hips=piv(g,[0,0.98,0]);
  add(hips,RB(0.4,0.2,0.26,0.08),M.pants,[0,0.02,0]); add(hips,Te(0.2,0.2,0.07,1.12,0.8,14),M.leatherD,[0,0.11,0]); add(hips,RB(0.07,0.06,0.03,0.012),M.gold,[0,0.11,0.165]);
  add(hips,RB(0.1,0.13,0.07,0.03),M.leather,[0.2,-0.01,0.1],[0,0.3,0]); add(hips,RB(0.09,0.11,0.07,0.03),M.leather,[-0.17,-0.02,0.12],[0,-0.3,0]); add(hips,RB(0.15,0.3,0.03,0.012),M.cloth,[0,-0.13,0.15],[0.08,0,0]); add(hips,RB(0.12,0.26,0.03,0.012),M.roll,[-0.1,-0.12,-0.15],[-0.08,0,0.05]);
  add(hips,Te(0.2,0.2,0.012,1.12,0.8,24),M.stitch,[0,0.08,0]); add(hips,Te(0.2,0.2,0.012,1.12,0.8,24),M.stitch,[0,0.145,0]); for(let i=0;i<7;i++){ const a=(i-3)*0.17; add(hips,new THREE.SphereGeometry(0.009,5,4),M.dark,[Math.sin(a)*0.225,0.11,Math.cos(a)*0.175]); }
  add(hips,RB(0.05,0.075,0.02,0.008),M.gold,[0,0.11,0.172]); add(hips,RB(0.026,0.05,0.022,0.008),M.dark,[0,0.11,0.176]); add(hips,RB(0.2,0.02,0.02,0.008),M.leatherD,[0.12,0.12,0.16]);
  for(const [x,z,ry] of [[0.2,0.1,0.3],[-0.17,0.12,-0.3]]){ add(hips,RB(0.105,0.04,0.08,0.015),M.leather,[x,0.035,z+0.0],[0,ry,0]); add(hips,new THREE.SphereGeometry(0.011,5,4),M.gold,[x+Math.sin(ry)*0.045,0.02,z+0.042],[0,0,0]); add(hips,RB(0.1,0.006,0.008,0.003),M.stitch,[x,0.057,z+Math.cos(ry)*0.0+0.04],[0,ry,0]); }
  add(hips,Cp(0.04,0.1,8),M.rust,[-0.22,0.0,-0.06],[0,0,0.1]); add(hips,Tor(0.04,0.008,4,10),M.leatherD,[-0.22,0.07,-0.06],[PI/2,0,0]); add(hips,RB(0.035,0.2,0.03,0.012),M.leatherD,[0.215,-0.17,0.03]); add(hips,RB(0.05,0.07,0.04,0.015),M.steel,[0.215,-0.07,0.03]);
  for(let i=0;i<11;i++){ const a=(i/11-0.5)*PI*1.7; add(hips,RB(0.075,0.15+((i*7)%4)*0.018,0.015,0.005),i%2?M.cloth:M.roll,[Math.sin(a)*0.215,-0.1,Math.cos(a)*0.17],[0.14,a,0]); }
  const legs=[];
  for(const s of[-1,1]){ const L=limb(hips,[0.115*s,-0.04,0],0.44,0.1,0.076,M.pants); const K=piv(L,[0,-0.44,0]);
    add(K,T(0.076,0.056,0.4,9),M.pants,[0,-0.2,0]); add(K,new THREE.SphereGeometry(0.078,9,6),M.pants);
    add(K,T(0.072,0.088,0.2,10),M.boot,[0,-0.3,0]); add(K,Te(0.098,0.092,0.055,1,1,14),M.leather,[0,-0.19,0]); add(K,Tor(0.098,0.007,3,18),M.stitch,[0,-0.215,0],[PI/2,0,0]); for(let i=0;i<4;i++) add(K,RB(0.055,0.009,0.01,0.004),M.tape,[0,-0.26-i*0.032,0.082],[0,0,(i%2?0.5:-0.5)]); add(K,Tor(0.084,0.007,3,14),M.stitch,[0,-0.4,0],[PI/2,0,0]); add(K,RB(0.15,0.12,0.3,0.05),M.boot,[0,-0.44,0.06]); add(K,E(0.072,0.056,0.07,9,6),M.boot,[0,-0.43,0.2]);
    if(s>0) add(K,RB(0.14,0.13,0.06,0.03),M.steel,[0,0.0,0.075],[-0.1,0,0]); else { for(const y of[-0.08,-0.15]) add(K,Tor(0.06,0.014,4,10),M.tape,[0,y,0],[PI/2,0,0]); }
    legs.push({L,K}); }
  const chest=piv(hips,[0,0.1,0]);
  add(chest,Te(0.15,0.19,0.24,1.15,0.78,14),M.cloth,[0,0.13,0]); add(chest,E(0.235,0.215,0.165,14,9),M.leather,[0,0.37,0]);
  add(chest,plateGeo(0.25,0.25,0.012,0.014),M.steel,[0.05,0.38,0.165],[0.12,0,-0.08]); add(chest,plateGeo(0.13,0.08,0.008,0.01),M.rust,[-0.02,0.5,0.16],[0.2,0,0.15]); for(const [x,y] of[[-0.05,0.47],[0.15,0.47],[-0.05,0.29],[0.15,0.29]]) add(chest,new THREE.SphereGeometry(0.014,5,4),M.gold,[x,y,0.185]);
  add(chest,tube([[-0.2,0.56,0.08],[-0.1,0.5,0.17],[0.05,0.33,0.19],[0.17,0.15,0.17],[0.22,0.08,0.06],[0.1,0.1,-0.17],[-0.15,0.35,-0.17],[-0.21,0.55,-0.05]],0.016,40,5),M.leatherD); for(let i=0;i<5;i++) add(chest,Cp(0.016,0.05,6),M.gold,[-0.07+i*0.04,0.45-i*0.055,0.185],[0,0,0.65]); for(let i=0;i<6;i++) add(chest,new THREE.SphereGeometry(0.008,5,4),M.stitch,[-0.02+(i-2.5)*0.043*0.58,0.34+(i-2.5)*0.043*0.8*0.0+(i-2.5)*0.043*0.0,0.188]).position.set(-0.02-(i-2.5)*0.05*0.55*-1*-1+0,0.34+(i-2.5)*0.05*0.83*-1*-1,0.188); add(chest,RB(0.005,0.4,0.01,0.002),M.stitch,[0,0.36,0.178]); add(chest,Tor(0.178,0.004,3,20,PI),M.stitch,[0,0.52,0.0],[PI/2,0,0],[1,0.9,1]); for(const [x,y] of[[0.14,0.43],[-0.04,0.43],[0.14,0.25],[-0.04,0.25]]) add(chest,new THREE.SphereGeometry(0.011,6,5),M.gold,[x,y,0.186]); add(chest,Tor(0.012,0.003,3,8),M.stitch,[0.05,0.38,0.186]); add(chest,RB(0.045,0.04,0.035,0.01),M.gold,[-0.12,0.44,0.19]);
  add(chest,T(0.055,0.068,0.13,10),M.skin,[0,0.58,0]);
  add(chest,Te(0.105,0.12,0.09,1,1,16),M.scarf,[0,0.57,0.005]); add(chest,Tor(0.115,0.028,5,16),M.scarf,[0,0.545,0.0],[PI/2,0,0.0]); add(chest,E(0.04,0.05,0.035,8,6),M.scarf,[0.03,0.52,0.1]);
  // backpack + bedroll + lantern
  add(chest,RB(0.3,0.36,0.16,0.055),M.cloth,[0,0.33,-0.23]); add(chest,RB(0.28,0.13,0.18,0.05),M.leather,[0,0.5,-0.235]); add(chest,Cp(0.075,0.34,8),M.roll,[0,0.2,-0.33],[0,0,PI/2]); for(const x of[-0.1,0.1]) add(chest,Tor(0.08,0.012,4,10),M.leatherD,[x,0.2,-0.33],[0,PI/2,0]);
  add(chest,RB(0.04,0.3,0.02,0.01),M.leatherD,[0.09,0.38,-0.15]); add(chest,Cp(0.03,0.07,8),M.rust,[-0.17,0.28,-0.27],[0,0,0.0]); add(chest,RB(0.1,0.12,0.06,0.025),M.leather,[0.2,0.3,-0.24]); add(chest,RB(0.1,0.006,0.065,0.003),M.stitch,[0.2,0.345,-0.24]); for(let i=0;i<3;i++) add(chest,Tor(0.045,0.007,3,10),M.tape,[-0.17+0,0.2+i*0.0,-0.27],[0,0,0]).position.set(-0.17,0.255+i*0.03,-0.27); for(const x of[-0.09,0.09]) add(chest,RB(0.05,0.03,0.02,0.008),M.gold,[x,0.17,-0.31]); add(chest,RB(0.04,0.3,0.02,0.01),M.leatherD,[-0.09,0.38,-0.15]);
  const lamp=piv(chest,[0.2,0.5,-0.33]); add(lamp,Tor(0.025,0.007,4,8),M.cage,[0,0.1,0]); add(lamp,Cn(0.065,0.05,6),M.cage,[0,0.07,0]); add(lamp,T(0.06,0.05,0.02,6),M.cage,[0,-0.1,0]);
  nos(add(lamp,new THREE.SphereGeometry(0.045,8,6),M.lampG,[0,-0.01,0])); for(let i=0;i<4;i++){ const a=i/4*PI*2+PI/4; add(lamp,T(0.006,0.006,0.15,4),M.cage,[Math.cos(a)*0.052,-0.015,Math.sin(a)*0.052]); }
  spr(lamp,0xffb060,0.7,0.55,[0,-0.01,0]);
  // scarf tails (chain of tapered segments)
  const tails=[]; for(const [x,len] of [[0.06,6],[-0.05,5]]){ let p=piv(chest,[x,0.56,-0.12],[-0.9,0,0]); const chain=[]; for(let i=0;i<len;i++){ const w=0.13-i*0.014; add(p,RB(w,0.015,0.1,0.006),M.scarf,[0,0,-0.05]); if(i%2===0) add(p,RB(w*0.9,0.018,0.012,0.004),M.leatherD,[0,0.0,-0.09]); if(i===len-1) add(p,Cn(w*0.5,0.07,3),M.scarf,[0,0,-0.13],[-PI/2,0,0]); const n=piv(p,[0,0,-0.1],[0.1,0,0]); chain.push(p); p=n; } tails.push(chain); }
  // head
  const head=piv(chest,[0,0.62,0.01]);
  add(head,E(0.123,0.14,0.13,14,10),M.skin,[0,0.135,0]); add(head,E(0.098,0.085,0.108,12,8),M.skin,[0,0.055,0.03]); add(head,E(0.1,0.06,0.1,12,8),M.stub,[0,0.035,0.045]);
  add(head,E(0.022,0.026,0.03,6,5),M.skin,[0,0.1,0.13]); add(head,RB(0.05,0.008,0.015,0.004),M.dark,[0,0.035,0.136]);
  for(const s of[-1,1]){ add(head,E(0.027,0.019,0.014,8,5),M.white,[0.05*s,0.14,0.118]); add(head,E(0.012,0.014,0.01,6,5),M.dark,[0.05*s,0.14,0.129]); add(head,RB(0.07,0.02,0.03,0.008),M.hair,[0.05*s,0.172,0.118],[0,0,-0.22*s]); add(head,E(0.02,0.03,0.014,6,5),M.skin,[0.123*s,0.12,0.0]); }
  for(const s of[-1,1]){ add(head,E(0.034,0.022,0.03,8,6),M.skin,[0.082*s,0.098,0.098]); add(head,E(0.012,0.016,0.008,6,4),M.dark,[0.123*s,0.12,0.0],[0,0.3*s,0]); add(head,E(0.016,0.048,0.02,6,5),M.hair,[0.122*s,0.1,0.03]); add(head,E(0.02,0.012,0.02,6,4),M.stub,[0.04*s,0.06,0.118]); }
  add(head,E(0.013,0.032,0.016,6,5),M.skin,[0,0.128,0.126],[0.2,0,0]); add(head,E(0.034,0.02,0.02,8,5),M.stub,[0,0.0,0.1]); add(head,RB(0.06,0.008,0.014,0.004),M.dark,[0,0.074,0.13]); add(head,Cp(0.008,0.045,5),mk(0xa86a56,{roughness:0.5}),[0,0.083,0.128],[0,0,PI/2]); add(head,Cp(0.009,0.04,5),mk(0xb47a62,{roughness:0.45}),[0,0.064,0.127],[0,0,PI/2]); for(const s of[-1,1]){ add(head,E(0.031,0.012,0.022,10,6),M.skin,[0.05*s,0.152,0.12],[0.25,0,0]); add(head,E(0.028,0.008,0.018,10,6),M.skin,[0.05*s,0.128,0.118],[-0.2,0,0]); add(head,E(0.012,0.02,0.01,6,5),M.skin,[0.0,0.155,0.13]); }
  for(let i=0;i<4;i++) add(head,Cn(0.022,0.08,4),M.hair,[(i-1.5)*0.05,0.245,0.065],[-1.0,0,(i-1.5)*-0.25]);
  add(head,E(0.127,0.09,0.132,14,9),M.hair,[0,0.19,-0.012]); add(head,E(0.1,0.1,0.1,12,8),M.hair,[0,0.12,-0.07]);
  { const up=new THREE.Vector3(0,1,0); for(let i=0;i<34;i++){ const az=-1.25+(i%9)/8*2.5+((i/9)|0)*0.13, el=0.35+((i/9)|0)*0.32; const nx=Math.sin(az)*Math.cos(el), ny=Math.sin(el), nz=Math.cos(az)*Math.cos(el);
    const pos=[nx*0.13, 0.15+ny*0.13, -0.01+nz*0.134]; const dir=new THREE.Vector3(Math.sin(az)*0.35,-0.45-(1-el)*0.3,-1).normalize(); const L=0.12+((i*7)%5)*0.014; const msh=add(head,Cn(0.024,L,5),M.hair,pos); const n=new THREE.Vector3(nx,ny,nz); const t=dir.clone().addScaledVector(n,-dir.dot(n)).normalize(); t.addScaledVector(n,-0.25).normalize(); msh.quaternion.setFromUnitVectors(up,t); msh.position.addScaledVector(t,L*0.42).addScaledVector(n,-0.01); } } for(let i=0;i<3;i++) add(head,Cn(0.03,0.12,4),M.hair,[(i-1)*0.06,0.26,0.0],[-0.5,0,(i-1)*-0.35]);
  add(head,Tor(0.135,0.011,4,14),M.leatherD,[0,0.205,-0.005],[PI/2-0.08,0,0]);
  for(const s of[-1,1]){ add(head,T(0.04,0.04,0.025,10),M.leatherD,[0.058*s,0.255,0.1],[-0.9,0,0]); add(head,T(0.032,0.032,0.03,12),M.lens,[0.058*s,0.26,0.112],[-0.9,0,0]); add(head,Tor(0.04,0.008,4,12),M.gold,[0.058*s,0.258,0.108],[-0.9,0,0]); nos(add(head,new THREE.SphereGeometry(0.008,5,4),M.glint,[0.066*s,0.285,0.12])); nos(add(head,new THREE.SphereGeometry(0.005,5,4),M.glint,[0.05*s,0.268,0.124])); }
  // shoulders / arms
  const arms=[];
  for(const s of[-1,1]){ const A=piv(chest,[0.3*s,0.5,0]); const E1=null;
    add(A,new THREE.SphereGeometry(0.078,9,7),s<0?M.leather:M.cloth); add(A,T(0.064,0.052,0.29,9),s<0?M.leather:M.cloth,[0,-0.145,0]);
    const El=piv(A,[0,-0.29,0]); add(El,new THREE.SphereGeometry(0.054,8,6),M.skin); add(El,T(0.052,0.042,0.27,9),M.skin,[0,-0.135,0]);
    if(s<0){ add(El,T(0.06,0.05,0.17,10),M.steel,[0,-0.12,0]); add(El,Tor(0.06,0.012,4,10),M.rust,[0,-0.04,0],[PI/2,0,0]); }
    else { for(const y of[-0.07,-0.13,-0.19]) add(El,Tor(0.05,0.013,4,10),M.tape,[0,y,0],[PI/2,0,0]); }
    add(El,RB(0.075,0.07,0.058,0.026),M.leatherD,[0,-0.31,0]); add(El,Tor(0.05,0.011,4,12),M.leather,[0,-0.27,0],[PI/2,0,0]); add(El,Tor(0.046,0.008,4,12),M.stitch,[0,-0.255,0],[PI/2,0,0]);
    for(let k=0;k<4;k++){ const fx=(k-1.5)*0.018; const f1=piv(El,[fx,-0.35,0.02],[0.5,0,0]); add(f1,Cp(0.0105,0.026,5),M.leatherD,[0,-0.02,0]); const f2=piv(f1,[0,-0.045,0],[0.55,0,0]); add(f2,Cp(0.0095,0.022,5),M.leatherD,[0,-0.018,0]); add(El,new THREE.SphereGeometry(0.012,6,5),M.leather,[fx,-0.345,0.03]); }
    add(El,Cp(0.014,0.04,5),M.leatherD,[0.042*s,-0.325,0.03],[0.5,0,0.35*s]);
    if(s<0) for(const z of[-0.045,0,0.045]) add(El,new THREE.SphereGeometry(0.008,5,4),M.gold,[0.0,-0.2,0.05+z*0.0],[0,0,0]); 
    arms.push({A,E:El}); }
  // hazard pauldron (-x) and leather cap (+x)
  add(arms[0].A,Dome(0.17,1.05,0.62,1.1,12),M.hazard,[-0.03,0.04,0],[0,0,0.25]); add(arms[0].A,Tor(0.16,0.018,4,14),M.steel,[-0.03,0.045,0],[PI/2,0,0.25],[1.05,1.1,0.7]);
  for(const z of[-0.07,0.07]) add(arms[0].A,Cn(0.032,0.17,5),M.steel,[-0.08,0.14,z],[0,0,0.5]);
  add(arms[1].A,Dome(0.115,1,0.6,1.05,10),M.leather,[0.02,0.04,0],[0,0,-0.2]);
  // weapon: saw-blade pipe (in +x hand)
  const w=piv(arms[1].E,[0,-0.325,0.015],[-0.2,0.5,0]);
  add(w,T(0.03,0.03,1.12,8),M.steel,[0,0,0.36],[PI/2,0,0]); add(w,T(0.036,0.036,0.3,10),M.leatherD,[0,0,0.0],[PI/2,0,0]); for(let i=0;i<9;i++) add(w,Tor(0.038,0.008,3,12),i%2?M.tape:M.leather,[0,0,-0.13+i*0.032],[0,0,0]); add(w,T(0.05,0.05,0.03,10),M.rust,[0,0,0.17],[PI/2,0,0]); add(w,new THREE.SphereGeometry(0.05,8,6),M.rust,[0,0,-0.15]);
  const sawM=mk(0x8a9098,{metalness:0.55,roughness:0.6,normalMap:TEX.nMetal,roughnessMap:TEX.rMetal,ns:1.2}); const saw=piv(w,[0,0,0.97]); add(saw,T(0.27,0.27,0.03,18),sawM,[0,0,0]); add(saw,T(0.09,0.09,0.05,10),M.rust); add(saw,Tor(0.27,0.012,3,28),M.steel,[0,0,0],[PI/2,0,0]); add(saw,T(0.15,0.15,0.036,14),M.steel,[0,0,0]); for(let i=0;i<22;i++){ const a=i/22*PI*2; add(saw,Cn(0.034,0.1,3),i%2?sawM:M.steel,[Math.cos(a)*0.285,0,Math.sin(a)*0.285],[0,-a,-PI/2+0.35]); }
  for(let i=0;i<5;i++){ const a=i/5*PI*2+0.3; add(saw,T(0.018,0.018,0.04,5),M.dark,[Math.cos(a)*0.17,0.01,Math.sin(a)*0.17]); }
  let ph=0;
  function update(t,dt,move,rate){ ph+=dt*(rate===undefined?move*9:rate); const sw=Math.sin(ph)*0.8*move;
    legs[0].L.rotation.x=sw; legs[1].L.rotation.x=-sw;
    legs[0].K.rotation.x=Math.max(0,-Math.sin(ph+0.6))*1.0*move+0.05; legs[1].K.rotation.x=Math.max(0,Math.sin(ph+0.6))*1.0*move+0.05;
    const br=Math.sin(t*2.2); hips.position.y=0.98+Math.abs(Math.cos(ph))*0.055*move+br*0.006;
    chest.rotation.x=0.14*move+br*0.012; chest.rotation.y=-Math.sin(ph)*0.14*move; chest.scale.set(1.1+br*0.012,1+br*0.016,1.05+br*0.012);
    arms[0].A.rotation.x=-sw*0.9-0.08+br*0.02; arms[0].E.rotation.x=-0.25-Math.max(0,sw)*0.4; arms[0].A.rotation.z=-0.08-br*0.015;
    arms[1].A.rotation.x=-0.35+sw*0.2; arms[1].E.rotation.x=-0.62; arms[1].A.rotation.z=0.1+br*0.012;
    head.rotation.x=-0.08*move+br*0.01; head.rotation.y=Math.sin(t*0.7)*0.28*(1-move); saw.rotation.y=t*(1.5+move*5);
    for(const [k,ch] of tails.entries()) ch.forEach((p,i)=>{ p.rotation.x=(i?0.05:-0.9)+(i?1:0)*(0.15+move*0.45)*0+Math.sin(t*(5+k)+i*0.9)*0.1*(0.4+move)+(i?0:move*0.55); p.rotation.y=Math.sin(t*2.5+i*0.7+k)*0.12*(i+0.5); }); }
  bakeAO(g,2.0);
  return {group:g,update,lamp,radius:0.4,arms,chest,head,hips,legs,weapon:w,saw};
}

// ================= WICK (companion hound) =================
export function makeCompanion(){
  const g=new THREE.Group(); blob(g,0.45);
  const mk=(c,o)=>cmat(c,{rim:0x6ff0ff,rimK:0.9,...o});
  const fur=mk(0x363a4a,{normalMap:TEX.nFur,ns:1.2,roughness:0.9}), furL=mk(0x5a6078,{normalMap:TEX.nFur,ns:1.2,roughness:0.9}), dark=mk(0x181a22), eye=glow(0x9ffcff,5), flame=glow(0x4fe6ff,3.5,{fog:false}), core=glow(0xeaffff,6,{fog:false}), collar=mk(0xb02a2a,{rim:0xff7a6a}), gold=mk(0xe0b040,{metalness:0.7});
  const hl=glow(0xffffff,9), fur2=mk(0x454a5e), pink=mk(0x6a5a64);
  const body=piv(g,[0,0.42,0]);
  const bodyM=add(body,new THREE.CapsuleGeometry(0.13,0.3,6,14).rotateX(PI/2),fur,[0,0,-0.02]); const chestM=add(body,E(0.16,0.17,0.18,14,10),fur,[0,0.015,0.14]); shells(bodyM,4,0.035,0x3a3f52); shells(chestM,4,0.04,0x50566e); add(body,E(0.12,0.1,0.2,10,7),furL,[0,-0.08,0.1]);
  add(body,E(0.14,0.13,0.1,10,7),furL,[0,0.04,0.26]); for(let i=0;i<4;i++) add(body,Cn(0.04,0.13,4),furL,[0,0.14-i*0.005,0.2-i*0.12],[-0.5-i*0.1,0,0]);
  for(let i=0;i<7;i++){ const a=(i-3)*0.36; add(body,Cn(0.032,0.12,4),i%2?furL:fur2,[Math.sin(a)*0.12,-0.04-Math.abs(i-3)*0.012,0.34-Math.abs(i-3)*0.02],[0.9,a*0.6,0]); }
  for(let i=0;i<6;i++) add(body,Cn(0.03,0.1,4),furL,[(i%2?1:-1)*0.14,0.03+((i/2)|0)*0.05,0.04-((i/2)|0)*0.1],[0.2,0,(i%2?-1:1)*1.0]);
  const head=piv(body,[0,0.1,0.34]);
  const headM=add(head,E(0.115,0.105,0.115,14,10),fur,[0,0.03,0.02]); shells(headM,3,0.022,0x3a3f52); add(head,E(0.06,0.052,0.095,10,7),furL,[0,-0.01,0.12]); add(head,E(0.026,0.02,0.02,6,5),dark,[0,0.005,0.205]); add(head,E(0.05,0.022,0.07,8,5),dark,[0,-0.05,0.1]);
  add(head,Tor(0.095,0.017,5,18),collar,[0,-0.06,-0.04],[PI/2-0.5,0,0]); for(let i=0;i<6;i++){ const a=(i-2.5)*0.4; add(head,new THREE.SphereGeometry(0.009,5,4),gold,[Math.sin(a)*0.095,-0.075+Math.cos(a)*0.0-0.02*Math.cos(a)*0,0.0+Math.cos(a)*0.095*-0.7+0.0],[0,0,0]); }
  add(head,Tor(0.014,0.004,3,8),gold,[0,-0.115,0.0],[0,0,0]); add(head,T(0.03,0.03,0.008,14),gold,[0,-0.15,0.0],[PI/2,0,0]); nos(add(head,T(0.012,0.012,0.01,8),glow(0x6ff0ff,4),[0,-0.15,0.006],[PI/2,0,0]));
  for(const s of[-1,1]){ for(let k=0;k<3;k++) add(head,Cn(0.026,0.09,4),furL,[0.1*s,-0.02-k*0.025,0.04-k*0.05],[0.4,0,(0.9+k*0.2)*-s]); }
  const ears=[]; for(const s of[-1,1]){ const e=piv(head,[0.075*s,0.12,-0.01],[-0.15,0,-0.35*s]); add(e,Cn(0.07,0.29,5),fur,[0,0.13,0]); add(e,Cn(0.04,0.2,4),furL,[0,0.11,0.02]); ears.push(e);
    nos(add(head,E(0.026,0.022,0.014,8,5),eye,[0.055*s,0.05,0.1])); nos(add(head,new THREE.SphereGeometry(0.007,5,4),hl,[0.06*s,0.058,0.108])); add(head,RB(0.05,0.008,0.012,0.003),dark,[0.055*s,0.082,0.1],[0,0,-0.25*s]); }
  const legs=[];
  for(const [x,z,hind] of [[-0.09,0.19,0],[0.09,0.19,0],[-0.09,-0.2,1],[0.09,-0.2,1]]){ const L=limb(body,[x,-0.05,z],0.31,hind?0.05:0.045,0.03,dark,true);
    if(hind) add(body,E(0.075,0.11,0.1,8,6),fur,[x*1.15,-0.02,z]); add(L,E(0.046,0.03,0.07,10,7),fur,[0,-0.31,0.02]); for(let k=-1;k<=1;k++){ add(L,E(0.014,0.012,0.022,6,5),furL,[0.026*k,-0.315,0.075-Math.abs(k)*0.012]); add(L,Cn(0.005,0.02,3),dark,[0.026*k,-0.318,0.1-Math.abs(k)*0.012],[PI/2,0,0]); } legs.push(L); }
  const tail=piv(body,[0,0.05,-0.28],[1.0,0,0]); add(tail,T(0.04,0.032,0.16,7),fur,[0,0,-0.07],[PI/2,0,0]);
  const t2=piv(tail,[0,0,-0.15],[0.55,0,0]); add(t2,T(0.032,0.026,0.15,7),furL,[0,0,-0.07],[PI/2,0,0]);
  const fl=piv(t2,[0,0,-0.17],[-1.55,0,0]); const mid=glow(0x9ff8ff,4.5,{fog:false}); const tongues=[]; for(let i=0;i<5;i++){ const a=i/5*PI*2; const tg=piv(fl,[Math.cos(a)*0.045,0.03,Math.sin(a)*0.045],[Math.sin(a)*0.35,0,-Math.cos(a)*0.35]); nos(add(tg,Cn(0.045,0.2+(i%2)*0.1,5),i%2?mid:flame,[0,0.1,0])); tongues.push(tg); }
  for(let i=0;i<4;i++) add(t2,Cn(0.028,0.1,4),furL,[0.0,0.0,-0.05-i*0.03],[PI/2+0.3,0,(i-1.5)*0.5]); nos(add(fl,Cn(0.085,0.32,6),flame,[0,0.12,0])); nos(add(fl,Cn(0.05,0.2,6),core,[0,0.08,0])); nos(add(fl,new THREE.SphereGeometry(0.05,8,6),core,[0,0,0])); nos(add(fl,new THREE.SphereGeometry(0.03,8,6),glow(0xffa040,6,{fog:false}),[0,0.02,0])); spr(fl,0x5fefff,0.8,0.6,[0,0.1,0]); spr(fl,0xff8a30,0.25,0.7,[0,0.03,0]);
  let ph=0;
  function update(t,dt,move){ ph+=dt*(3+move*14); const a=Math.sin(ph)*(0.75*move+0.03);
    legs[0].rotation.x=a; legs[3].rotation.x=a; legs[1].rotation.x=-a; legs[2].rotation.x=-a;
    body.position.y=0.42+Math.abs(Math.sin(ph))*0.045*move+Math.sin(t*2.6)*0.008; body.rotation.x=Math.sin(ph*2)*0.03*move;
    tail.rotation.y=Math.sin(t*(4+move*4))*0.5; tail.rotation.x=1.0-move*0.35; ears[0].rotation.x=-0.15+(Math.sin(t*1.3)>0.95?-0.5:0); ears[1].rotation.x=-0.15+Math.sin(t*2)*0.06;
    fl.scale.set(1,0.85+Math.sin(t*19)*0.15+Math.sin(t*7)*0.1,1); tongues.forEach((tg,i)=>{ tg.scale.y=0.8+Math.sin(t*(14+i*3)+i)*0.25; tg.rotation.z+= (Math.sin(t*9+i)*0.02); }); head.rotation.y=Math.sin(t*0.9)*0.35*(1-move); head.rotation.x=Math.sin(t*1.7)*0.05; }
  bakeAO(g,0.8);
  return {group:g,update,radius:0.3,head,body,ears,legs,tail,t2,fl};
}

// ================= GHOUL =================
export function makeGhoul(){
  const g=new THREE.Group(); blob(g,0.65);
  const mk=(c,o)=>cmat(c,{rim:0xc4d8c0,rimK:1.15,...o});
  const skin=mk(0x949a8c,{map:TEX.aSkin,normalMap:TEX.nSkin,ns:1.1,roughnessMap:TEX.rSkin,roughness:0.75,emissive:0x1c0a06}), skinD=mk(0x6e7468,{map:TEX.aSkin,normalMap:TEX.nSkin,ns:1.1,roughnessMap:TEX.rSkin,roughness:0.75,emissive:0x140704}), rag=mk(0x4a3a2f,{normalMap:TEX.nCloth,ns:1.3}), bone=mk(0xe2d8bc,{roughness:0.6}), eye=glow(0xe4ff5a,6), mouth=mk(0x2e0d0f,{rimK:0.2}), dark=mk(0x20261c);
  const sin=mk(0x7a6a62,{rimK:0.4,roughness:0.4}), wrap=mk(0x6a5a46,{map:TEX.weave,normalMap:TEX.nCloth,ns:1.2}); const hips=piv(g,[0,0.86,0]); add(hips,E(0.19,0.13,0.15,12,8),rag); add(hips,Tor(0.17,0.02,4,14),wrap,[0,0.0,0],[PI/2,0,0],[1.1,1,0.85]); for(let i=0;i<5;i++) add(hips,RB(0.05,0.2+i%3*0.05,0.012,0.004),wrap,[-0.14+i*0.07,-0.2,0.13],[0.1,0,(i-2)*0.1]); for(const [x,l] of [[-0.1,0.34],[0,0.4],[0.1,0.3]]) add(hips,RB(0.09,l,0.025,0.01),rag,[x,-0.14-l/2+0.1,0.13],[0.1,0,x*2]);
  const legs=[]; for(const s of[-1,1]){ const L=limb(hips,[0.11*s,-0.04,0],0.4,0.082,0.058,skin,true,[-0.5,0,0.04*s]); const K=piv(L,[0,-0.4,0],[0.95,0,0]); add(K,T(0.058,0.036,0.42,12),skinD,[0,-0.21,0]); for(const k of[-1,0,1]) add(K,Cp(0.006,0.34,4),sin,[0.03*k,-0.2,0.04]); for(const y of[-0.12,-0.3]) { add(K,Tor(0.05-y*-0.03,0.011,4,10),wrap,[0,y,0],[PI/2,0,0]); add(K,RB(0.02,0.1,0.01,0.004),wrap,[0.045,y-0.05,0.02],[0,0,0.2]); } add(K,new THREE.SphereGeometry(0.058,8,6),skinD);
    const F=piv(K,[0,-0.42,0],[-0.45,0,0]); add(F,E(0.06,0.04,0.12,8,6),skinD,[0,-0.02,0.06]); for(let c=-1;c<=1;c++) add(F,Cn(0.014,0.09,4),bone,[0.035*c,-0.01,0.18],[PI/2,0,0]); legs.push(L); }
  const spine=piv(hips,[0,0.07,0],[0.85,0,0]);
  add(spine,E(0.2,0.3,0.14,14,10),skin,[0,0.3,0]); for(const s of[-1,1]) for(let i=0;i<3;i++) add(spine,Cp(0.008,0.22,4),sin,[0.07*s,0.26+i*0.02,0.12],[0,0,(0.15+i*0.08)*s]); add(spine,Cp(0.011,0.2,4),sin,[0,0.35,0.125]); add(spine,E(0.16,0.14,0.13,10,7),skinD,[0,0.08,0.01]);
  for(let i=0;i<5;i++) add(spine,RB(0.27-i*0.012,0.022,0.035,0.01),bone,[0,0.16+i*0.075,0.12],[0,0,(i%2?0.05:-0.05)]);
  for(let i=0;i<6;i++) add(spine,Cn(0.032-i*0.002,0.1,4),bone,[0,0.1+i*0.08,-0.14],[-PI/2,0,0]);
  const neck=piv(spine,[0,0.58,0.02],[-0.4,0,0]); add(neck,T(0.05,0.065,0.12,10),skin,[0,0.04,0]); for(const s of[-1,1]) add(neck,Cp(0.011,0.12,4),sin,[0.03*s,0.04,0.035],[0.2,0,0.3*s]);
  const head=piv(neck,[0,0.1,0.02],[-0.55,0,0]);
  add(head,E(0.115,0.125,0.125,12,9),skinD,[0,0.1,0.02]); add(head,RB(0.2,0.04,0.06,0.015),skin,[0,0.17,0.1],[0.25,0,0]);
  for(const s of[-1,1]){ add(head,E(0.036,0.032,0.03,8,6),dark,[0.055*s,0.12,0.115]); nos(add(head,new THREE.SphereGeometry(0.021,7,5),eye,[0.055*s,0.12,0.128])); add(head,E(0.025,0.03,0.015,6,5),skin,[0.115*s,0.1,0.0]); }
  add(head,E(0.02,0.03,0.02,6,5),dark,[0,0.07,0.14]);
  add(head,E(0.085,0.04,0.09,10,6),mouth,[0,0.0,0.09]);
  const jaw=piv(head,[0,0.015,0.02]); add(jaw,E(0.085,0.04,0.1,10,6),skin,[0,-0.025,0.07]); for(let i=0;i<8;i++) add(jaw,Cn(0.009+(i%3)*0.003,0.04+(i%3)*0.018,3),bone,[(i-3.5)*0.0215,0.0,0.12+Math.abs(i-3.5)*-0.006],[0.1*(i%2?1:-1),0,(i-3.5)*0.08]); for(let i=0;i<8;i++) add(head,Cn(0.009+(i%2)*0.003,0.04+((i+1)%3)*0.016,3),bone,[(i-3.5)*0.0215,0.02,0.135+Math.abs(i-3.5)*-0.006],[PI+0.1*(i%2?1:-1),0,(i-3.5)*0.08]);
  const arms=[]; for(const s of[-1,1]){ const A=limb(spine,[0.24*s,0.5,0],0.46,0.058,0.044,skin,true,[-0.75,0,0.12*s]); const El=piv(A,[0,-0.46,0],[-0.3,0,0]); add(El,T(0.044,0.034,0.5,12),skinD,[0,-0.25,0]); for(const k of[-1,0,1]) add(El,Cp(0.0065,0.4,4),sin,[0.028*k,-0.25,0.033],[0,0,k*0.04]); add(El,Tor(0.04,0.01,4,10),wrap,[0,-0.12,0],[PI/2,0,0]); add(El,RB(0.02,0.14,0.01,0.004),wrap,[0.035,-0.2,0.02],[0,0,0.15]); add(El,new THREE.SphereGeometry(0.046,8,6),skinD);
    add(El,E(0.045,0.06,0.03,10,7),skin,[0,-0.54,0]); for(let k=-1.5;k<=1.5;k++) add(El,new THREE.SphereGeometry(0.0125,6,5),bone,[0.026*k,-0.585,0.02]); for(let c=-1;c<=1;c++) add(El,Cn(0.013,0.15,4),bone,[0.03*c,-0.64,0.01],[PI+0.2,0,0]); add(El,Cn(0.013,0.1,4),bone,[0.06*s,-0.58,0.02],[PI+0.2,0,-0.5*s]); arms.push({A,E:El}); }
  function update(t){ const b=Math.sin(t*1.7); spine.rotation.x=0.85+b*0.04; arms[0].A.rotation.x=-0.75+Math.sin(t*1.7)*0.1; arms[1].A.rotation.x=-0.75+Math.sin(t*1.7+0.8)*0.1; arms[0].E.rotation.x=-0.3+Math.sin(t*0.9)*0.1;
    head.rotation.z=Math.sin(t*0.8)>0.9?Math.sin(t*40)*0.14:0; jaw.rotation.x=0.18+Math.sin(t*2.3)*0.12; hips.position.x=Math.sin(t*0.9)*0.025; neck.rotation.y=Math.sin(t*0.6)*0.25; }
  bakeAO(g,1.6);
  return {group:g,update,radius:0.5,legs,head,neck,spine,arms,hips};
}

// ================= SKITTERER =================
export function makeSkitter(){
  const g=new THREE.Group(); blob(g,1.1,0.5);
  const mk=(c,o)=>cmat(c,{rim:0xff6a9a,rimK:1.1,roughness:0.45,...o});
  const chit=mk(0x3a2430,{physical:true,clearcoat:1,clearcoatRoughness:0.12,roughness:0.35,normalMap:TEX.nChitin,ns:1.0}), chitL=mk(0x6e4a5c,{physical:true,clearcoat:1,clearcoatRoughness:0.15,roughness:0.3,normalMap:TEX.nChitin,ns:1.2}), bone=mk(0xe6dabb), eye=glow(0xff3a3a,7), leg=mk(0x321f2b), legL=mk(0x5c3a4c);
  const segs=[], legs=[]; const N=5;
  for(let i=0;i<N;i++){ const s=1-Math.abs(i-1.4)*0.1; const S=piv(g,[0,0.42,0.5-i*0.36]);
    add(S,E(0.27*s,0.17*s,0.22,16,10),chit); add(S,E(0.2*s,0.07,0.17,12,8),chitL,[0,0.1*s,0]); for(let k=0;k<3;k++) add(S,Tor(0.205*s,0.011,4,14,PI),chitL,[0,0.0,0.1-k*0.1],[0,0,0],[1,0.85,1]); add(S,Tor(0.268*s,0.014,4,16,PI),bone,[0,0.0,0.19],[0,0,0],[1,0.62,1]); for(const sd of[-1,1]) add(S,E(0.07*s,0.09*s,0.2,8,6),chitL,[0.25*s*sd,-0.02,0]); add(S,Cn(0.045,0.22*s,5),bone,[0,0.2*s,-0.03],[-0.45,0,0]);
    for(const side of[-1,1]){ const Lw=piv(S,[0.2*s*side,-0.02,0]); const up=piv(Lw,[0,0,0],[0,0,side*(PI/2+0.5)]); add(up,T(0.042,0.032,0.5,10),leg,[0,-0.25,0]); for(let h=0;h<2;h++) add(up,Cn(0.012,0.07,3),bone,[0,-0.15-h*0.18,0.03],[0.6,0,0]); add(up,new THREE.SphereGeometry(0.048,7,5),legL);
      const kn=piv(up,[0,-0.5,0],[0,0,-side*1.72]); add(kn,T(0.032,0.016,0.68,10),leg,[0,-0.34,0]); for(let h=0;h<5;h++) add(kn,Cn(0.009,0.06-h*0.006,3),bone,[side*0.0,-0.12-h*0.12,0.025],[0.7,0,0]); for(let h=0;h<5;h++) add(kn,Cn(0.007,0.045,3),legL,[0,-0.15-h*0.12,-0.025],[-0.7,0,0]); add(kn,new THREE.SphereGeometry(0.04,7,5),legL); add(kn,Cn(0.018,0.1,4),bone,[0,-0.7,0],[PI,0,0]); legs.push({Lw,i,side}); }
    segs.push(S); }
  const sacM=new THREE.MeshStandardMaterial({color:0x9acc40,emissive:0x7acc20,emissiveIntensity:1.6,transparent:true,opacity:0.78,roughness:0.15,depthWrite:false}); for(const [si,x,y] of [[2,0.17,0.04],[3,-0.16,0.05],[4,0.12,0.03],[1,-0.14,0.0]]){ const S=segs[si]; add(S,E(0.08,0.07,0.09,12,8),sacM,[x,y+0.02,-0.02]).castShadow=false; nos(add(S,new THREE.SphereGeometry(0.035,8,6),glow(0xe8ff80,4),[x,y+0.02,-0.02])); spr(S,0xb8ff40,0.32,0.5,[x,y+0.02,-0.02]); }
  const H=piv(g,[0,0.42,0.86]); add(H,E(0.2,0.15,0.19,12,8),chitL,[0,0,0.02]); add(H,E(0.15,0.08,0.12,10,6),chit,[0,0.07,-0.04]);
  const mand=[]; for(const s of[-1,1]){ const pal=piv(H,[0.13*s,-0.05,0.15]); add(pal,Cn(0.028,0.2,5),chitL,[0,0,0.08],[PI/2,0,0.2*s]); add(pal,new THREE.SphereGeometry(0.03,6,5),chit); const m=piv(H,[0.07*s,-0.04,0.17],[0,0,0]); add(m,Cn(0.04,0.3,6),bone,[0,0,0.12],[PI/2,0,0]); add(m,Cn(0.03,0.16,5),bone,[-0.04*s,-0.01,0.3],[PI/2,0,-0.7*s]); mand.push(m); }
  for(let k=0;k<8;k++) nos(add(H,new THREE.SphereGeometry(k<2?0.042:0.022+(k%2)*0.007,8,6),eye,[((k%4)-1.5)*0.058,0.065+(k>3?0.05:0)-(k<2?-0.02:0),0.165+(k>3?-0.02:0)])); spr(H,0xff3030,0.5,0.45,[0,0.07,0.2]);
  let tp=piv(segs[N-1],[0,0.02,-0.2],[-0.5,0,0]); const tailC=[]; for(let i=0;i<3;i++){ add(tp,T(0.07-i*0.015,0.055-i*0.015,0.2,8),chit,[0,0,-0.1],[PI/2,0,0]); add(tp,new THREE.SphereGeometry(0.06-i*0.015,7,5),chitL,[0,0,-0.2]); const n=piv(tp,[0,0,-0.2],[0.4,0,0]); tailC.push(tp); tp=n; }
  add(tp,Cn(0.05,0.28,5),bone,[0,0,-0.14],[-PI/2,0,0]);
  function update(t){ segs.forEach((S,i)=>{ S.position.x=Math.sin(t*5+i*0.9)*0.05; S.position.y=0.42+Math.sin(t*6+i*1.2)*0.02; });
    H.position.x=Math.sin(t*5-0.9)*0.05; H.rotation.y=Math.sin(t*2)*0.2; mand.forEach((m,i)=>m.rotation.y=(i?-1:1)*(0.15+Math.sin(t*3+i*3)*0.2));
    for(const l of legs) { l.Lw.rotation.y=Math.sin(t*12+l.i*1.3+(l.side>0?0:PI))*0.3; l.Lw.position.y=-0.02+Math.max(0,Math.sin(t*12+l.i*1.3+(l.side>0?0:PI)))*0.03; }
    tailC.forEach((p,i)=>p.rotation.x=(i?0.4:-0.5)+Math.sin(t*3+i)*0.1); }
  bakeAO(g,0.9);
  return {group:g,update,radius:0.9,H,segs};
}

// ================= BRUTE =================
export function makeBrute(){
  const g=new THREE.Group(); blob(g,1.2);
  const mk=(c,o)=>cmat(c,{rim:0xffa070,rimK:0.9,...o});
  const skin=mk(0x9a7261,{roughness:0.85}), skinD=mk(0x6a4c40), armor=mk(0x8d8981,{metalness:0.6,roughness:0.6,normalMap:TEX.nMetal,roughnessMap:TEX.rWear,ns:0.45}), armorD=mk(0x5c5750,{metalness:0.6,roughness:0.62,normalMap:TEX.nMetal,roughnessMap:TEX.rWear,ns:0.45}), mail=mk(0x8f9092,{map:TEX.aChain,normalMap:TEX.nChain,ns:1.4,metalness:0.75,roughness:0.45}), rust=mk(0x7a4226,{metalness:0.3,flat:true}), steel=mk(0xc3c8cd,{metalness:0.7,roughness:0.3,flat:true}), leather=mk(0x46301f,{map:TEX.aLeather,normalMap:TEX.nLeather,ns:1}), eye=glow(0xff2a10,8), dark=mk(0x1a1513), wrapM=mk(0xa59a82,{map:TEX.weave});
  const hips=piv(g,[0,1.15,0]); add(hips,RB(0.86,0.34,0.56,0.12),leather,[0,0.0,0]); add(hips,RB(0.5,0.55,0.07,0.03),rust,[0,-0.32,0.3]); add(hips,RB(0.3,0.5,0.06,0.03),armorD,[-0.34,-0.3,0.26],[0,0.1,0.05]);
  const legs=[]; for(const s of[-1,1]){ const L=limb(hips,[0.27*s,-0.1,0],0.55,0.19,0.14,skinD,true); const K=piv(L,[0,-0.55,0]); add(K,T(0.14,0.11,0.5,9),skinD,[0,-0.25,0]); add(K,T(0.17,0.14,0.45,8),armor,[0,-0.3,0]); add(K,RB(0.3,0.22,0.1,0.06),armorD,[0,0.0,0.12]); add(K,Tor(0.16,0.03,4,10),steel,[0,-0.1,0],[PI/2,0,0]);
    add(K,RB(0.34,0.2,0.5,0.09),leather,[0,-0.5,0.08]); add(K,E(0.15,0.1,0.14,9,6),armor,[0,-0.47,0.28]); legs.push({L,K}); }
  const torso=piv(hips,[0,0.12,0]);
  add(torso,E(0.47,0.43,0.35,18,12),mail,[0,0.3,0.0]); add(torso,Tor(0.44,0.03,4,24),armorD,[0,0.02,0.0],[PI/2,0,0],[1,0.78,1]); add(torso,Te(0.4,0.48,0.3,1.1,0.8,12),skin,[0,0.1,0.03]); add(torso,plateGeo(0.78,0.5,0.05,0.04),armor,[0,0.86,0.36],[0.1,0,0]); for(let k=0;k<3;k++){ add(torso,new THREE.CylinderGeometry(0.5-k*0.02,0.52-k*0.02,0.13,20,1,true,-1.15,2.3),armorD,[0,0.6-k*0.1,0.05],[0.12,0,0]).material.side=THREE.DoubleSide; for(let q=0;q<7;q++){ const a=-1.0+q*0.333; add(torso,new THREE.SphereGeometry(0.018,6,5),steel,[Math.sin(a)*(0.53-k*0.02),0.55-k*0.1,Math.cos(a)*(0.53-k*0.02)*0.98+0.05]); } } add(torso,E(0.52,0.4,0.36,12,8),armorD,[0,0.9,-0.06]);
  for(let i=0;i<0;i++) add(torso,RB(0.78-i*0.04,0.1,0.25,0.04),armorD,[0,0.4+i*0.0-0.0+0.0,0.25-0.0],[0.1,0,0]).position.y=0.5-i*0.0+(-i*0.12);
  for(const [x,y] of[[-0.28,0.95],[0.28,0.95],[-0.28,0.68],[0.28,0.68]]) add(torso,new THREE.SphereGeometry(0.035,6,5),steel,[x,y,0.34]);
  add(torso,RB(0.3,0.28,0.05,0.02),rust,[0.22,0.55,0.34],[0,0,0.2]); add(torso,Tor(0.3,0.04,5,20),leather,[0,0.12,0.04],[PI/2,0,0],[1.4,1,1]); add(torso,Tor(0.36,0.035,5,24),leather,[0,0.34,0.02],[PI/2,0,0],[1.28,1,0.95]); add(torso,RB(0.1,0.5,0.03,0.012),leather,[0,0.25,0.31],[0.12,0,0]); add(torso,RB(0.08,0.09,0.04,0.015),steel,[0,0.32,0.335]); add(torso,tube([[-0.62,1.05,0.1],[-0.35,0.95,0.42],[0.0,0.62,0.5],[0.35,0.3,0.42],[0.5,0.15,0.1],[0.3,0.3,-0.38],[-0.3,0.75,-0.4],[-0.62,1.05,0.1]],0.035,48,6),leather); for(let i=0;i<4;i++) add(torso,RB(0.06,0.05,0.03,0.01),steel,[-0.3+i*0.2,0.92-i*0.21,0.5-Math.abs(i-1.5)*0.03],[0,0,-0.8]);
  for(const s of[-1,1]){ add(torso,Dome(0.4,1.1,0.7,1.15,12),armor,[0.7*s,1.12,0],[0,0,-0.25*s]); add(torso,Dome(0.3,1.1,0.6,1.1,10),armorD,[0.72*s,1.3,0],[0,0,-0.25*s]); for(const z of[-0.18,0,0.18]) add(torso,Cn(0.07,0.32,5),steel,[0.86*s,1.55,z],[0,0,-0.5*s]); }
  const head=piv(torso,[0,1.28,0.1]); add(head,T(0.07,0.07,0.2,8),skin,[0,0,0]); add(head,T(0.26,0.3,0.46,12),armor,[0,0.25,0]); add(head,Dome(0.26,1,0.8,1,12),armor,[0,0.48,0]); add(head,Tor(0.3,0.025,5,20),rust,[0,0.05,0],[PI/2,0,0]);
  for(let i=0;i<12;i++){ const a=i/12*PI*2; add(head,new THREE.SphereGeometry(0.022,6,5),steel,[Math.sin(a)*0.3,0.05,Math.cos(a)*0.3]); add(head,new THREE.SphereGeometry(0.02,6,5),steel,[Math.sin(a)*0.268,0.46,Math.cos(a)*0.268]); }
  for(const [x,y,z,r] of [[0.15,0.2,0.24,0.06],[-0.17,0.32,0.22,0.05],[0.2,0.38,0.18,0.045],[-0.12,0.14,0.27,0.04],[-0.22,0.2,0.16,0.04]]) add(head,E(r,r*0.8,0.014,8,6),armorD,[x,y,z],[0,Math.atan2(x,z),0]);
  for(const a of[0.8,2.3,-0.8,-2.3]) add(head,RB(0.026,0.46,0.022,0.008),armorD,[Math.sin(a)*0.275,0.25,Math.cos(a)*0.275],[0,a,0]);
  add(head,RB(0.06,0.05,0.5,0.02),steel,[0,0.63,0.0]); spr(head,0xff3010,0.6,0.55,[0,0.28,0.3]); add(head,Tor(0.265,0.025,4,14),rust,[0,0.46,0],[PI/2,0,0]);
  nos(add(head,RB(0.38,0.05,0.04,0.015),eye,[0,0.28,0.265])); add(head,RB(0.07,0.3,0.05,0.02),steel,[0,0.22,0.28]); add(head,RB(0.3,0.06,0.04,0.02),dark,[0,0.1,0.28]); for(const s of[-1,1]) add(head,Cn(0.06,0.4,5),steel,[0.27*s,0.5,0],[0,0,-0.9*s]);
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.74*s,1.02,0],0.6,0.17,0.135,skin,true,[0,0,0.12*s]); for(let k=0;k<3;k++){ add(A,new THREE.CylinderGeometry(0.2-k*0.008,0.215-k*0.008,0.13,16,1,true,-2.0,4.0),armor,[0,-0.06-k*0.1,0],[0,s>0?PI/2:-PI/2,0]).material.side=THREE.DoubleSide; add(A,new THREE.SphereGeometry(0.016,5,4),steel,[0.0,-0.1-k*0.1,0.205]); } const El=piv(A,[0,-0.6,0],[-0.45,0,0]); add(El,T(0.135,0.11,0.52,12),armorD,[0,-0.25,0]); add(El,T(0.15,0.13,0.3,12),armor,[0,-0.2,0]); for(let k=0;k<7;k++) add(El,Tor(0.118-k*0.002,0.024,4,14),k%2?wrapM:leather,[0,-0.38-k*0.03,0],[PI/2,0,0]); add(El,RB(0.04,0.18,0.012,0.005),wrapM,[0.1,-0.5,0.04],[0,0,-0.15]); add(El,Tor(0.15,0.025,4,10),steel,[0,-0.06,0],[PI/2,0,0]); add(El,E(0.15,0.15,0.14,9,7),skin,[0,-0.62,0]); for(let k=0;k<4;k++) add(El,E(0.03,0.045,0.04,5,4),skinD,[(k-1.5)*0.065,-0.72,0.08]);
    arms.push({A,E:El}); }
  const W=piv(arms[1].E,[0,-0.64,0.05],[0.55,0,0]); add(W,T(0.045,0.045,0.7,8),leather,[0,0,0.1],[PI/2,0,0]); add(W,RB(0.07,0.66,1.35,0.025),steel,[0,-0.3,0.95]); add(W,RB(0.09,0.09,1.35,0.03),new THREE.MeshStandardMaterial({color:0xe2e6ea,metalness:0.8,roughness:0.2,flatShading:true}),[0,-0.64,0.95]); add(W,RB(0.1,0.16,0.14,0.03),dark,[0,-0.1,1.4]); for(let i=0;i<4;i++) add(W,new THREE.SphereGeometry(0.025,5,4),dark,[0,-0.28+(i%2)*0.2,0.5+i*0.25]); for(const [z,d] of [[0.5,0.07],[0.85,0.1],[1.1,0.06],[1.4,0.09]]) add(W,RB(0.11,0.1,d,0.02),dark,[0,-0.65,z]); for(const sd of[-1,1]) { add(W,E(0.006,0.14,0.28,6,5),rust,[0.037*sd,-0.35,0.8]); add(W,RB(0.012,0.5,0.03,0.005),armorD,[0.037*sd,-0.28,1.35]); }
  add(arms[0].E,Tor(0.17,0.045,5,10),steel,[0,-0.5,0],[PI/2,0,0]); const ch=[]; for(let i=0;i<9;i++){ const l=add(arms[0].E,Tor(0.052,0.017,5,12),steel,[0,-0.7-i*0.105,0.0],[0,i%2?PI/2:0,0],[0.85,1.45,1]); ch.push(l); } add(arms[0].E,new THREE.SphereGeometry(0.1,8,6),dark,[0,-1.7,0]); for(let i=0;i<6;i++){ const a=i/6*PI*2; add(arms[0].E,Cn(0.03,0.1,4),steel,[Math.cos(a)*0.1,-1.7,Math.sin(a)*0.1],[Math.sin(a)*1.4,0,-Math.cos(a)*1.4]); }
  function update(t){ const b=Math.sin(t*1.2); torso.position.y=0.12+b*0.03; torso.rotation.z=Math.sin(t*0.6)*0.03; torso.scale.set(1+b*0.012,1+b*0.012,1+b*0.012); arms[1].A.rotation.x=b*0.05; arms[0].A.rotation.x=Math.sin(t*1.2+1)*0.05; head.rotation.y=Math.sin(t*0.5)*0.3; head.rotation.x=0.05+b*0.03; ch.forEach((l,i)=>l.position.z=Math.sin(t*1.5+i*0.5)*0.01*i); }
  bakeAO(g,3.0);
  return {group:g,update,radius:0.95,legs,head,torso,arms};
}

// ================= BOSS (the Warden) =================
export function makeBoss(){
  const g=new THREE.Group();
  const mk=(c,o)=>cmat(c,{rim:0xff6a34,rimK:1.9,roughness:0.9,...o});
  const d1=mk(0x241a16,{normalMap:TEX.nMetal,ns:1.2,roughnessMap:TEX.rMetal,metalness:0.3}), d2=mk(0x362822,{normalMap:TEX.nLeather,ns:1.2}), d3=mk(0x4a382f,{metalness:0.5,roughness:0.55,normalMap:TEX.nRune,ns:1.4,emissiveMap:TEX.eRune,emissive:0xff6a28,emissiveIntensity:0.32}), cloth=mk(0x2a1a1c,{rimK:1.5,normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), clothT=mk(0x2a1a1c,{rimK:1.5,normalMap:TEX.nFolds,ns:1.2,alphaMap:TEX.aTorn,alphaTest:0.5,side:THREE.DoubleSide}), ember=glow(0xff6a24,4,{fog:false}), eye=glow(0xff2a14,11,{fog:false}), bone=mk(0x7a6a58);
  blob(g,3.0,0.5);
  const hips=piv(g,[0,3.3,0]);
  const legs=[]; for(const s of[-1,1]){ const L=limb(hips,[0.8*s,-0.1,0],1.7,0.62,0.5,d2,true); const K=piv(L,[0,-1.7,0]); add(K,T(0.5,0.4,1.55,9),d2,[0,-0.75,0]); add(K,T(0.58,0.5,1.0,8),d3,[0,-0.9,0]); add(K,RB(1.0,0.7,0.5,0.15),d3,[0,0.0,0.5]); add(K,Dome(0.55,1,0.7,1,10),d3,[0,0.15,0.2]);
    add(K,RB(0.8,0.5,1.4,0.18),d1,[0,-1.55,0.3]); for(const x of[-0.25,0,0.25]) add(K,Cn(0.1,0.35,4),bone,[x,-1.6,1.1],[PI/2,0,0]); legs.push({L,K}); }
  add(hips,RB(2.2,0.9,1.3,0.3),d1,[0,0.1,0]); add(hips,RB(1.5,2.3,0.12,0.04),cloth,[0,-1.05,0.72],[0.05,0,0]); for(let i=0;i<5;i++) add(hips,Cn(0.17,0.5,3),cloth,[-0.6+i*0.3,-2.35,0.75],[PI,0,0]);
  add(hips,Tor(1.1,0.12,4,16),ember,[0,0.45,0],[PI/2,0,0],[1.0,0.65,1]).castShadow=false;
  const torso=piv(hips,[0,0.5,0]);
  add(torso,Te(0.9,1.3,2.0,1.15,0.72,14),d1,[0,1.1,0]); add(torso,E(1.5,1.1,1.0,14,9),d2,[0,2.0,0]);
  for(let i=0;i<4;i++){ add(torso,RB(2.0-i*0.08,0.3,0.4,0.12),d3,[0,0.55+i*0.45,0.7]); nos(add(torso,RB(1.8,0.05,0.12,0.02),ember,[0,0.75+i*0.45,0.85])); }
  add(torso,Dome(0.75,1,0.55,0.8,10),d3,[0,2.6,0.6],[-0.2,0,0]);
  for(const s of[-1,1]){ add(torso,Dome(1.15,1.2,0.75,1.2,14),d3,[1.75*s,3.0,0],[0,0,-0.3*s]); add(torso,Dome(0.85,1.2,0.7,1.2,12),d2,[1.85*s,3.35,0],[0,0,-0.3*s]);
    for(const z of[-0.5,0,0.5]) add(torso,Cn(0.2,1.5-Math.abs(z)*0.8,5),d1,[2.2*s,4.0,z],[0,0,-0.45*s]); }
  const cape=piv(torso,[0,3.1,-0.9]); add(cape,RB(3.4,0.3,0.25,0.1),d1); const capeSeg=[]; let cp=cape; for(let i=0;i<4;i++){ { const w=3.2-i*0.3; const pg=new THREE.PlaneGeometry(w,1.3,12,3); const pp=pg.attributes.position; for(let q=0;q<pp.count;q++){ const X=pp.getX(q); pp.setZ(q,Math.sin(X/w*PI*6+i)*0.09-Math.abs(X/w)*0.3); } pg.computeVertexNormals(); add(cp,pg,i===3?clothT:cloth,[0,-0.65,0]); } for(const sd of[-1,1]) for(let k=0;k<3;k++) add(cp,Cn(0.09,0.25+(k%2)*0.15,3),cloth,[(1.6-i*0.15)*sd,-0.3-k*0.4,0],[0,0,(PI/2)*sd*-1]); const n=piv(cp,[0,-1.3,0],[0.03,0,0]); capeSeg.push(n); cp=n; } for(let i=0;i<11;i++) add(cp,Cn(0.17,0.5+((i*5)%4)*0.18,3),cloth,[-1.35+i*0.27,0.0,0],[PI,0,0.1*Math.sin(i*2)]);
  const neck=piv(torso,[0,3.3,0.1]); add(neck,T(0.4,0.55,0.6,8),d1,[0,0.1,0]);
  const head=piv(neck,[0,0.4,0.15]); add(head,E(0.62,0.7,0.6,12,9),d2,[0,0.55,0]); add(head,RB(0.8,0.5,0.55,0.2),d3,[0,0.05,0.3]); add(head,Cn(0.22,0.45,5),bone,[0,0.0,0.62],[PI/2,0,0]);
  for(const s of[-1,1]){ nos(add(head,RB(0.3,0.1,0.05,0.025),eye,[0.26*s,0.7,0.5],[0,0,-0.3*s])); const h=piv(head,[0.45*s,1.0,0],[0,0,-0.6*s]); add(h,Tor(0.9,0.14,5,12,PI*0.75),d3,[0,0.0,0],[0,0,PI*0.1*s*0]); add(h,Cn(0.14,0.7,5),bone,[0.9*s*0.1,0.95,0]); }
  for(let k=0;k<7;k++){ const a=(k-3)*0.33; add(head,Cn(0.14,1.9-Math.abs(k-3)*0.3,5),d1,[Math.sin(a)*0.6,1.35-Math.abs(k-3)*0.1,-0.15],[0,0,-a*1.1]); }
  const rune=(parent,pos,rot,sc=1,seed=0)=>{ const gp=piv(parent,pos,rot); gp.scale.setScalar(sc); const bars=[[0,0,0,0.9,0],[0.0,0.28,0,0.5,PI/2],[0.18,-0.18,0,0.5,0.7],[-0.18,-0.2,0,0.45,-0.7],[0.0,0.45,0,0.3,0]]; bars.forEach((b,i)=>{ if(((seed+i)%5)===3) return; nos(add(gp,RB(0.07,b[3],0.05,0.02),ember,[b[0],b[1],b[2]],[0,0,b[4]])); }); nos(add(gp,Tor(0.22,0.032,3,12),ember,[0,0.05,0])); return gp; };
  for(let k=0;k<7;k++) add(head,Cn(0.07,0.5+(k%3)*0.22,5),k%2?bone:d3,[Math.cos(k/7*PI*2)*0.55,1.2,Math.sin(k/7*PI*2)*0.5-0.05],[Math.sin(k/7*PI*2)*0.35,0,-Math.cos(k/7*PI*2)*0.35]); add(head,Tor(0.56,0.08,5,18),d3,[0,1.0,-0.05],[PI/2,0,0],[1,0.95,1]); nos(add(head,new THREE.SphereGeometry(0.1,8,6),ember,[0,1.02,0.52])); add(head,RB(0.12,0.55,0.08,0.03),bone,[0,0.62,0.6]); for(const s of[-1,1]) add(head,RB(0.1,0.5,0.1,0.03),d3,[0.4*s,0.1,0.45],[0,0,0.15*s]);
  rune(torso,[0,2.55,1.04],[-0.15,0,0],0.55,1); rune(torso,[1.75,3.45,0.7],[0,0.4,-0.3],0.45,2); rune(torso,[-1.75,3.45,0.7],[0,-0.4,0.3],0.45,4); rune(hips,[0,0.0,0.7],[0,0,0],0.4,3);
  for(let i=0;i<5;i++) for(const s of[-1,1]) add(torso,Cn(0.09,0.55-i*0.04,5),bone,[1.12*s,0.7+i*0.4,0.05],[0,0,-(1.2+i*0.06)*s]);
  add(torso,RB(0.22,1.8,0.2,0.07),d3,[0,1.4,1.0]);
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[2.0*s,2.9,0],2.5,0.5,0.4,d2,true,[0.1,0,0.2*s]);
    add(A,T(0.6,0.5,1.2,12),d3,[0,-0.95,0]); nos(add(A,Tor(0.58,0.07,4,16),ember,[0,-0.4,0],[PI/2,0,0])); for(let k=0;k<3;k++) add(A,Tor(0.53-k*0.02,0.05,4,14),d1,[0,-0.8-k*0.33,0],[PI/2,0,0]);
    const El=piv(A,[0,-2.5,0],[-0.55,0,-0.1*s]); add(El,new THREE.SphereGeometry(0.5,12,8),d3); add(El,Cn(0.2,0.7,5),bone,[0,0.1,-0.45],[-PI/2-0.3,0,0]);
    add(El,T(0.4,0.32,2.3,12),d2,[0,-1.15,0]); add(El,T(0.52,0.44,1.5,12),d3,[0,-1.3,0]); for(let k=0;k<4;k++) add(El,Tor(0.5-k*0.015,0.065,4,14),d1,[0,-0.75-k*0.33,0],[PI/2,0,0]); nos(add(El,Tor(0.47,0.045,4,16),ember,[0,-2.05,0],[PI/2,0,0]));
    const hand=piv(El,[0,-2.4,0]); add(hand,E(0.5,0.4,0.42,12,8),d1);
    for(let f=0;f<4;f++){ const fp=piv(hand,[(f-1.5)*0.23,-0.3,0.12],[0.35,0,0]); add(fp,Cp(0.08,0.32,6),d2,[0,-0.22,0]); const f2=piv(fp,[0,-0.45,0],[0.55,0,0]); add(f2,Cp(0.068,0.26,6),d2,[0,-0.17,0]); add(f2,Cn(0.065,0.42,4),bone,[0,-0.52,0],[PI,0,0]); }
    add(hand,Cp(0.1,0.28,6),d2,[0.42*s,-0.1,0.2],[0.3,0,0.8*s]);
    arms.push({A,E:El,hand}); }
  const cens=piv(arms[0].hand,[0,-0.5,0.3]); for(let i=0;i<7;i++) add(cens,Tor(0.085,0.028,5,10),d3,[0,-0.16-i*0.15,0],[0,i%2?PI/2:0,0],[0.8,1.4,1]); const ball=piv(cens,[0,-1.45,0]); add(ball,new THREE.SphereGeometry(0.42,12,8),d2); for(let i=0;i<10;i++){ const a=i/10*PI*2; add(ball,Cn(0.1,0.35,4),bone,[Math.cos(a)*0.5,Math.sin(i*1.7)*0.4,Math.sin(a)*0.5],[Math.sin(i*1.7)*0.6,0,-a+PI/2]); } nos(add(ball,new THREE.SphereGeometry(0.3,8,6),ember));
  function update(t){ const b=Math.sin(t*0.6); torso.position.y=0.5+b*0.06; torso.scale.set(1.12+b*0.008,1.06+b*0.012,1.1+b*0.008); head.rotation.y=Math.sin(t*0.3)*0.25; head.rotation.x=b*0.03; arms[0].A.rotation.x=0.1+b*0.04; arms[1].A.rotation.x=0.1-b*0.04; cens.rotation.z=Math.sin(t*0.9)*0.1; ball.rotation.y=t*0.4;
    capeSeg.forEach((n,i)=>n.rotation.x=0.03+Math.sin(t*1.1+i*0.8)*0.04); }
  bakeAO(g,10.5);
  return {group:g,update,legs,head,neck,torso,arms};
}

// ================= DRONE (broadcast camera) =================
export function makeDrone(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9ac8ff,rimK:1.2,metalness:0.55,roughness:0.35,...o});
  const body=mk(0xc8d0dc,{map:TEX.metal,emissive:0x2a3448}), body2=mk(0x8d98a8,{map:TEX.metal,emissive:0x1c2434}), dk=mk(0x23262c), lens=glow(0x7ab8ff,3.5), rec=glow(0xff2020,9), ring=glow(0xffd070,1.4), hl=glow(0xffffff,9), red=mk(0xc4302a);
  const d=piv(g,[0,0,0]); d.scale.setScalar(1.35);
  add(d,E(0.21,0.16,0.22,16,10),body); add(d,E(0.17,0.07,0.17,12,8),body2,[0,0.12,-0.02]); add(d,Tor(0.205,0.012,4,20),dk,[0,0.0,0],[PI/2,0,0]); add(d,RB(0.12,0.012,0.26,0.004),dk,[0,0.152,-0.01]);
  add(d,T(0.115,0.13,0.14,16),dk,[0,0,0.2],[PI/2,0,0]); add(d,Tor(0.12,0.016,5,18),body2,[0,0,0.275]); nos(add(d,T(0.085,0.085,0.03,16),lens,[0,0,0.285],[PI/2,0,0])); nos(add(d,new THREE.SphereGeometry(0.02,6,5),hl,[0.03,0.03,0.3]));
  add(d,RB(0.1,0.04,0.06,0.015),red,[0,-0.14,0.1]); add(d,Tor(0.3,0.012,4,24),ring,[0,-0.1,0],[PI/2,0,0]).castShadow=false;
  const rotors=[]; for(const [x,z] of[[-1,-0.7],[1,-0.7],[-1,0.7],[1,0.7]]){ add(d,RB(0.24,0.03,0.04,0.012),body2,[x*0.13,0.0,z*0.12],[0,Math.atan2(z,x)*-1,0]); const r=piv(d,[x*0.28,0.03,z*0.24]); add(r,T(0.03,0.03,0.05,8),dk); const disc=nos(add(r,T(0.15,0.15,0.006,18),glow(0xcfe4ff,1.1,{transparent:true,opacity:0.28,depthWrite:false}),[0,0.04,0])); add(r,RB(0.28,0.008,0.03,0.003),dk,[0,0.045,0]); rotors.push(r); }
  const blink=nos(add(d,new THREE.SphereGeometry(0.03,8,6),rec,[0.13,0.1,0.1])); const rs=spr(d,0xff2020,0.28,0.8,[0.13,0.1,0.1]); add(d,T(0.008,0.008,0.28,4),dk,[-0.1,0.27,-0.07]); nos(add(d,new THREE.SphereGeometry(0.014,5,4),rec,[-0.1,0.41,-0.07]));
  bakeAO(g,0.5);
  return {group:g,update(t){ const on=(t%1.2)<0.6; blink.visible=on; rs.visible=on; rotors.forEach((r,i)=>r.rotation.y=t*40+i); }};
}
