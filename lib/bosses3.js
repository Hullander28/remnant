// Floors 9-10 bosses and enemies. Same kit as lib/bosses.js. Origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213g';
import { add, piv, blob, glow } from './models.js?v=20261213g';
import { cmat, E, T, Te, Cn, Tor, Cp, Dome, RB, limb, bakeAO, tube } from './chars.js?v=20261213g';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };
const OC=(r,h)=>new THREE.ConeGeometry(r,h,14,1,true);

// ============ FLOOR 9 BOSS: THE DROWNED ARCHIVIST (waterlogged scholar, ribcage of shelves, chained tome, lantern of sea-glass) ============
export function makeArchivist(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9afff0,rimK:2.1,roughness:0.6,...o});
  const robe=mk(0x3f8a92,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), robe2=mk(0x5cb0a8,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), wood=mk(0x8a6040,{map:TEX.wood}), brass=mk(0xb08a3a,{metalness:0.75,roughness:0.35,normalMap:TEX.nMetal,ns:1.0}), skin=mk(0xd0e8dc,{roughness:0.45}), page=mk(0xfff0cc,{side:THREE.DoubleSide,roughness:0.9}), weed=mk(0x2f6a3a,{side:THREE.DoubleSide});
  const sea=glow(0x6af0d8,3.2), ink=glow(0x4aa8ff,2.6);
  blob(g,2.4,0.45);
  const root=piv(g,[0,0.4,0]);
  add(root,lathe([[0,0],[1.7,0],[1.9,0.4],[1.6,1.6],[1.3,3.0],[1.0,4.0],[0,4.0]],24),robe,[0,0,0]);
  nos(add(root,Tor(1.82,0.05,5,40),sea,[0,0.25,0],[PI/2,0,0])); nos(add(root,Tor(1.12,0.04,5,32),sea,[0,3.6,0],[PI/2,0,0]));
  for(let i=0;i<12;i++){ const a=i/12*PI*2; add(root,Cn(0.22,1.2+(i%3)*0.5,4),weed,[Math.sin(a)*1.6,0.4,Math.cos(a)*1.6],[PI+Math.cos(a)*0.2,0,Math.sin(a)*0.2]); }
  const torso=piv(root,[0,4.0,0]); add(torso,E(1.2,0.9,0.8,16,10),robe2,[0,0.5,0]);
  // ribcage of shelves: open chest with a little bookcase
  add(torso,new THREE.BoxGeometry(1.1,1.2,0.4),wood,[0,0.5,0.55]); for(let r=0;r<2;r++) for(let k=0;k<5;k++) add(torso,new THREE.BoxGeometry(0.16,0.42,0.22),[robe2,page,brass,wood,robe][(k+r)%5],[-0.38+k*0.19,0.22+r*0.55,0.72]);
  nos(add(torso,new THREE.SphereGeometry(0.16,10,8),sea,[0,1.15,0.78]));
  for(let k=0;k<6;k++) add(torso,Tor(0.95,0.06,5,20,PI),wood,[0,0.1+k*0.22,0.05],[0,0,0],[1,1,0.9]);
  const head=piv(torso,[0,1.45,0.1]); add(head,E(0.48,0.6,0.5,14,10),skin,[0,0.35,0]); add(head,Dome(0.7,1,1.25,1,16),robe,[0,0.25,-0.1]); add(head,Cn(0.35,1.3,8),robe,[0,1.3,-0.5],[-0.7,0,0]);
  for(const s of [-1,1]){ nos(add(head,new THREE.SphereGeometry(0.075,8,6),sea,[0.18*s,0.4,0.43])); add(head,Tor(0.13,0.025,4,14),brass,[0.18*s,0.4,0.44]); }
  for(let k=0;k<6;k++) add(head,Cn(0.04,0.6+k*0.06,4),weed,[-0.3+k*0.12,0.0,0.36],[PI,0,0]);
  const arms=[];
  for(const s of [-1,1]){ const A=limb(torso,[1.15*s,0.8,0],1.6,0.22,0.18,robe,true,[0.2,0,0.35*s]); add(A,OC(0.6,0.9),robe2,[0,-1.2,0]); const El=piv(A,[0,-1.6,0],[-0.8,0,0]); add(El,T(0.13,0.1,1.5,8),skin,[0,-0.75,0]); const hnd=piv(El,[0,-1.6,0]); add(hnd,E(0.2,0.2,0.15,8,6),skin); for(let f=0;f<4;f++) add(hnd,Cn(0.03,0.45,4),skin,[(f-1.5)*0.08,-0.3,0.05],[PI,0,0]); arms.push({A,E:El,hand:hnd}); }
  // the chained tome (right hand) and sea-glass lantern (left hand)
  const tome=piv(arms[1].hand,[0,-0.8,0.3]); add(tome,new THREE.BoxGeometry(1.1,1.4,0.35),robe2); add(tome,new THREE.BoxGeometry(1.0,1.3,0.38),page,[0.06,0,0]); for(const y of [-0.45,0.45]) add(tome,new THREE.BoxGeometry(1.14,0.08,0.4),brass,[0,y,0]); nos(add(tome,new THREE.CircleGeometry(0.22,16),ink,[0,0,0.19]));
  const chain=[]; for(let k=0;k<5;k++) chain.push(add(arms[1].hand,Tor(0.07,0.02,4,10),brass,[0,-0.12-k*0.14,0.15],[0,k%2?PI/2:0,0]));
  const lan=piv(arms[0].hand,[0,-0.6,0.1]); add(lan,T(0.18,0.22,0.5,8),brass); nos(add(lan,new THREE.SphereGeometry(0.2,10,8),sea,[0,0,0])); add(lan,Cn(0.24,0.25,8),brass,[0,0.36,0]); add(lan,Tor(0.12,0.02,4,10),brass,[0,0.55,0]);
  // drifting pages
  const pages=[]; for(let i=0;i<8;i++){ const p=piv(g,[0,0,0]); nos(add(p,new THREE.PlaneGeometry(0.45,0.6),page,[2.4,0,0],[0.3,0.4,0.2])); pages.push(p); }
  function update(t){ const b=Math.sin(t*0.8); root.position.y=0.4+b*0.08; torso.rotation.z=Math.sin(t*0.5)*0.04; head.rotation.y=Math.sin(t*0.4)*0.22; tome.rotation.z=Math.sin(t*1.1)*0.1; lan.rotation.z=Math.sin(t*1.3)*0.15;
    pages.forEach((p,i)=>{ p.position.y=2.5+i*0.45+Math.sin(t*0.9+i)*0.3; p.rotation.y=t*(0.25+i*0.04)+i*0.8; }); }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}

