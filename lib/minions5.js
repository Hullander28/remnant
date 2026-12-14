// NEW MINIONS: Gloam Moth, Thurible Imp, Ossuary Tick, Shackle Hound. Same kit as lib/bosses4.js. Origin = feet, facing +Z.
// Original designs: Gloam Moth, Thurible Imp, Ossuary Tick, Shackle Hound.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213k';
import { add, piv, blob, glow } from './models.js?v=20261213k';
import { cmat, E, T, Te, Cn, Tor, Cp, Dome, limb, bakeAO, tube } from './chars.js?v=20261213k';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=18)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };
function wingGeo(w,h,notch){ const s=new THREE.Shape(); s.moveTo(0,0); s.bezierCurveTo(w*0.3,h*0.9,w*0.9,h*1.05,w,h*0.55); s.bezierCurveTo(w*1.02,h*0.2,w*0.8,-h*0.05,w*0.62,-h*0.12); if(notch){ s.quadraticCurveTo(w*0.5,h*0.05,w*0.4,-h*0.2); } s.quadraticCurveTo(w*0.2,-h*0.2,0,0); return new THREE.ShapeGeometry(s,10); }

// 1) GLOAM MOTH — a cat-sized moth with a lantern-lit abdomen. Flies over pits/traps, hovers out of reach, then swoops in a telegraphed line.
export function makeGloamMoth(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffc070,rimK:1.4,roughness:0.85,...o});
  const fur=mk(0x5a4a3e,{normalMap:TEX.nFolds,ns:1.4}), fur2=mk(0x8a7458,{normalMap:TEX.nFolds,ns:1.2}), wingM=mk(0x6e5a48,{side:THREE.DoubleSide,transparent:true,opacity:0.95}), wing2=mk(0xb89a70,{side:THREE.DoubleSide}), chit=mk(0x2a2224,{roughness:0.4}); const lamp=glow(0xffb040,3.2), eye=glow(0xff6a3a,2.6);
  blob(g,0.6,0.35);
  const body=piv(g,[0,1.25,0]);
  add(body,E(0.2,0.2,0.24,14,10),fur,[0,0,0.1]);                     // thorax
  add(body,E(0.24,0.22,0.22,14,10),fur2,[0,0.02,0.12],[0,0,0],[1,1,1]); // ruff
  const abd=piv(body,[0,-0.02,-0.12],[-0.35,0,0]);
  add(abd,lathe([[0,0],[0.15,-0.04],[0.19,-0.2],[0.16,-0.4],[0.08,-0.52],[0,-0.55]],16),fur,[0,0,0],[PI/2,0,0]);
  for(let k=0;k<3;k++) add(abd,Tor(0.17-k*0.03,0.018,4,16),chit,[0,0,-0.12-k*0.12]);
  nos(add(abd,E(0.11,0.11,0.13,12,8),lamp,[0,0,-0.5]));                // lantern tail
  const head=piv(body,[0,0.02,0.34]); add(head,E(0.12,0.11,0.11,12,8),fur,[0,0,0]);
  for(const s of [-1,1]){ nos(add(head,E(0.055,0.06,0.05,10,8),eye,[0.08*s,0.02,0.07])); const an=tube([[0.03*s,0.08,0.05],[0.1*s,0.22,0.12],[0.22*s,0.3,0.08]],0.012,16,4); add(head,an,chit);
    for(let k=1;k<6;k++) add(head,Cn(0.006,0.06,3),chit,[ (0.03+0.035*k)*s,0.08+0.04*k,0.05+0.01*k],[0,0,-0.9*s]); }
  const wings=[]; for(const s of [-1,1]){ const W=piv(body,[0.1*s,0.1,0.08]); const fw=new THREE.Mesh(wingGeo(0.95,0.6,true),wingM); fw.scale.x=s; fw.rotation.x=-PI/2; W.add(fw);
    const eyeSpot=new THREE.Mesh(new THREE.CircleGeometry(0.11,16),wing2); eyeSpot.position.set(0.58*s,0.01,-0.3); eyeSpot.rotation.x=-PI/2; W.add(eyeSpot); const dot=new THREE.Mesh(new THREE.CircleGeometry(0.05,12),chit); dot.position.set(0.58*s,0.015,-0.3); dot.rotation.x=-PI/2; W.add(dot);
    const H=piv(body,[0.08*s,0.05,-0.05]); const hw=new THREE.Mesh(wingGeo(0.6,0.45,false),wing2); hw.scale.x=s; hw.rotation.x=-PI/2; hw.rotation.z=-0.5*s; H.add(hw); wings.push({W,H,s}); }
  const legs=[]; for(const s of [-1,1]) for(let k=0;k<3;k++){ const L=limb(body,[0.12*s,-0.12,0.18-k*0.12],0.22,0.014,0.01,chit,false,[0.4,0,0.6*s]); legs.push(L); }
  const lt=new THREE.PointLight(0xffa040,1.2,4,2); lt.position.set(0,-0.1,-0.5); abd.add(lt);
  function update(t){ const f=Math.sin(t*22); for(const w of wings){ w.W.rotation.z=w.s*(0.25+f*0.55); w.H.rotation.z=w.s*(0.15+f*0.4); } body.position.y=1.25+Math.sin(t*3)*0.08; abd.rotation.x=-0.35+Math.sin(t*3+1)*0.08; lamp.opacity=1; }
  update(0); bakeAO(g,1.6); return {group:wrap(g,0.75),update,legs,head,arms:[]};
}

