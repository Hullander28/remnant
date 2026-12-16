import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213x';
import { add, piv, blob, glow } from './models.js?v=20261213x';
import { cmat, E, T, Te, Cn, Tor, Cp, Dome, RB, tube, plateGeo } from './chars.js?v=20261213x';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
// ================= HEROINE (GD-5 concept, playable model) =================
// Same rig interface as makeHero(): {group,update,lamp,arms,chest,head,hips,legs,weapon,saw}. Origin = feet, facing +Z.
// Silhouette: long split coat-tails, red mantle + hood down, long braid, one-eye brass loupe, hip lantern, crescent saw-glaive ("Harrow").
const PI=Math.PI;
export const HEROF_PALETTES={
  oxblood:{ coat:0x3a2629, coatD:0x150f11, vest:0x5c1f24, pants:0x25272c, shirt:0x3b3d45, cowl:0xb81f24, trim:0xffc81a, brass:0xc49432, skin:0xe2b39a, hair:0x47190f, lip:0xa86a60, eye:0x3d6e52, boot:0x18110f },
  ashen:{ coat:0x3b4048, coatD:0x1a1d21, vest:0x27363d, pants:0x202328, shirt:0x4c5058, cowl:0x1d938c, trim:0xffc81a, brass:0xb8bcc4, skin:0x8c5a3c, hair:0xe4ddd2, lip:0x7e4a40, eye:0x2a2018, boot:0x141516 },
  ember:{ coat:0x2c3324, coatD:0x14170f, vest:0x41291a, pants:0x262620, shirt:0x3e3a30, cowl:0xe0661a, trim:0xffc81a, brass:0xc49432, skin:0xc78f6b, hair:0x141015, lip:0x9c625a, eye:0x5a3a1c, boot:0x17120e },
};
// merge mirrored copies into ONE geometry so small paired details (eyes, brows, lips) are one mesh, not culled as sub-pixel parts
function pair(geo,pts,rots){ return mergeGeometries(pts.map((p,i)=>{ const g=geo.clone(); const r=rots&&rots[i]; if(r){ g.rotateX(r[0]); g.rotateY(r[1]); g.rotateZ(r[2]); } g.translate(p[0],p[1],p[2]); return g.index?g.toNonIndexed():g; }),false); }
function glaiveBlade(){ const s=new THREE.Shape();
  // crescent saw-glaive: toothed outer curve sweeping out and back to a hooked tip, thin inner curve, spur on the back
  const q=(a,b,c,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*c[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*c[1]];
  const A=[0.02,0.07],B=[0.16,0.44],C=[0.6,0.36]; const N=18; s.moveTo(0,-0.05); s.lineTo(A[0],A[1]);
  for(let i=1;i<=N;i++){ const t=i/N, p=q(A,B,C,t), p0=q(A,B,C,Math.max(0,t-0.02)), p1=q(A,B,C,Math.min(1,t+0.02)); let nx=-(p1[1]-p0[1]), ny=p1[0]-p0[0]; const l=Math.hypot(nx,ny)||1; nx/=l; ny/=l; const tooth=(i%2===1&&i<N-1)?0.034:0; s.lineTo(p[0]+nx*tooth+(tooth?(p1[0]-p0[0])*0.6:0),p[1]+ny*tooth+(tooth?(p1[1]-p0[1])*0.6:0)); }
  s.quadraticCurveTo(0.24,0.29,0.1,0.02); s.lineTo(0.13,-0.05); s.lineTo(0.24,-0.17); s.lineTo(0.08,-0.09); s.lineTo(0,-0.05);
  const g=new THREE.ExtrudeGeometry(s,{depth:0.014,bevelEnabled:true,bevelThickness:0.007,bevelSize:0.006,bevelSegments:2,curveSegments:10}); g.translate(0,0,-0.007); g.rotateY(-PI/2); g.rotateZ(-PI/2); g.computeVertexNormals(); return g; }
export function makeHeroF(opt={}){
  const P={...HEROF_PALETTES.oxblood,...(typeof opt.palette==='string'?HEROF_PALETTES[opt.palette]:(opt.palette||{}))};
  const g=new THREE.Group(); blob(g,0.55);
  const mk=(c,o)=>cmat(c,{rim:0x86acff,rimK:0.85,roughness:0.72,...o});
  const M={ coat:mk(P.coat,{map:TEX.aLeather,normalMap:TEX.nLeather,ns:0.9,roughness:0.6}), coatD:mk(P.coatD,{roughness:0.6}), vest:mk(P.vest,{map:TEX.aLeather,normalMap:TEX.nLeather,ns:0.8,roughness:0.55}),
    pants:mk(P.pants,{map:TEX.weave,normalMap:TEX.nCloth,ns:0.8}), shirt:mk(P.shirt,{map:TEX.weave,normalMap:TEX.nCloth,ns:0.8}), cowl:mk(P.cowl,{map:TEX.weave,rim:0xff7a6a,rimK:0.7,side:THREE.DoubleSide}), cowlS:mk(P.cowl,{map:TEX.weave,rim:0xff7a6a,rimK:0.7}),
    trim:mk(P.trim,{roughness:0.5}), hazard:mk(0xffffff,{map:TEX.hazard,metalness:0.3,roughness:0.6}), brass:mk(P.brass,{metalness:0.6,roughness:0.35}), skin:mk(P.skin,{roughness:0.7}), lip:mk(P.lip,{roughness:0.45}),
    hair:mk(P.hair,{roughness:0.5}), boot:mk(P.boot,{roughness:0.55}), steel:mk(0x9aa1aa,{metalness:0.6,roughness:0.45}), blade:mk(0x8f99a6,{metalness:0.7,roughness:0.3}), dark:mk(0x15100e), white:mk(0xf2eee6,{roughness:0.35}), iris:mk(P.eye,{roughness:0.3}),
    lens:new THREE.MeshBasicMaterial({color:new THREE.Color(0x2ae8d8).multiplyScalar(1.25)}), lampG:glow(0xffc27a,6), cage:mk(0x24211f,{metalness:0.7}), tape:mk(0xa5a398) };
  // ---- hips + coat tails ----
  const hips=piv(g,[0,1.0,0]);
  add(hips,E(0.195,0.135,0.145,16,10),M.pants,[0,-0.01,0]);
  add(hips,Te(0.19,0.19,0.06,1.08,0.8,20),M.coatD,[0,0.1,0]); add(hips,RB(0.07,0.06,0.02,0.01),M.brass,[0,0.1,0.158]);
  add(hips,Tor(0.205,0.016,5,22),M.coatD,[0,0.03,0.0],[PI/2,0,0.16],[1.06,0.8,1]); add(hips,RB(0.09,0.1,0.06,0.025),M.coat,[-0.19,-0.02,0.08],[0,-0.4,0.12]); add(hips,RB(0.08,0.02,0.064,0.008),M.trim,[-0.19,0.035,0.08],[0,-0.4,0.12]);
  const tails=[]; for(const a of [1.3,1.95,2.6,-2.6,-1.95,-1.3]){ const p=piv(hips,[Math.sin(a)*0.2,0.07,Math.cos(a)*0.155],[0,a,0]); const back=Math.max(0,-Math.cos(a)); const L=0.5+back*0.16;
    add(p,plateGeo(0.155,L,0.014,0.008),M.coat,[0,-L/2,0.0],[0,0,0]); add(p,RB(0.15,0.035,0.022,0.008),M.trim,[0,-L+0.02,0.006]); p.rotation.order='YXZ'; p.rotation.x=-0.12; tails.push({p,back,a}); }
  // ---- legs: fitted trousers, tall buckled boots ----
  const legs=[];
  for(const s of[-1,1]){ const Lg=piv(hips,[0.098*s,-0.05,0]); add(Lg,T(0.094,0.07,0.46,14),M.pants,[0,-0.23,0]); add(Lg,new THREE.SphereGeometry(0.096,14,9),M.pants);
    const K=piv(Lg,[0,-0.46,0]); add(K,new THREE.SphereGeometry(0.07,12,8),M.pants); add(K,T(0.068,0.05,0.2,12),M.pants,[0,-0.08,0]);
    add(K,T(0.072,0.06,0.33,14),M.boot,[0,-0.255,0]); add(K,Te(0.086,0.08,0.06,1,1,16),M.coatD,[0,-0.075,0]); add(K,Tor(0.084,0.008,4,18),M.trim,[0,-0.105,0],[PI/2,0,0]);
    for(const y of[-0.17,-0.25,-0.33]){ add(K,Tor(0.07+(y+0.33)*0.06,0.011,4,16),M.coatD,[0,y,0],[PI/2,0,0]); add(K,RB(0.06,0.045,0.022,0.01),M.brass,[0.03*s,y,0.068]); }
    add(K,RB(0.13,0.1,0.27,0.045),M.boot,[0,-0.45,0.05]); add(K,E(0.066,0.052,0.07,12,8),M.boot,[0,-0.44,0.18]); add(K,RB(0.14,0.03,0.29,0.012),M.coatD,[0,-0.5,0.05]);
    if(s>0){ add(Lg,Tor(0.098,0.013,4,16),M.coatD,[0,-0.17,0],[PI/2,0,0]); add(Lg,RB(0.07,0.12,0.06,0.025),M.coat,[0.09,-0.19,0.02]); add(Lg,RB(0.072,0.025,0.064,0.01),M.trim,[0.09,-0.13,0.02]); }
    else add(K,plateGeo(0.12,0.13,0.012,0.012),M.steel,[0,0.0,0.07],[-0.1,0,0]);
    legs.push({L:Lg,K}); }
  // ---- torso: corset vest with hazard piping ----
  const chest=piv(hips,[0,0.1,0]);
  add(chest,Te(0.15,0.13,0.24,1.12,0.8,16),M.shirt,[0,0.12,0]);
  add(chest,Te(0.168,0.142,0.27,1.1,0.82,20),M.vest,[0,0.15,0]); add(chest,Te(0.144,0.144,0.026,1.1,0.82,20),M.trim,[0,0.025,0]);
  add(chest,E(0.205,0.17,0.15,18,12),M.vest,[0,0.36,0]); add(chest,pair(E(0.082,0.072,0.07,14,9),[[0.075,0.33,0.085],[-0.075,0.33,0.085]]),M.vest);
  for(const sg of[-1,1]) add(chest,tube([[-0.035*sg,0.05,0.153],[0.035*sg,0.1,0.159],[-0.035*sg,0.15,0.163],[0.035*sg,0.2,0.166],[-0.035*sg,0.25,0.169]],0.007,40,4),M.coatD); add(chest,pair(new THREE.SphereGeometry(0.011,6,5),[[-0.04,0.05,0.152],[0.04,0.05,0.152],[-0.04,0.1,0.158],[0.04,0.1,0.158],[-0.04,0.15,0.162],[0.04,0.15,0.162],[-0.04,0.2,0.165],[0.04,0.2,0.165],[-0.04,0.25,0.168],[0.04,0.25,0.168]]),M.brass);
  add(chest,tube([[0.2,0.5,0.06],[0.08,0.36,0.17],[-0.08,0.2,0.16],[-0.19,0.06,0.08]],0.02,30,6),M.coatD); add(chest,RB(0.06,0.06,0.025,0.01),M.brass,[0.005,0.28,0.176],[0,0,0.85]);
  add(chest,T(0.046,0.056,0.13,12),M.skin,[0,0.58,0]);
  // back rig (slim, so the braid + mantle read) and flare canister
  add(chest,RB(0.17,0.3,0.07,0.03),M.coatD,[0,0.3,-0.175]); add(chest,RB(0.18,0.03,0.08,0.012),M.trim,[0,0.17,-0.175]); add(chest,Cp(0.035,0.16,8),M.brass,[0.11,0.3,-0.2],[0,0,0.1]);
  // red mantle (capelet over the shoulders + back), hood down, knot + one flowing tail
  const mantle=new THREE.SphereGeometry(0.3,22,10,PI-0.55,PI+1.1,0,1.05); add(chest,mantle,M.cowl,[0,0.36,-0.02],[0,0,0],[1.08,0.95,0.92]);
  add(chest,Tor(0.115,0.05,8,22),M.cowlS,[0,0.555,-0.005],[PI/2+0.1,0,0]); add(chest,E(0.16,0.1,0.11,14,9),M.cowlS,[0,0.62,-0.13],[0.3,0,0]); add(chest,Tor(0.1,0.03,6,16,PI),M.cowlS,[0,0.66,-0.14],[0.4,0,0]);
  add(chest,E(0.055,0.05,0.045,10,8),M.cowlS,[-0.08,0.52,0.1]);
  const cowlTail=[]; { let p=piv(chest,[-0.05,0.55,-0.17],[0,0,0]); for(let i=0;i<5;i++){ const w=0.17-i*0.02; add(p,RB(w,0.02,0.12,0.008),M.cowlS,[0,0,-0.06]); if(i===4) add(p,Cn(w*0.55,0.12,3),M.cowlS,[0,0,-0.15],[-PI/2,0,0]); cowlTail.push(p); const q=piv(p,[0,0,-0.12]); p=q; } }
  // ---- head ----
  const head=piv(chest,[0,0.62,0.01]); head.scale.setScalar(1.22);
  add(head,E(0.112,0.128,0.118,18,12),M.skin,[0,0.14,0]); add(head,E(0.074,0.074,0.09,16,10),M.skin,[0,0.068,0.02]);
    add(head,pair(E(0.028,0.016,0.012,12,8),[[0.045,0.136,0.104],[-0.045,0.136,0.104]]),M.white);
  add(head,pair(E(0.012,0.014,0.008,10,7),[[0.045,0.135,0.113],[-0.045,0.135,0.113]]),M.iris);
  add(head,pair(RB(0.058,0.013,0.016,0.005),[[0.046,0.149,0.106],[-0.046,0.149,0.106]],[[0.15,0,-0.12],[0.15,0,0.12]]),M.dark);
  add(head,pair(RB(0.052,0.012,0.018,0.005),[[0.047,0.176,0.104],[-0.047,0.176,0.104]],[[0.1,0,-0.18],[0.1,0,0.18]]),M.hair);
  add(head,mergeGeometries([E(0.01,0.028,0.013,8,6).translate(0,0.113,0.118).toNonIndexed(),E(0.015,0.012,0.013,8,6).translate(0,0.09,0.124).toNonIndexed()],false),M.skin);
  { const lips=add(head,mergeGeometries([E(0.019,0.006,0.008,10,6).translate(0,0.066,0.121).toNonIndexed(),E(0.017,0.0075,0.009,10,6).translate(0,0.056,0.119).toNonIndexed()],false),M.lip); lips.add(new THREE.Object3D()); }
  add(head,pair(E(0.018,0.03,0.014,8,6),[[0.113,0.12,0.0],[-0.113,0.12,0.0]]),M.skin);
  // hair: smooth cap, side-swept fringe, face-framing lock, long braid
  add(head,E(0.124,0.112,0.13,18,12),M.hair,[0,0.188,-0.014]); add(head,E(0.118,0.12,0.11,16,10),M.hair,[0,0.13,-0.062]);
  add(head,E(0.11,0.034,0.06,14,8),M.hair,[0.02,0.232,0.07],[0.35,0,-0.28]); add(head,E(0.075,0.03,0.05,12,8),M.hair,[-0.055,0.215,0.088],[0.5,0.3,0.5]);
  add(head,E(0.024,0.095,0.03,10,8),M.hair,[-0.108,0.115,0.05],[0.1,0,0.1]); add(head,E(0.026,0.065,0.03,10,8),M.hair,[0.112,0.14,0.04],[0,0,-0.1]);
  const braid=[]; { let p=piv(head,[0,0.15,-0.112],[0.55,0,0]); for(let i=0;i<7;i++){ const r=0.044-i*0.003; const sg=0.082;
      add(p,E(r,sg*0.62,r*0.9,10,7),M.hair,[0.012,-sg*0.3,0],[0,0,0.4]); add(p,E(r,sg*0.62,r*0.9,10,7),M.hair,[-0.012,-sg*0.75,0],[0,0,-0.4]);
      if(i===3) add(p,Tor(r*0.85,0.009,4,14),M.brass,[0,-sg,0],[PI/2,0,0]);
      if(i===6){ add(p,Tor(r*0.8,0.012,4,14),M.trim,[0,-sg,0],[PI/2,0,0]); add(p,Cn(r*0.95,0.1,8),M.hair,[0,-sg-0.05,0],[PI,0,0]); }
      braid.push(p); const q=piv(p,[0,-sg,0],[-0.1,0,0]); p=q; } }
  // single brass loupe over her left eye (+x), strap round the back of the head
  { const cup=piv(head,[0.046,0.137,0.118]); add(cup,T(0.029,0.033,0.032,16),M.brass,[0,0,0],[PI/2,0,0]); add(cup,Tor(0.031,0.008,4,16),M.coatD,[0,0,0.016]); add(cup,new THREE.CylinderGeometry(0.024,0.024,0.006,16),M.lens,[0,0,0.018],[PI/2,0,0]);
    add(head,Tor(0.125,0.011,4,22,PI*1.2),M.coatD,[0,0.15,-0.005],[-PI/2,0,-0.1]); add(head,RB(0.07,0.018,0.016,0.006),M.coatD,[0.096,0.142,0.088],[0,0.85,0]); }
  // ---- arms ----
  const arms=[];
  for(const s of[-1,1]){ const A=piv(chest,[0.265*s,0.5,0]);
    add(A,new THREE.SphereGeometry(0.068,12,9),M.shirt); add(A,T(0.056,0.047,0.28,12),M.shirt,[0,-0.14,0]);
    const El=piv(A,[0,-0.28,0]); add(El,new THREE.SphereGeometry(0.048,10,8),M.shirt); add(El,T(0.047,0.038,0.26,12),M.skin,[0,-0.13,0]);
    add(El,Te(0.056,0.048,0.18,1,1,14),M.coat,[0,-0.12,0]); add(El,Tor(0.055,0.01,4,14),s<0?M.trim:M.brass,[0,-0.035,0],[PI/2,0,0]);
    if(s<0) add(El,Te(0.051,0.051,0.05,1,1,14),M.hazard,[0,-0.1,0]);
    add(El,RB(0.07,0.075,0.055,0.025),M.coatD,[0,-0.3,0.005]); add(El,RB(0.066,0.05,0.05,0.02),M.coatD,[0,-0.35,0.03],[0.5,0,0]); add(El,Cp(0.015,0.04,6),M.coatD,[0.04*s,-0.31,0.03],[0.5,0,0.35*s]);
    arms.push({A,E:El}); }
  // layered pauldron on the weapon arm (+x): three rounded lames with hazard edge
  for(let i=0;i<3;i++){ const r=0.135-i*0.016, y=0.05-i*0.05; const lp=piv(arms[1].A,[0.025+i*0.012,y,0],[0,0,-0.3-i*0.14]); add(lp,Dome(r,1.05,0.7,1.1,16),M.coat); add(lp,Tor(r,0.012,4,22),i===2?M.trim:M.coatD,[0,0.002,0],[PI/2,0,0],[1.05,1.1,1]); }
  add(arms[0].A,Dome(0.09,1,0.6,1.05,12),M.coatD,[-0.01,0.03,0],[0,0,0.2]);
  for(const y of[-0.09,-0.15,-0.21]) add(arms[0].A,Tor(0.054,0.012,4,14),M.tape,[0,y,0],[PI/2,0,0]);
  // ---- hip lantern on a short chain (secondary swing) ----
  const lampP=piv(hips,[-0.215,0.02,-0.1]); add(lampP,T(0.008,0.008,0.14,4),M.cage,[0,-0.07,0]); const lamp=piv(lampP,[0,-0.2,0]);
  add(lamp,Cn(0.06,0.05,6),M.cage,[0,0.085,0]); add(lamp,Tor(0.024,0.007,4,8),M.cage,[0,0.12,0]); add(lamp,T(0.056,0.05,0.022,6),M.cage,[0,-0.07,0]);
  add(lamp,T(0.042,0.042,0.11,6),M.lampG,[0,0.005,0]).castShadow=false; for(let i=0;i<4;i++){ const a=i/4*PI*2+PI/4; add(lamp,T(0.007,0.007,0.14,4),M.cage,[Math.cos(a)*0.05,0.0,Math.sin(a)*0.05]); }
  { const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffb060,transparent:true,opacity:0.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); sp.scale.set(0.5,0.5,1); lamp.add(sp); }
  // ---- weapon: "Harrow", a crescent saw-glaive on a long pipe ----
  const w=piv(arms[1].E,[0,-0.325,0.02],[-0.25,0.35,0]);
  add(w,T(0.024,0.024,1.62,10),M.steel,[0,0,0.32],[PI/2,0,0]); add(w,T(0.031,0.031,0.32,12),M.coatD,[0,0,0.0],[PI/2,0,0]);
  for(let i=0;i<8;i++) add(w,Tor(0.033,0.007,3,12),i%2?M.tape:M.coat,[0,0,-0.13+i*0.036]);
  add(w,T(0.03,0.03,0.12,12),M.hazard,[0,0,0.72],[PI/2,0,0]); add(w,T(0.038,0.03,0.05,12),M.brass,[0,0,1.1],[PI/2,0,0]);
  add(w,T(0.055,0.055,0.035,14),M.dark,[0,0,-0.5],[PI/2,0,0]); add(w,Cn(0.03,0.12,8),M.steel,[0,0,-0.58],[-PI/2,0,0]);
  const saw=piv(w,[0,0,1.12]); add(saw,glaiveBlade(),M.blade); add(saw,RB(0.05,0.03,0.13,0.012),M.hazard,[0.03,0,0.05]); add(saw,T(0.03,0.03,0.05,10),M.brass,[0,0,0.0],[0,0,0]);
  let ph=0;
  function update(t,dt,move,rate){ ph+=dt*(rate===undefined?move*9:rate); const sw=Math.sin(ph)*0.75*move;
    legs[0].L.rotation.x=sw; legs[1].L.rotation.x=-sw;
    legs[0].K.rotation.x=Math.max(0,-Math.sin(ph+0.6))*1.0*move+0.05; legs[1].K.rotation.x=Math.max(0,Math.sin(ph+0.6))*1.0*move+0.05;
    const br=Math.sin(t*2.2); hips.position.y=1.0+Math.abs(Math.cos(ph))*0.05*move+br*0.006; hips.rotation.z=Math.sin(ph)*0.045*move; hips.rotation.y=Math.sin(ph)*0.08*move;
    chest.rotation.x=0.12*move+br*0.012; chest.rotation.y=-Math.sin(ph)*0.2*move; chest.rotation.z=-Math.sin(ph)*0.04*move; chest.scale.set(1+br*0.01,1+br*0.014,1+br*0.01);
    arms[0].A.rotation.x=-sw*0.9-0.06+br*0.02; arms[0].E.rotation.x=-0.22-Math.max(0,sw)*0.45; arms[0].A.rotation.z=-0.1-br*0.015;
    arms[1].A.rotation.x=-0.35+sw*0.2; arms[1].E.rotation.x=-0.62; arms[1].A.rotation.z=0.12+br*0.012;
    head.rotation.x=-0.06*move+br*0.01; head.rotation.y=Math.sin(t*0.7)*0.26*(1-move)+Math.sin(ph)*0.06*move;
    for(const T2 of tails){ T2.p.rotation.x=-0.12-T2.back*(0.1+move*0.4)-Math.abs(Math.sin(ph))*0.08*move*(0.4+T2.back)+Math.sin(t*3+T2.a*2)*0.03; T2.p.rotation.z=Math.sin(ph+T2.a)*0.06*move; }
    braid.forEach((p,i)=>{ p.rotation.x=(i?-0.1:0.55+move*0.35)+Math.sin(t*3.2-i*0.7)*0.05*(1+move)+(i?move*0.06:0); p.rotation.z=Math.sin(t*1.9-i*0.6+ph*0.5*move)*0.06*(i+1)*0.5; });
    cowlTail.forEach((p,i)=>{ p.rotation.x=(i===0?-1.35+move*0.35:0.18)+Math.sin(t*(4.2)+i*0.8)*0.12*(i?1:0.3)*(0.5+move); p.rotation.y=Math.sin(t*2.1+i*0.6)*0.14; });
    lampP.rotation.x=Math.sin(ph-0.8)*0.35*move+Math.sin(t*1.6)*0.05; lampP.rotation.z=Math.sin(t*1.3)*0.06+0.05; }
  update(0,0,0,0);
  return {group:g,update,lamp,radius:0.4,arms,chest,head,hips,legs,weapon:w,saw,braid,tails,female:true};
}