// ============ FLOOR 10 BOSS: THE EMBER PRELATE (gilded vestments, collection-plate crozier; phase 2: burning wings + exposed ember ribcage) ============
export function makePrelate(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffa040,rimK:1.6,roughness:0.6,...o});
  const robe=mk(0x5a0d14,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), robe2=mk(0x8a1a1a,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), gold=mk(0xd8a83a,{metalness:0.85,roughness:0.28,normalMap:TEX.nMetal,ns:1.0}), char=mk(0x1a1210,{roughness:0.8}), bone=mk(0xd8c8a8,{roughness:0.6}), white=mk(0xe8dcc8,{normalMap:TEX.nFolds,ns:1.1,side:THREE.DoubleSide});
  const ember=glow(0xff7a1c,2.6), fire=glow(0xffc050,3.0);
  blob(g,2.4,0.45);
  const root=piv(g,[0,0.3,0]);
  add(root,lathe([[0,0],[1.8,0],[1.9,0.3],[1.55,1.8],[1.25,3.4],[1.05,4.2],[0,4.2]],24),robe,[0,0,0]);
  add(root,new THREE.BoxGeometry(0.9,3.8,0.08),white,[0,2.1,1.32],[0.22,0,0]); for(let k=0;k<4;k++) add(root,new THREE.BoxGeometry(0.95,0.08,0.1),gold,[0,0.5+k*1.0,1.25+k*0.02-k*0.22*0.0],[0.22,0,0]);
  for(let i=0;i<14;i++){ const a=i/14*PI*2; nos(add(root,new THREE.SphereGeometry(0.07,6,5),ember,[Math.sin(a)*1.85,0.15,Math.cos(a)*1.85])); }
  const torso=piv(root,[0,4.2,0]); add(torso,E(1.25,0.95,0.85,16,10),robe2,[0,0.5,0]); add(torso,Tor(1.0,0.12,6,22),gold,[0,0.95,0],[PI/2,0,0],[1.25,1,1]);
  // mantle + embroidered cross-free sunburst
  add(torso,Dome(1.5,1,0.55,1,18),gold,[0,0.75,0]); nos(add(torso,new THREE.CircleGeometry(0.32,18),fire,[0,0.6,0.88]));
  for(let k=0;k<12;k++){ const a=k/12*PI*2; add(torso,new THREE.BoxGeometry(0.06,0.3,0.04),gold,[Math.cos(a)*0.45,0.6+Math.sin(a)*0.45,0.86],[0,0,a+PI/2]); }
  // exposed ember ribs (phase 2)
  const ribs=piv(torso,[0,0.5,0.6]); for(let k=0;k<4;k++) add(ribs,Tor(0.55-k*0.05,0.06,5,16,PI),bone,[0,0.45-k*0.25,0],[0,0,PI]); nos(add(ribs,new THREE.SphereGeometry(0.28,10,8),fire,[0,0.15,-0.1])); ribs.visible=false;
  const head=piv(torso,[0,1.45,0.05]); add(head,E(0.45,0.55,0.45,14,10),char,[0,0.35,0]); for(const s of [-1,1]) nos(add(head,new THREE.SphereGeometry(0.07,8,6),fire,[0.16*s,0.4,0.38]));
  // tall mitre with a flame slot
  add(head,lathe([[0,0],[0.52,0],[0.58,0.5],[0.46,1.3],[0.2,1.85],[0,1.95]],18),gold,[0,0.6,-0.02]); nos(add(head,new THREE.PlaneGeometry(0.16,1.1),fire,[0,1.4,0.42],[-0.12,0,0]));
  add(head,Tor(0.5,0.06,5,20),gold,[0,0.62,0],[PI/2,0,0]);
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[1.2*s,0.8,0],1.6,0.24,0.2,robe2,true,[0.2,0,0.35*s]); add(A,OC(0.65,1.0),white,[0,-1.2,0]); const El=piv(A,[0,-1.6,0],[-0.8,0,0]); add(El,T(0.14,0.11,1.5,8),robe2,[0,-0.75,0]); const hnd=piv(El,[0,-1.6,0]); add(hnd,E(0.2,0.2,0.16,8,6),char); arms.push({A,E:El,hand:hnd}); }
  // crozier topped with a molten collection plate
  const cro=piv(arms[1].hand,[0,0,0.05]); add(cro,T(0.07,0.07,5.2,8),gold,[0,0.4,0]); add(cro,T(0.7,0.55,0.18,24),gold,[0,3.1,0],[PI/2,0,0]); nos(add(cro,new THREE.CircleGeometry(0.52,24),ember,[0,3.1,0.1])); add(cro,Tor(0.7,0.06,5,24),gold,[0,3.1,0]);
  for(let k=0;k<5;k++) nos(add(cro,Cn(0.08,0.4,5),fire,[Math.cos(k)*0.3,3.1+Math.sin(k)*0.3,0.18],[PI/2,0,0]));
  // phase 2 wings of flame
  const wingM=new THREE.MeshBasicMaterial({color:new THREE.Color(1,0.6,0.14).multiplyScalar(2.2),transparent:true,opacity:0.85,depthWrite:false,blending:THREE.AdditiveBlending}); const wings=[]; for(const s of [-1,1]){ const w=piv(torso,[0.5*s,1.0,-0.6]); for(let k=0;k<6;k++){ const fm=new THREE.Mesh(new THREE.ConeGeometry(0.28,2.4-k*0.25,8),wingM); fm.position.set(s*(0.5+k*0.5),0.4+k*0.35,-0.2); fm.rotation.set(0,0,-s*(0.9+k*0.12)); nos(fm); w.add(fm); } w.visible=false; wings.push(w); }
  function setPhase(p){ o.phase=p?1:0; ribs.visible=!!p; wings.forEach(w=>w.visible=!!p); }
  function update(t){ const b=Math.sin(t*0.9); root.position.y=0.3+b*0.06; torso.rotation.z=Math.sin(t*0.5)*0.035; head.rotation.y=Math.sin(t*0.4)*0.2; cro.rotation.z=Math.sin(t*0.7)*0.06; wings.forEach((w,i)=>{ w.rotation.y=(i?-1:1)*(0.2+Math.sin(t*2.2)*0.12); }); }
  update(0); bakeAO(g,10); const o={group:wrap(g,1),update,head,torso,arms,setPhase,phase:0}; return o;
}