// 2) THURIBLE IMP — knee-high hunched imp in a cut-down choir robe swinging a smoking censer on a chain. Keeps 5 m away and lobs the censer, leaving a smoke patch that slows and burns.
export function makeThuribleImp(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9ae0a0,rimK:1.4,roughness:0.7,...o});
  const skin=mk(0x7a5a5a,{roughness:0.6}), robe=mk(0x3a2a40,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), trim=mk(0xc8a050,{metalness:0.7,roughness:0.35}), horn=mk(0x2a2020,{roughness:0.4}), iron=mk(0x4a4a50,{metalness:0.8,roughness:0.35}); const eye=glow(0x9aff8a,2.8), ember=glow(0x8aff6a,3);
  blob(g,0.6,0.5);
  const hips=piv(g,[0,0.5,0]); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.1*s,0,0],0.28,0.06,0.045,skin,true); const K=piv(L,[0,-0.28,0],[0.4,0,0]); add(K,T(0.045,0.035,0.22,8),skin,[0,-0.11,0]); add(K,E(0.06,0.04,0.11,8,6),horn,[0,-0.23,0.05]); legs.push(L); }
  add(hips,lathe([[0.12,0.25],[0.26,0.05],[0.32,-0.22],[0.3,-0.3]],16),robe);                 // robe skirt
  const torso=piv(hips,[0,0.12,0],[0.45,0,0]); add(torso,Te(0.16,0.22,0.36,1.1,0.9,14),robe,[0,0.16,0]); add(torso,Tor(0.17,0.025,5,16),trim,[0,0.33,0],[PI/2,0,0]);
  add(torso,E(0.12,0.1,0.1,10,8),robe,[0,0.3,-0.12]);                                          // hump
  const head=piv(torso,[0,0.42,0.08]); add(head,E(0.15,0.13,0.15,14,10),skin,[0,0.04,0]); add(head,E(0.07,0.05,0.08,8,6),skin,[0,-0.03,0.13]);
  for(const s of [-1,1]){ nos(add(head,E(0.035,0.025,0.02,8,6),eye,[0.06*s,0.06,0.13])); add(head,tube([[0.1*s,0.1,0],[0.2*s,0.2,-0.05],[0.22*s,0.33,-0.15]],0.03,14,6),horn); add(head,Cn(0.05,0.12,8),skin,[0.15*s,0.06,0],[0,0,-1.3*s]); }
  add(head,lathe([[0,0.2],[0.12,0.12],[0.17,0.0],[0.16,-0.04]],14),robe,[0,0.08,-0.02],[-0.3,0,0]); // cowl
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.18*s,0.3,0.02],0.22,0.04,0.035,skin,true,[-0.4,0,0.4*s]); const El=piv(A,[0,-0.22,0],[-0.7,0,0]); add(El,T(0.035,0.03,0.2,6),skin,[0,-0.1,0]); for(let k=0;k<3;k++) add(El,Cn(0.012,0.06,4),horn,[(k-1)*0.02,-0.22,0.02],[0.3,0,0]); arms.push({A,E:El}); }
  const chain=piv(arms[1].E,[0,-0.22,0]); const links=[]; for(let k=0;k<6;k++){ const l=add(chain,Tor(0.025,0.007,4,8),iron,[0,-0.05*k,0],[0,(k%2)*PI/2,0]); links.push(l); }
  const cen=piv(chain,[0,-0.34,0]); add(cen,lathe([[0,0.1],[0.08,0.08],[0.11,0],[0.09,-0.08],[0,-0.1]],14),trim); add(cen,Tor(0.1,0.015,4,14),trim,[0,0,0],[PI/2,0,0]); for(let k=0;k<6;k++) nos(add(cen,new THREE.BoxGeometry(0.02,0.05,0.02),ember,[Math.cos(k)*0.09,0.0,Math.sin(k)*0.09])); add(cen,Cn(0.05,0.08,8),trim,[0,0.13,0]);
  const smoke=new THREE.Group(); cen.add(smoke); const sm=new THREE.MeshBasicMaterial({color:0x8ab890,transparent:true,opacity:0.35,depthWrite:false}); const puffs=[]; for(let k=0;k<5;k++){ const p=new THREE.Mesh(new THREE.SphereGeometry(0.07+k*0.025,10,8),sm); smoke.add(p); puffs.push(p); }
  function update(t){ const sw=Math.sin(t*3.2); chain.rotation.x=sw*0.9; chain.rotation.z=Math.cos(t*3.2)*0.3; torso.rotation.z=sw*0.06; head.rotation.y=Math.sin(t*1.1)*0.3; puffs.forEach((p,k)=>{ const ph=(t*0.6+k/5)%1; p.position.set(Math.sin(k*2+t)*0.05*k,0.12+ph*0.5,-sw*ph*0.25); p.scale.setScalar(0.6+ph*1.4); }); sm.opacity=0.3; }
  update(0); bakeAO(g,1.1); return {group:wrap(g,0.85),update,legs,head,arms};
}

