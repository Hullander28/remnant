// Floors 21-25 bosses: The Regent, The Keening, The Keelwright, The Lamplighter, The Colophon (3-phase finale).
// Smooth cel-shaded 3D rigs matching the approved concept previews. Origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261224c';
import { add, piv, blob, glow } from './models.js?v=20261224c';
import { cmat, E, T, Cn, Tor, Dome, RB, limb, bakeAO } from './chars.js?v=20261224c';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=18)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };

// ============ FLOOR 21 BOSS: THE REGENT ============
export function makeRegent(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xe69e66,rimK:1.8,roughness:0.45,...o});
  const ash=mk(0x3a383a,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide});
  const copper=mk(0xc47844,{metalness:0.86,roughness:0.3,normalMap:TEX.nMetal,ns:0.8});
  const ember=glow(0xffa452,3.2);
  blob(g,2.2,0.5);
  const root=piv(g,[0,0.1,0]);
  add(root,lathe([[0,0],[1.55,0],[1.62,0.3],[1.32,1.6],[1.0,2.9],[0.78,3.9],[0,3.95]],20),ash);
  const torso=piv(root,[0,3.85,0]);
  add(torso,E(0.95,1.15,0.65,14,10),copper,[0,0.6,0]);
  for(const s of[-1,1]) add(torso,Cn(0.45,1.0,6),copper,[1.08*s,1.18,0],[0,0,-0.55*s]);
  const head=piv(torso,[0,1.55,0.05]);
  add(head,E(0.32,0.44,0.34,12,8),ash,[0,0.32,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.055,8,6),ember,[0.12*s,0.36,0.3]));
  // Radiant spiked copper crown halo
  const crown=piv(head,[0,0.85,0]);
  add(crown,Tor(0.75,0.07,6,22),copper,[PI/2,0,0]);
  for(let k=0;k<8;k++){ const a=k/8*PI*2; add(crown,Cn(0.08,0.58,5),copper,[Math.sin(a)*0.75,0.28,Math.cos(a)*0.75],[0.15*Math.cos(a),0,-0.15*Math.sin(a)]); }
  nos(add(crown,Tor(0.95,0.04,5,24),ember,[0,0.15,0]));
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[1.05*s,0.92,0],1.45,0.18,0.14,copper,true,[0.2,0,0.25*s]); const El=piv(A,[0,-1.45,0],[-0.7,0,0]); add(El,T(0.13,0.1,1.2,8),copper,[0,-0.6,0]); arms.push({A,E:El}); }
  function update(t){ root.position.y=0.1+Math.sin(t*1.2)*0.05; crown.rotation.y=t*0.6; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 22 BOSS: THE KEENING ============
export function makeKeening(){
  const g=new THREE.Group();
  const veil=new THREE.MeshStandardMaterial({color:0xf0f4ff,emissive:0x9aa8d0,emissiveIntensity:0.65,transparent:true,opacity:0.84,roughness:0.4,side:THREE.DoubleSide});
  const wisp=new THREE.MeshStandardMaterial({color:0xe4ecff,emissive:0x8898c8,emissiveIntensity:0.85,transparent:true,opacity:0.62,roughness:0.3,side:THREE.DoubleSide});
  const eye=glow(0xffffff,3.6);
  blob(g,1.9,0.35);
  const root=piv(g,[0,0.35,0]);
  add(root,lathe([[0,0.3],[1.4,0],[1.15,1.2],[1.28,2.4],[0.78,3.6],[0.45,4.45],[0,4.6]],20),veil);
  const torso=piv(root,[0,4.2,0]);
  const head=piv(torso,[0,0.35,0.05]);
  add(head,E(0.36,0.48,0.38,12,8),veil,[0,0.35,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.055,8,6),eye,[0.12*s,0.38,0.34]));
  // Orbiting procession mourners
  const orbit=piv(root,[0,1.6,0]);
  for(let k=0;k<4;k++){ const a=k/4*PI*2; const m=piv(orbit,[Math.cos(a)*1.95,0.2*(k%2),Math.sin(a)*1.95]); add(m,lathe([[0,0],[0.38,0.1],[0.32,0.9],[0.18,1.5],[0,1.65]],12),wisp); }
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.52*s,0.15,0],1.4,0.1,0.07,veil,true,[0.25,0,0.4*s]); arms.push({A}); }
  function update(t){ root.position.y=0.35+Math.sin(t*1.5)*0.18; orbit.rotation.y=t*0.55; }
  update(0); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 23 BOSS: THE KEELWRIGHT ============