// ============ ENEMIES ============
export function makeScribe(){ // F9: drowned scribe -- hunched, dripping robe, quill-lance, ink lantern
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x6af0d8,rimK:1.3,roughness:0.8,...o});
  const robe=mk(0x24505a,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), skin=mk(0x9ab8a8), brass=mk(0xb08a3a,{metalness:0.7,roughness:0.35}), quill=mk(0xe8e0c8,{side:THREE.DoubleSide}); const sea=glow(0x6af0d8,2.6), ink=glow(0x2a8aff,2.4);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.0,0]); add(hips,lathe([[0,0],[0.62,0],[0.66,0.2],[0.5,0.8],[0.36,1.3],[0,1.3]],16),robe);
  for(let k=0;k<8;k++){ const a=k/8*PI*2; add(hips,Cn(0.08,0.4,4),robe,[Math.sin(a)*0.6,0.05,Math.cos(a)*0.6],[PI,0,0]); }
  const torso=piv(hips,[0,1.2,0],[0.45,0,0]); add(torso,E(0.42,0.4,0.36,12,9),robe,[0,0.2,0]);
  const head=piv(torso,[0,0.55,0.12],[-0.35,0,0]); add(head,E(0.2,0.24,0.2,10,8),skin,[0,0.08,0]); add(head,Dome(0.3,1,1.25,1,12),robe,[0,0.08,-0.04]); add(head,Cn(0.14,0.6,6),robe,[0,0.45,-0.25],[-1.1,0,0]); for(const s of [-1,1]) nos(add(head,new THREE.SphereGeometry(0.035,6,5),sea,[0.08*s,0.1,0.18]));
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.42*s,0.32,0],0.6,0.09,0.07,robe,true,[-0.5,0,0.2*s]); const El=piv(A,[0,-0.6,0],[-0.6,0,0]); add(El,T(0.06,0.05,0.6,6),skin,[0,-0.3,0]); arms.push({A,E:El}); }
  const lance=piv(arms[1].E,[0,-0.65,0]); add(lance,T(0.03,0.03,1.6,6),brass,[0,0.2,0.0],[PI/2,0,0]); add(lance,Cn(0.06,0.45,6),brass,[0,0.2,0.95],[PI/2,0,0]); nos(add(lance,new THREE.PlaneGeometry(0.22,0.8),quill,[0,0.32,-0.55],[PI/2,0,0.3])); nos(add(lance,new THREE.SphereGeometry(0.05,6,5),ink,[0,0.2,1.2]));
  const lan=piv(arms[0].E,[0,-0.75,0]); add(lan,T(0.08,0.1,0.22,8),brass); nos(add(lan,new THREE.SphereGeometry(0.09,8,6),sea)); add(lan,Cn(0.11,0.12,8),brass,[0,0.16,0]);
  function update(t){ const w=Math.sin(t*1.4); torso.rotation.z=w*0.05; head.rotation.y=Math.sin(t*0.8)*0.3; lan.rotation.z=w*0.25; arms[0].A.rotation.x=-0.5+w*0.1; }
  update(0); bakeAO(g,1.8); return {group:wrap(g,0.66),update,head,arms};
}
export function makePenitent(){ // F10: cinder penitent -- hooded, chained, swinging a coal censer-flail
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffa040,rimK:1.3,roughness:0.85,...o});
  const sack=mk(0x4a3a2a,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), skin=mk(0x6a4a3a), iron=mk(0x2a2624,{metalness:0.6,roughness:0.5}), char=mk(0x161010); const ember=glow(0xff7a1c,2.6), fire=glow(0xffc050,3.0);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.85,0]); const legs=[]; for(const s of [-1,1]){ const L=limb(hips,[0.18*s,0,0],0.85,0.11,0.09,sack,true); legs.push(L); }
  add(hips,lathe([[0,-0.2],[0.42,-0.2],[0.5,-0.7],[0,-0.7]],14),sack,[0,0,0]);
  const torso=piv(hips,[0,0.05,0],[0.3,0,0]); add(torso,Te(0.34,0.4,0.85,1.0,0.75,12),sack,[0,0.42,0]); for(let k=0;k<3;k++) add(torso,Tor(0.38,0.035,4,16),iron,[0,0.2+k*0.25,0],[PI/2,0.3*k,0.4]);
  for(let k=0;k<5;k++) nos(add(torso,new THREE.SphereGeometry(0.05,6,5),ember,[(k-2)*0.12,0.3+((k*3)%4)*0.12,0.33]));
  const head=piv(torso,[0,0.95,0.08],[-0.3,0,0]); add(head,Dome(0.3,1,1.4,1,12),sack,[0,0.05,0]); add(head,Cn(0.22,0.55,8),sack,[0,0.5,-0.08],[-0.3,0,0]); add(head,E(0.17,0.2,0.12,10,8),char,[0,0.05,0.12]); for(const s of [-1,1]) nos(add(head,new THREE.SphereGeometry(0.03,6,5),fire,[0.07*s,0.08,0.22]));
  const arms=[]; for(const s of [-1,1]){ const A=limb(torso,[0.45*s,0.75,0],0.7,0.09,0.07,skin,true,[-0.4,0,0.25*s]); const El=piv(A,[0,-0.7,0],[-0.5,0,0]); add(El,T(0.07,0.05,0.65,6),skin,[0,-0.33,0]); add(El,Tor(0.08,0.025,4,10),iron,[0,-0.1,0],[PI/2,0,0]); arms.push({A,E:El}); }
  const fl=piv(arms[1].E,[0,-0.7,0]); const ch=[]; for(let k=0;k<4;k++) ch.push(add(fl,Tor(0.05,0.015,4,8),iron,[0,-k*0.1,0],[0,k%2?PI/2:0,0])); const cen=piv(fl,[0,-0.5,0]); add(cen,lathe([[0,-0.18],[0.17,-0.1],[0.2,0.05],[0.12,0.16],[0,0.18]],12),iron); nos(add(cen,new THREE.SphereGeometry(0.12,8,6),ember)); for(let k=0;k<4;k++) nos(add(cen,Cn(0.05,0.22,5),fire,[Math.cos(k*1.6)*0.08,0.25,Math.sin(k*1.6)*0.08]));
  function update(t){ const w=Math.sin(t*1.6); torso.rotation.z=w*0.04; head.rotation.y=Math.sin(t*0.7)*0.25; fl.rotation.x=Math.sin(t*2.4)*0.6; arms[1].A.rotation.x=-0.4+Math.sin(t*2.4)*0.15; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.68),update,legs,head,arms};
}