// 3) OSSUARY TICK — a scuttling ribcage shell on six bone legs with a skull for a face. Burrows under the floor, shows a dust ring for 0.8 s, then bursts up beneath you; splits into two mites when killed.
export function makeOssuaryTick(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff8a5a,rimK:1.3,roughness:0.55,...o});
  const bone=mk(0xe2d8c0), bone2=mk(0xb8a888,{roughness:0.7}), flesh=mk(0x6a2a2a,{roughness:0.5}), chit=mk(0x2a2020,{roughness:0.4}); const eye=glow(0xff5a2a,3);
  blob(g,0.75,0.55);
  const body=piv(g,[0,0.45,0]);
  add(body,E(0.34,0.22,0.42,16,10),flesh,[0,0,0]);                      // soft belly
  const shell=piv(body,[0,0.06,0]); for(let k=0;k<6;k++){ const z=0.3-k*0.12; add(shell,Tor(0.33-Math.abs(k-2.5)*0.03,0.03,5,18,PI),bone,[0,0,z],[0,0,0]); }
  add(shell,T(0.04,0.04,0.78,8),bone2,[0,0.32,-0.02],[PI/2,0,0]);          // spine
  for(let k=0;k<5;k++) add(shell,Cn(0.035,0.14,6),bone2,[0,0.38,0.26-k*0.13],[-0.3,0,0]);
  const head=piv(body,[0,0.02,0.42]); add(head,E(0.16,0.14,0.15,14,10),bone,[0,0.03,0]); add(head,new THREE.BoxGeometry(0.16,0.05,0.1),bone2,[0,-0.08,0.04]);
  for(const s of [-1,1]){ add(head,E(0.045,0.05,0.03,10,8),chit,[0.06*s,0.05,0.12]); nos(add(head,new THREE.SphereGeometry(0.022,8,6),eye,[0.06*s,0.05,0.14])); add(head,tube([[0.08*s,-0.06,0.08],[0.16*s,-0.1,0.18],[0.1*s,-0.14,0.28]],0.022,12,5),bone); }
  const legs=[]; for(const s of [-1,1]) for(let k=0;k<3;k++){ const L=piv(body,[0.3*s,0,0.22-k*0.22],[0,0,-0.9*s]); add(L,T(0.035,0.03,0.34,7),bone,[0,-0.17,0]); const K=piv(L,[0,-0.34,0],[0,0,1.6*s]); add(K,T(0.03,0.012,0.38,7),bone2,[0,-0.19,0]); add(K,Cn(0.02,0.08,5),chit,[0,-0.4,0],[PI,0,0]); legs.push(L); }
  const dust=new THREE.Mesh(new THREE.RingGeometry(0.55,0.75,28),new THREE.MeshBasicMaterial({color:0xc8a878,transparent:true,opacity:0.0,side:THREE.DoubleSide,depthWrite:false})); dust.rotation.x=-PI/2; dust.position.y=0.03; g.add(dust);
  function update(t){ legs.forEach((L,i)=>{ L.rotation.x=Math.sin(t*14+i*1.7)*0.35; }); body.position.y=0.45+Math.abs(Math.sin(t*14))*0.03; head.rotation.x=Math.sin(t*2)*0.1; }
  update(0); bakeAO(g,0.9); return {group:wrap(g,0.85),update,legs,head,arms:[]};
}