export function makeKeelwright(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x4ce6de,rimK:1.8,roughness:0.75,...o});
  const tar=mk(0x1c2426,{roughness:0.35,metalness:0.25});
  const timber=mk(0x46382c,{roughness:0.85,normalMap:TEX.nStone,ns:1.1});
  const teal=glow(0x42ece4,3.2);
  blob(g,2.4,0.55);
  const root=piv(g,[0,0.1,0]);
  for(const s of[-1,1]) add(root,T(0.46,0.38,1.8,10),tar,[0.68*s,0.9,0]);
  const torso=piv(root,[0,1.75,0]);
  add(torso,E(1.32,1.45,0.95,14,10),tar,[0,1.15,0]);
  add(torso,E(0.85,0.95,0.75,12,8),timber,[0,1.25,0.22]);
  nos(add(torso,E(0.36,0.65,0.22,10,6),teal,[0,1.3,0.92]));
  const head=piv(torso,[0,2.35,0.28]);
  add(head,E(0.46,0.48,0.48,12,8),tar,[0,0.25,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.07,8,6),teal,[0.16*s,0.28,0.42]));
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[1.35*s,1.85,0],1.65,0.28,0.22,tar,true,[0.15,0,0.25*s]); const El=piv(A,[0,-1.65,0],[-0.6,0,0]); add(El,T(0.22,0.18,1.35,8),timber,[0,-0.65,0]); arms.push({A,E:El}); }
  // Massive splintered ship keel beam
  const keel=piv(arms[1].E,[0,-1.25,0.35],[0.2,0,0.95]);
  add(keel,new THREE.BoxGeometry(0.55,4.8,0.42),timber,[0,0.8,0]);
  for(let k=0;k<4;k++) add(keel,Cn(0.14,0.45,5),tar,[0.32*(k%2?1:-1),-0.8+k*0.95,0.15],[0,0,k%2?-0.7:0.7]);
  function update(t){ root.position.y=0.1+Math.abs(Math.sin(t*1.6))*0.08; torso.rotation.z=Math.sin(t*1.6)*0.06; keel.rotation.x=0.2+Math.sin(t*1.6)*0.22; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 24 BOSS: THE LAMPLIGHTER ============
export function makeLamplighter(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffc060,rimK:1.9,roughness:0.55,...o});
  const indigo=mk(0x161b34,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide});
  const iron=mk(0x2c303a,{metalness:0.8,roughness:0.35});
  const lanternG=glow(0xffc254,3.6);
  blob(g,1.9,0.45);
  const root=piv(g,[0,0.12,0]);
  add(root,lathe([[0,0],[1.42,0],[1.5,0.3],[1.15,1.6],[0.82,3.0],[0.58,4.1],[0,4.15]],18),indigo);
  const torso=piv(root,[0,4.0,0]);
  add(torso,E(0.68,0.95,0.48,14,10),indigo,[0,0.5,0]);
  const head=piv(torso,[0,1.3,0.1]);
  add(head,lathe([[0,0],[0.48,0.08],[0.54,0.55],[0.32,1.02],[0,1.18]],14),indigo,[0,-0.05,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.055,8,6),lanternG,[0.12*s,0.48,0.3]));
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.72*s,0.88,0],1.4,0.14,0.1,indigo,true,[0.2,0,0.22*s]); const El=piv(A,[0,-1.4,0],[-0.75,0,0]); add(El,T(0.1,0.08,1.2,8),indigo,[0,-0.6,0]); arms.push({A,E:El}); }
  // Tall wrought-iron lantern staff
  const staff=piv(arms[1].E,[0,-1.15,0.2]);
  add(staff,T(0.05,0.05,4.2,8),iron,[0,0.8,0]);
  add(staff,Tor(0.32,0.04,5,14,PI),iron,[0.32,2.85,0]);
  const cage=piv(staff,[0.62,2.55,0]);
  add(cage,new THREE.CylinderGeometry(0.24,0.18,0.56,8,1,true),iron);
  nos(add(cage,new THREE.SphereGeometry(0.2,10,8),lanternG));
  function update(t){ root.position.y=0.12+Math.sin(t*1.1)*0.07; cage.rotation.z=Math.sin(t*2.1)*0.18; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 25 FINALE BOSS: THE COLOPHON (3-PHASE) ============
export function makeColophon(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffd468,rimK:2.1,roughness:0.42,...o});
  const jet=mk(0x141218,{normalMap:TEX.nFolds,ns:1.4,side:THREE.DoubleSide});
  const gold=mk(0xe6b84c,{metalness:0.9,roughness:0.24,normalMap:TEX.nMetal,ns:0.8});
  const pageG=glow(0xffe08a,2.6), sigG=glow(0xffc848,3.2);
  blob(g,2.5,0.5);
  const root=piv(g,[0,0.18,0]);
  add(root,lathe([[0,0],[1.78,0],[1.88,0.35],[1.5,1.6],[1.08,3.0],[0.78,4.2],[0,4.28]],22),jet);
  add(root,Tor(1.62,0.07,6,28),gold,[0,0.55,0],[PI/2,0,0]);
  add(root,Tor(1.16,0.05,6,24),gold,[0,2.4,0],[PI/2,0,0]);
  const torso=piv(root,[0,4.15,0]);
  add(torso,E(0.92,1.18,0.62,14,10),jet,[0,0.6,0]);
  add(torso,E(0.66,0.85,0.56,12,8),gold,[0,0.66,0.12]);
  for(const s of[-1,1]) add(torso,Cn(0.46,1.05,6),gold,[1.08*s,1.18,0],[0,0,-0.62*s]);
  // Golden masked face + radiant halo
  const head=piv(torso,[0,1.6,0.06]);
  add(head,E(0.32,0.48,0.32,14,10),gold,[0,0.38,0]);
  const halo=piv(head,[0,0.62,-0.1]);
  nos(add(halo,Tor(0.88,0.055,6,28),sigG,[PI/2-0.2,0,0]));
  // Enormous open glowing antique-gold tome in front of torso
  const tome=piv(torso,[0,0.15,1.25],[0.38,0,0]);
  const leftP=piv(tome,[-0.08,0,0],[0,0,0.32]); add(leftP,new THREE.BoxGeometry(1.15,0.14,1.48),gold,[-0.58,0,0]); nos(add(leftP,new THREE.PlaneGeometry(1.02,1.34),pageG,[-0.58,0.08,0],[-PI/2,0,0]));
  const rightP=piv(tome,[0.08,0,0],[0,0,-0.32]); add(rightP,new THREE.BoxGeometry(1.15,0.14,1.48),gold,[0.58,0,0]); nos(add(rightP,new THREE.PlaneGeometry(1.02,1.34),pageG,[0.58,0.08,0],[-PI/2,0,0]));
  // 8 orbiting golden colophon sigil medallions
  const orbit=piv(root,[0,3.6,0]);
  const meds=[];
  for(let k=0;k<8;k++){
    const a=k/8*PI*2;
    const m=nos(add(orbit,Tor(0.34,0.05,5,16),sigG,[Math.cos(a)*2.35,Math.sin(k*1.3)*0.55,Math.sin(a)*2.35],[0,a,0]));
    meds.push(m);
  }
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.96*s,0.92,0],1.4,0.16,0.12,jet,true,[0.45,0,0.15*s]); const El=piv(A,[0,-1.4,0],[-0.85,0,0]); add(El,T(0.11,0.09,1.15,8),gold,[0,-0.55,0]); arms.push({A,E:El}); }
  let phase=0;
  function setPhase(p){
    phase=p|0;
    const ang=phase===0?0.32:phase===1?0.15:0.04;
    leftP.rotation.z=ang; rightP.rotation.z=-ang;
    sigG.color.setHex(phase===2?0xffe896:phase===1?0xffd258:0xffc848).multiplyScalar(phase===2?4.2:phase===1?3.6:3.2);
  }
  function update(t){
    const sp=phase===2?1.35:phase===1?0.9:0.55;
    root.position.y=0.18+Math.sin(t*1.2)*0.1;
    orbit.rotation.y=t*sp;
    halo.rotation.z=t*(0.5+phase*0.4);
    tome.position.y=0.15+Math.sin(t*1.8)*0.08;
    for(let i=0;i<meds.length;i++) meds[i].rotation.x=t*1.2+i;
  }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,setPhase,head,torso,arms};
}
