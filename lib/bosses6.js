// Floors 16-20 bosses: The Psalmist, The Cartographer, The Almoner, The Quietus, The Palinodist.
// Smooth cel-shaded 3D rigs matching the approved concept previews. Origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261224c';
import { add, piv, blob, glow } from './models.js?v=20261224c';
import { cmat, E, T, Cn, Tor, Dome, RB, limb, bakeAO } from './chars.js?v=20261224c';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=18)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };

// ============ FLOOR 16 BOSS: THE PSALMIST ============
export function makePsalmist(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffb8ce,rimK:1.8,roughness:0.55,...o});
  const robe=mk(0x3a2e38,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide});
  const salt=mk(0xf2e4ea,{roughness:0.32}), gold=mk(0xd8b498,{metalness:0.75,roughness:0.35});
  const rose=glow(0xff9eb8,3.0), flame=glow(0xffe0ec,3.4);
  blob(g,2.1,0.45);
  const root=piv(g,[0,0.12,0]);
  add(root,lathe([[0,0],[1.55,0],[1.62,0.3],[1.32,1.5],[0.95,2.9],[0.68,4.0],[0,4.05]],20),robe);
  add(root,lathe([[1.1,0.02],[1.66,0.05],[1.52,0.55],[1.15,0.45]],20),salt);
  const torso=piv(root,[0,3.95,0]);
  add(torso,E(0.68,0.98,0.48,14,10),robe,[0,0.52,0]);
  add(torso,Tor(0.64,0.07,5,18),salt,[0,0.98,0],[PI/2,0,0]);
  const head=piv(torso,[0,1.45,0.05]);
  add(head,E(0.32,0.42,0.34,12,8),mk(0x1a141a),[0,0.35,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.055,8,6),rose,[0.12*s,0.38,0.28]));
  // Crystalline salt-crown halo
  const halo=piv(head,[0,0.92,-0.1]);
  add(halo,Tor(0.85,0.06,6,24),salt);
  for(let k=0;k<7;k++){ const a=(k/6-0.5)*PI*1.1; add(halo,Cn(0.09,0.55+(k===3?0.3:0),5),salt,[Math.sin(a)*0.86,Math.cos(a)*0.86,0],[0,0,-a]); nos(add(halo,new THREE.SphereGeometry(0.06,6,5),flame,[Math.sin(a)*1.18,Math.cos(a)*1.18,0])); }
  // Twin candle staves
  const arms=[]; for(const s of[-1,1]){
    const A=limb(torso,[0.74*s,0.95,0],1.45,0.14,0.11,robe,true,[0.15,0,0.22*s]);
    const El=piv(A,[0,-1.45,0],[-0.6,0,0]); add(El,T(0.1,0.08,1.2,8),robe,[0,-0.6,0]);
    const st=piv(El,[0,-1.15,0.15]); add(st,T(0.05,0.05,3.2,8),gold,[0,0.4,0]);
    add(st,Cn(0.14,0.35,6),salt,[0,2.05,0]); nos(add(st,new THREE.SphereGeometry(0.12,8,6),flame,[0,2.3,0]));
    arms.push({A,E:El,st});
  }
  const ring=nos(add(root,Tor(1.9,0.04,5,32),rose,[0,0.12,0],[PI/2,0,0]));
  function update(t){ root.position.y=0.12+Math.sin(t*1.1)*0.06; halo.rotation.z=Math.sin(t*0.7)*0.08; ring.rotation.z=t*0.4; for(let i=0;i<2;i++) arms[i].A.rotation.x=0.15+Math.sin(t*1.3+i*PI)*0.12; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 17 BOSS: THE CARTOGRAPHER ============
export function makeCartographer(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xf0c878,rimK:1.8,roughness:0.55,...o});
  const cloak=mk(0x16141a,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide});
  const gold=mk(0xd8a848,{metalness:0.86,roughness:0.28,normalMap:TEX.nMetal,ns:0.8});
  const crim=glow(0xff4234,3.2), amber=glow(0xffc864,2.8);
  blob(g,2.1,0.45);
  const root=piv(g,[0,0.14,0]);
  add(root,lathe([[0,0],[1.65,0],[1.72,0.35],[1.3,1.5],[0.92,2.8],[0.68,3.8],[0,3.85]],20),cloak);
  add(root,Tor(1.45,0.05,5,24),gold,[0,0.45,0],[PI/2,0,0]);
  add(root,Tor(0.95,0.04,5,20),gold,[0,2.6,0],[PI/2,0,0]);
  const torso=piv(root,[0,3.75,0]);
  add(torso,E(0.75,0.95,0.52,14,10),cloak,[0,0.5,0]);
  const head=piv(torso,[0,1.25,0.12]);
  add(head,lathe([[0,0],[0.52,0.08],[0.58,0.55],[0.38,1.02],[0,1.18]],16),cloak,[0,-0.05,0]);
  add(head,Tor(0.46,0.04,5,18),gold,[0,0.45,0.22],[0.2,0,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.055,8,6),amber,[0.13*s,0.48,0.32]));
  // Twin rotating brass astrolabes
  const astros=[]; const arms=[];
  for(const s of[-1,1]){
    const A=limb(torso,[0.8*s,0.88,0],1.4,0.15,0.11,cloak,true,[0.25,0,0.32*s]);
    const El=piv(A,[0,-1.4,0],[-0.75,0,0]); add(El,T(0.11,0.09,1.15,8),cloak,[0,-0.55,0]);
    const as=piv(El,[0,-1.25,0.28]);
    add(as,Tor(0.62,0.06,6,22),gold); add(as,Tor(0.42,0.04,5,18),gold,[0,0,0],[PI/3,0.4,0]);
    nos(add(as,new THREE.SphereGeometry(0.14,8,6),crim));
    astros.push(as); arms.push({A,E:El});
  }
  function update(t){ root.position.y=0.14+Math.sin(t*1.2)*0.08; astros[0].rotation.z=t*1.4; astros[1].rotation.z=-t*1.4; astros[0].rotation.y=Math.sin(t)*0.4; astros[1].rotation.y=-Math.sin(t)*0.4; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 18 BOSS: THE ALMONER ============
export function makeAlmoner(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xf0c858,rimK:1.8,roughness:0.45,...o});
  const verdi=mk(0x3a5c52,{metalness:0.6,roughness:0.4,normalMap:TEX.nMetal,ns:1.0});
  const gold=mk(0xd8a842,{metalness:0.88,roughness:0.26,normalMap:TEX.nMetal,ns:0.8});
  const molten=glow(0xffc438,3.4);
  blob(g,2.2,0.5);
  const root=piv(g,[0,0.1,0]);
  add(root,lathe([[0,0],[1.5,0],[1.55,0.3],[1.32,1.5],[1.05,2.7],[0.88,3.5],[0,3.55]],18),verdi);
  add(root,Tor(1.38,0.07,6,22),gold,[0,0.5,0],[PI/2,0,0]);
  const torso=piv(root,[0,3.45,0]);
  add(torso,E(1.05,1.15,0.72,14,10),verdi,[0,0.62,0]);
  add(torso,E(0.82,0.75,0.65,12,8),gold,[0,0.72,0.12]);
  for(const s of[-1,1]) add(torso,Dome(0.56,12,8),gold,[1.12*s,1.15,0],[0,0,-0.3*s]);
  const head=piv(torso,[0,1.62,0.06]);
  add(head,E(0.36,0.48,0.38,12,8),verdi,[0,0.32,0]);
  add(head,Cn(0.14,0.6,6),gold,[0,0.88,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.06,8,6),molten,[0.13*s,0.36,0.34]));
  // Twin glowing alms bowls
  const bowls=[]; const arms=[];
  for(const s of[-1,1]){
    const A=limb(torso,[1.18*s,0.95,0],1.45,0.2,0.16,verdi,true,[0.2,0,0.28*s]);
    const El=piv(A,[0,-1.45,0],[-0.85,0,0]); add(El,T(0.15,0.12,1.2,8),gold,[0,-0.6,0]);
    const bw=piv(El,[0,-1.25,0.25]);
    add(bw,lathe([[0,0],[0.52,0.05],[0.68,0.38],[0.62,0.42],[0.45,0.18],[0,0.12]],16),gold);
    nos(add(bw,new THREE.SphereGeometry(0.36,10,8),molten,[0,0.34,0]));
    bowls.push(bw); arms.push({A,E:El});
  }
  function update(t){ root.position.y=0.1+Math.sin(t*1.4)*0.05; for(let i=0;i<2;i++){ bowls[i].rotation.y=t*(i?1:-1); arms[i].A.rotation.x=0.2+Math.sin(t*1.6+i*PI)*0.15; } }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 19 BOSS: THE QUIETUS ============