// 4) SHACKLE HOUND — gaunt grave-hound dragging a broken iron collar and chain. Hunts in pairs: circles at the edge of your reach and lunges at your back the moment you swing at something else.
export function makeShackleHound(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff5a4a,rimK:1.5,roughness:0.75,...o});
  const hide=mk(0x3e3434,{normalMap:TEX.nFolds,ns:1.3}), hide2=mk(0x5a4a44,{normalMap:TEX.nFolds,ns:1.1}), bone=mk(0xd8ccb0,{roughness:0.5}), iron=mk(0x3a3a42,{metalness:0.8,roughness:0.35,normalMap:TEX.nMetal,ns:1}); const eye=glow(0xff3a2a,3);
  blob(g,1.0,0.55);
  const body=piv(g,[0,0.78,0]);
  add(body,lathe([[0,0.55],[0.17,0.45],[0.24,0.2],[0.2,-0.1],[0.13,-0.4],[0,-0.5]],16),hide,[0,0,0.05],[PI/2,0,0]);   // deep chest to tuck
  for(let k=0;k<5;k++) add(body,Tor(0.2-k*0.012,0.018,4,14,PI*1.2),bone,[0,0.02,0.32-k*0.1],[PI/2,0,-PI*0.1]);      // ribs showing
  for(let k=0;k<7;k++) add(body,Cn(0.03,0.12,5),bone,[0,0.2-Math.abs(k-3)*0.012,0.36-k*0.13],[-0.5,0,0]);            // spine ridge
  const neck=piv(body,[0,0.1,0.48],[-0.5,0,0]); add(neck,T(0.1,0.13,0.32,10),hide2,[0,0.14,0]);
  add(neck,Tor(0.15,0.035,6,18),iron,[0,0.08,0],[PI/2-0.2,0,0]); for(let k=0;k<6;k++) add(neck,Cn(0.02,0.06,4),iron,[Math.cos(k)*0.15,0.08,Math.sin(k)*0.15],[0,0,PI/2]);
  const head=piv(neck,[0,0.3,0.02],[0.9,0,0]); add(head,E(0.13,0.12,0.15,14,10),hide2,[0,0,0]); add(head,Te(0.06,0.09,0.28,1,0.8,10),bone,[0,-0.03,0.18],[PI/2,0,0]);
  const jaw=piv(head,[0,-0.07,0.08],[0.25,0,0]); add(jaw,Te(0.05,0.07,0.26,1,0.7,10),bone,[0,-0.01,0.12],[PI/2,0,0]); for(let k=0;k<4;k++) for(const s of [-1,1]) add(jaw,Cn(0.01,0.04,4),bone,[0.04*s,0.03,0.05+k*0.05]);
  for(const s of [-1,1]){ nos(add(head,new THREE.SphereGeometry(0.025,8,6),eye,[0.07*s,0.04,0.1])); add(head,Cn(0.05,0.16,6),hide,[0.08*s,0.13,-0.04],[-0.4,0,-0.3*s]); }
  const legs=[]; for(const [z,fr] of [[0.36,1],[-0.3,0]]) for(const s of [-1,1]){ const L=limb(body,[0.12*s,-0.05,z],0.36,0.06,0.04,hide,true,[fr?0.1:-0.3,0,0]); const K=piv(L,[0,-0.36,0],[fr?-0.25:0.6,0,0]); add(K,T(0.035,0.03,0.34,7),bone,[0,-0.17,0]); add(K,E(0.045,0.03,0.08,8,6),hide2,[0,-0.35,0.03]); legs.push(L); }
  const tail=piv(body,[0,0.06,-0.5],[-0.6,0,0]); add(tail,tube([[0,0,0],[0,-0.15,-0.15],[0,-0.35,-0.2]],0.025,14,5),hide);
  const ch=piv(neck,[0,0.06,-0.15]); for(let k=0;k<7;k++) add(ch,Tor(0.035,0.01,4,8),iron,[0,-0.06*k,-0.03*k],[0,(k%2)*PI/2,0]);
  function update(t){ const b=Math.sin(t*2.2); body.position.y=0.78+b*0.02; neck.rotation.x=-0.5+Math.sin(t*1.3)*0.08; jaw.rotation.x=0.25+Math.max(0,Math.sin(t*1.7))*0.25; tail.rotation.y=Math.sin(t*3)*0.4; ch.rotation.x=Math.sin(t*2)*0.2; }
  update(0); bakeAO(g,1.3); return {group:wrap(g,0.8),update,legs,head,arms:[]};
}