export function makeQuietus(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xb89cf0,rimK:2.0,roughness:0.65,...o});
  const voidM=mk(0x140e20,{normalMap:TEX.nFolds,ns:1.4,side:THREE.DoubleSide});
  const mist=new THREE.MeshStandardMaterial({color:0x5a4684,emissive:0x362460,emissiveIntensity:0.8,transparent:true,opacity:0.65,roughness:0.6,side:THREE.DoubleSide});
  const eye=glow(0xe0d0ff,3.6), ringG=glow(0xa688e8,2.6);
  blob(g,2.0,0.4);
  const root=piv(g,[0,0.22,0]);
  add(root,lathe([[0,0.2],[1.45,0],[1.2,1.1],[1.35,2.2],[0.88,3.4],[0.56,4.4],[0,4.55]],20),voidM);
  add(root,lathe([[1.2,0.1],[1.78,0.45],[1.5,1.6],[1.65,2.7],[1.05,3.7]],20),mist);
  const torso=piv(root,[0,4.2,0]);
  const head=piv(torso,[0,0.45,0.08]);
  add(head,E(0.4,0.52,0.42,12,8),voidM,[0,0.38,0]);
  for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.065,8,6),eye,[0.13*s,0.42,0.38]));
  const rings=[];
  for(let k=0;k<3;k++){ const rg=nos(add(root,Tor(1.6+k*0.35,0.04,5,28),ringG,[0,1.4+k*1.1,0],[PI/2+0.25*(k-1),0,0])); rings.push(rg); }
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.58*s,0.2,0],1.5,0.12,0.08,voidM,true,[0.2,0,0.35*s]); arms.push({A}); }
  function update(t){ root.position.y=0.22+Math.sin(t*1.3)*0.16; for(let i=0;i<3;i++){ rings[i].rotation.z=t*(0.5+i*0.25)*(i%2?-1:1); rings[i].scale.setScalar(0.95+0.08*Math.sin(t*2+i)); } }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 20 BOSS: THE PALINODIST ============
export function makePalinodist(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xff7484,rimK:1.8,roughness:0.42,...o});
  const wine=mk(0x5a1424,{metalness:0.55,roughness:0.35,normalMap:TEX.nMetal,ns:0.9});
  const ivory=mk(0xeee4d4,{roughness:0.35}), bronze=mk(0xb88648,{metalness:0.82,roughness:0.3});
  const bladeG=glow(0xff4258,3.2);
  blob(g,2.0,0.45);
  const root=piv(g,[0,0.1,0]);
  add(root,lathe([[0,0],[1.2,0],[1.25,0.4],[0.95,1.6],[0.72,2.8],[0,2.85]],18),wine);
  const torso=piv(root,[0,2.8,0]);
  add(torso,E(0.84,1.15,0.56,14,10),wine,[0,0.6,0]);
  add(torso,E(0.6,0.7,0.52,12,8),bronze,[0,0.68,0.1]);
  for(const s of[-1,1]) add(torso,Cn(0.42,0.85,6),ivory,[0.95*s,1.15,0],[0,0,-0.65*s]);
  // Split ivory mask helm
  const head=piv(torso,[0,1.55,0.05]);
  for(const s of[-1,1]){ add(head,E(0.22,0.44,0.3,10,8),ivory,[0.14*s,0.35,0.04]); nos(add(head,new THREE.SphereGeometry(0.05,6,5),bladeG,[0.14*s,0.38,0.32])); }
  // Twin-ended crimson crescent glaive
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.92*s,0.95,0],1.4,0.15,0.12,wine,true,[0.2,0,0.22*s]); const El=piv(A,[0,-1.4,0],[-0.7,0,0]); add(El,T(0.11,0.09,1.2,8),bronze,[0,-0.6,0]); arms.push({A,E:El}); }
  const glaive=piv(arms[1].E,[0,-1.25,0.2],[0.3,0,0.6]);
  add(glaive,T(0.05,0.05,4.2,8),bronze);
  for(const s of[-1,1]){ const bl=nos(add(glaive,Tor(0.95,0.08,5,18,PI*0.75),bladeG,[0,1.9*s,0],[0,0,s>0?-0.4:PI-0.4])); bl.scale.set(1,1.3,0.5); }
  function update(t){ root.position.y=0.1+Math.sin(t*1.6)*0.06; glaive.rotation.x=0.3+Math.sin(t*2.1)*0.45; torso.rotation.y=Math.sin(t*1.1)*0.18; }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}
