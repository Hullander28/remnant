// Floors 13-15 bosses and enemies (PREVIEW, gameF only). Same kit as lib/bosses4.js. Origin = feet, facing +Z.
import * as THREE from 'three';
import { TEX } from './textures.js?v=20261213z';
import { add, piv, blob, glow } from './models.js?v=20261213z';
import { cmat, E, T, Cn, Tor, Dome, RB, limb, bakeAO } from './chars.js?v=20261213z';
const PI=Math.PI; const nos=m=>{ m.castShadow=false; return m; };
const lathe=(pts,seg=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const wrap=(g,s)=>{ g.scale.setScalar(s); const w=new THREE.Group(); w.add(g); return w; };
const mirrorMat=()=>new THREE.MeshStandardMaterial({color:0xdce8f8,metalness:1,roughness:0.08,emissive:0x5a8ad8,emissiveIntensity:0.45});

// ============ FLOOR 13 BOSS: THE VANITY (a towering silver-gowned noble whose face is a hand mirror; shards of glass orbit her) ============
// Splits into glass reflections (makeReflection) at 66% and 33% HP.
export function makeVanity(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9ad8ff,rimK:1.9,roughness:0.55,...o});
  const gown=mk(0xd8d4e4,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), gown2=mk(0x5a4a7a,{normalMap:TEX.nFolds,ns:1.2,side:THREE.DoubleSide}), gold=mk(0xd8b050,{metalness:0.85,roughness:0.3,normalMap:TEX.nMetal,ns:0.8}), skin=mk(0xe8e0ea,{roughness:0.45});
  const mir=mirrorMat(), shardM=mirrorMat(); const eye=glow(0xbfe8ff,3.2), vio=glow(0xb48aff,2.6);
  blob(g,2.0,0.45);
  const root=piv(g,[0,0.15,0]);
  add(root,lathe([[0,0],[1.55,0],[1.62,0.25],[1.3,1.4],[0.9,2.8],[0.62,3.9],[0,3.95]],24),gown);
  add(root,lathe([[1.0,0.02],[1.66,0.04],[1.58,0.5],[1.1,0.45]],24),gown2,[0,0,0]);  // violet hem
  for(let i=0;i<12;i++){ const a=i/12*PI*2; add(root,new THREE.BoxGeometry(0.06,2.6,0.03),gold,[Math.sin(a)*1.1,1.6,Math.cos(a)*1.1],[0.22*Math.cos(a),a,-0.22*Math.sin(a)]); }
  for(let k=0;k<4;k++) add(root,Tor(1.5-k*0.2,0.04,5,28),gold,[0,0.3+k*0.9,0],[PI/2,0,0],[1,1,1]);
  const torso=piv(root,[0,3.9,0]); add(torso,E(0.62,0.95,0.45,16,10),gown2,[0,0.5,0]); add(torso,Tor(0.58,0.05,5,20),gold,[0,0.05,0],[PI/2,0,0]);
  for(let k=0;k<5;k++) add(torso,new THREE.SphereGeometry(0.06,8,6),gold,[0,0.25+k*0.2,0.44-k*0.02]);
  // high lace collar: fan of thin plates
  for(let k=0;k<9;k++){ const a=(k/8-0.5)*PI*1.2; add(torso,new THREE.PlaneGeometry(0.32,0.9),gown,[Math.sin(a)*0.5,1.55,-0.12+Math.cos(a)*-0.05],[-0.35,a,0]); }
  const head=piv(torso,[0,1.45,0.05]); add(head,T(0.1,0.12,0.35,10),skin,[0,0.05,0]);
  // mirror face: gilt oval frame + mirror disc + two cold eyes glowing through the glass
  const face=piv(head,[0,0.75,0.05]); add(face,new THREE.CylinderGeometry(0.5,0.5,0.06,28),mir,[0,0,0.02],[PI/2,0,0],[0.82,1,1.12]); add(face,Tor(0.5,0.07,6,30),gold,[0,0,0.03],[0,0,0],[0.82,1.12,1]);
  for(let k=0;k<10;k++){ const a=k/10*PI*2; add(face,new THREE.SphereGeometry(0.05,6,5),gold,[Math.cos(a)*0.46,Math.sin(a)*0.6,0.06]); }
  for(const s of[-1,1]) nos(add(face,new THREE.SphereGeometry(0.06,8,6),eye,[0.14*s,0.08,0.08]));
  add(face,Cn(0.09,0.5,6),gold,[0,0.82,0.02]); for(const s of[-1,1]) add(face,Cn(0.06,0.32,5),gold,[0.26*s,0.66,0.02],[0,0,-0.5*s]);
  // shard crown: floating mirror shards in a halo behind the head
  const halo=piv(head,[0,0.85,-0.35]); const shards=[]; for(let k=0;k<9;k++){ const a=k/9*PI*2; const m=add(halo,new THREE.ConeGeometry(0.12,0.7,3),shardM,[Math.cos(a)*1.0,Math.sin(a)*1.0,0],[0,0,a-PI/2]); shards.push(m); }
  add(halo,Tor(1.0,0.025,4,40),gold,[0,0,0]);
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.62*s,1.05,0],1.4,0.13,0.1,gown2,true,[0.15,0,0.25*s]); add(A,lathe([[0.12,0],[0.34,-0.5],[0.42,-1.2],[0.15,-1.3]],14),gown,[0,-0.1,0]); const El=piv(A,[0,-1.4,0],[-0.7,0,0]); add(El,T(0.09,0.07,1.25,10),skin,[0,-0.62,0]); const hnd=piv(El,[0,-1.3,0]); add(hnd,E(0.12,0.15,0.08,8,6),skin); for(let f=0;f<4;f++) add(hnd,Cn(0.02,0.3,4),skin,[(f-1.5)*0.05,-0.2,0.03],[PI,0,0]); arms.push({A,E:El,hand:hnd}); }
  // hand mirror sceptre (right)
  const sc=piv(arms[1].hand,[0,-0.15,0.08]); add(sc,T(0.04,0.04,1.6,8),gold,[0,0.2,0]); const sm=piv(sc,[0,1.15,0]); add(sm,new THREE.CylinderGeometry(0.34,0.34,0.05,24),mir,[0,0,0],[PI/2,0,0],[0.8,1,1.1]); add(sm,Tor(0.34,0.05,5,24),gold,[0,0,0],[0,0,0],[0.8,1.1,1]); nos(add(sm,new THREE.SphereGeometry(0.08,8,6),vio,[0,-0.42,0]));
  // orbiting shards around the skirt
  const orbit=piv(root,[0,2.2,0]); for(let k=0;k<5;k++){ const a=k/5*PI*2; add(orbit,new THREE.ConeGeometry(0.16,0.8,3),shardM,[Math.cos(a)*2.1,Math.sin(k*1.7)*0.4,Math.sin(a)*2.1],[0.4,a,0.3]); }
  function update(t){ const b=Math.sin(t*0.9); root.position.y=0.15+b*0.06; torso.rotation.z=Math.sin(t*0.5)*0.04; head.rotation.y=Math.sin(t*0.4)*0.25; halo.rotation.z=t*0.35; orbit.rotation.y=t*0.6; sm.rotation.y=Math.sin(t*1.2)*0.4; shardM.emissiveIntensity=0.5+0.25*Math.sin(t*3); }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}
// Glass reflection of the Vanity: same silhouette, cheap (few meshes), translucent cyan. Spawned as a split clone.
export function makeReflection(){
  const g=new THREE.Group(); const glass=new THREE.MeshStandardMaterial({color:0x9ad8ff,emissive:0x4a9aff,emissiveIntensity:0.8,metalness:0.6,roughness:0.1,transparent:true,opacity:0.6,depthWrite:false}); const eye=glow(0xe0f4ff,3.4);
  blob(g,1.1,0.35);
  const root=piv(g,[0,0.1,0]); add(root,lathe([[0,0],[0.8,0],[0.84,0.15],[0.66,0.8],[0.45,1.5],[0.3,2.05],[0,2.08]],16),glass);
  const torso=piv(root,[0,2.05,0]); add(torso,E(0.32,0.5,0.24,12,8),glass,[0,0.25,0]);
  const head=piv(torso,[0,0.85,0]); add(head,new THREE.CylinderGeometry(0.26,0.26,0.04,20),glass,[0,0,0.03],[PI/2,0,0],[0.82,1,1.12]); add(head,Tor(0.26,0.035,5,20),glass,[0,0,0.03],[0,0,0],[0.82,1.12,1]); for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.035,6,5),eye,[0.07*s,0.04,0.06]));
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.33*s,0.55,0],0.75,0.07,0.05,glass,true,[0.15,0,0.25*s]); const El=piv(A,[0,-0.75,0],[-0.7,0,0]); add(El,T(0.05,0.04,0.7,8),glass,[0,-0.35,0]); arms.push({A,E:El}); }
  const shard=piv(arms[1].E,[0,-0.75,0.05]); add(shard,new THREE.ConeGeometry(0.07,0.7,3),glass,[0,-0.3,0],[PI,0,0]);
  function update(t){ root.position.y=0.1+Math.sin(t*1.7)*0.05; head.rotation.y=Math.sin(t*0.8)*0.3; glass.opacity=0.5+0.15*Math.sin(t*4); }
  update(0); return {group:wrap(g,1),update,head,torso,arms,legs:[]};
}
// F13 enemy: Mirrorling -- porcelain mannequin with an oval mirror for a face and a glass-shard knife. Mirrors your moves.
export function makeMirrorling(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x9ad8ff,rimK:1.4,roughness:0.4,...o});
  const porc=mk(0xe8e4ee,{roughness:0.3}), joint=mk(0x5a4a7a), gold=mk(0xd8b050,{metalness:0.85,roughness:0.3}); const mir=mirrorMat(); const eye=glow(0xbfe8ff,3);
  blob(g,0.85,0.5);
  const hips=piv(g,[0,0.95,0]); add(hips,E(0.22,0.14,0.16,12,8),porc); const legs=[]; for(const s of[-1,1]){ const L=limb(hips,[0.13*s,-0.04,0],0.48,0.07,0.06,porc,true); add(L,new THREE.SphereGeometry(0.065,10,8),joint,[0,-0.48,0]); const K=piv(L,[0,-0.48,0],[0.1,0,0]); add(K,T(0.06,0.045,0.46,10),porc,[0,-0.23,0]); add(K,E(0.06,0.04,0.12,8,6),porc,[0,-0.48,0.05]); legs.push(L); }
  const torso=piv(hips,[0,0.08,0]); add(torso,E(0.22,0.34,0.15,14,10),porc,[0,0.3,0]); add(torso,Tor(0.16,0.02,4,14),gold,[0,0.62,0],[PI/2,0,0]); for(const s of[-1,1]) add(torso,new THREE.SphereGeometry(0.07,10,8),joint,[0.24*s,0.55,0]);
  const head=piv(torso,[0,0.7,0.02]); add(head,T(0.04,0.05,0.12,8),porc,[0,0.04,0]); const f=piv(head,[0,0.25,0.02]); add(f,new THREE.CylinderGeometry(0.14,0.14,0.04,22),mir,[0,0,0.02],[PI/2,0,0],[0.82,1,1.15]); add(f,Tor(0.14,0.025,5,22),gold,[0,0,0.02],[0,0,0],[0.82,1.15,1]); nos(add(f,new THREE.SphereGeometry(0.03,6,5),eye,[0.04,0.03,0.05])); nos(add(f,new THREE.SphereGeometry(0.03,6,5),eye,[-0.04,0.03,0.05]));
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.25*s,0.55,0],0.4,0.05,0.045,porc,true,[-0.3,0,0.18*s]); add(A,new THREE.SphereGeometry(0.05,8,6),joint,[0,-0.4,0]); const El=piv(A,[0,-0.4,0],[-0.6,0,0]); add(El,T(0.045,0.035,0.4,8),porc,[0,-0.2,0]); arms.push({A,E:El}); }
  const kn=piv(arms[1].E,[0,-0.44,0.03]); add(kn,new THREE.ConeGeometry(0.05,0.5,3),mir,[0,-0.2,0],[PI,0,0]); add(kn,new THREE.BoxGeometry(0.12,0.03,0.04),gold);
  function update(t){ const w=Math.sin(t*1.6); torso.rotation.y=w*0.12; head.rotation.z=Math.sin(t*0.7)*0.15; arms[0].A.rotation.x=-0.3+w*0.12; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.74),update,legs,head,arms};
}

// ============ FLOOR 14 BOSS: THE CONDUCTOR (gaunt storm-caller in a slate coat, iron-spike crown crackling, a lightning-rod baton; two coil spires on his back) ============
export function makeConductor(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x8ac8ff,rimK:1.9,roughness:0.6,...o});
  const coat=mk(0x3a4258,{normalMap:TEX.nFolds,ns:1.3,side:THREE.DoubleSide}), lining=mk(0x6a8ad8,{side:THREE.DoubleSide}), iron=mk(0x4a4e58,{metalness:0.8,roughness:0.35,normalMap:TEX.nMetal,ns:1.0}), copper=mk(0xc87a4a,{metalness:0.85,roughness:0.3}), bone=mk(0xe4dccc,{roughness:0.5});
  const arc=glow(0xbfe0ff,3.4), arc2=glow(0x8aa8ff,2.8);
  blob(g,2.0,0.45);
  const root=piv(g,[0,0.2,0]);
  add(root,lathe([[0,0],[1.3,0],[1.4,0.3],[1.05,1.8],[0.8,3.4],[0,3.45]],22),coat); add(root,lathe([[1.28,0.05],[1.36,0.3],[1.02,1.8],[0.96,1.8],[1.3,0.3]],22),lining);
  // tattered coat strips (animated)
  const strips=[]; for(let i=0;i<8;i++){ const a=PI*0.55+i/7*PI*0.9; const p=piv(root,[Math.sin(a)*1.25,0.6,Math.cos(a)*1.25],[0,a,0]); add(p,new THREE.PlaneGeometry(0.4,1.4),coat,[0,-0.5,0]); strips.push(p); }
  const torso=piv(root,[0,3.4,0]); add(torso,E(0.8,0.9,0.55,16,10),coat,[0,0.45,0]); add(torso,Tor(0.6,0.06,5,18),copper,[0,0.1,0],[PI/2,0,0]);
  for(let k=0;k<4;k++) add(torso,RB(0.5,0.06,0.08,0.02),copper,[0,0.3+k*0.22,0.52]);
  // high collar
  add(torso,lathe([[0.45,0],[0.7,0.3],[0.9,0.85],[0.86,0.9],[0.62,0.32],[0.42,0.04]],18),lining,[0,1.0,-0.05]);
  // coil spires on the back (copper rings + glowing caps)
  const coils=[]; for(const s of[-1,1]){ const c=piv(torso,[0.5*s,1.0,-0.55],[-0.25,0,0.2*s]); add(c,T(0.07,0.1,2.0,8),iron,[0,1.0,0]); for(let k=0;k<6;k++) add(c,Tor(0.2-k*0.02,0.04,5,14),copper,[0,0.35+k*0.26,0],[PI/2,0,0]); nos(add(c,new THREE.SphereGeometry(0.2,12,9),arc,[0,2.15,0])); coils.push(c); }
  const head=piv(torso,[0,1.3,0.05]); add(head,E(0.36,0.44,0.38,14,10),bone,[0,0.35,0]); add(head,new THREE.BoxGeometry(0.28,0.08,0.18),bone,[0,0.08,0.24]); for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.065,8,6),arc,[0.13*s,0.38,0.3]));
  add(head,lathe([[0.42,0],[0.46,0.25],[0.36,0.75],[0.0,0.95]],18),coat,[0,0.25,-0.06]);  // hood
  const crown=piv(head,[0,0.78,0]); add(crown,Tor(0.36,0.05,5,20),iron,[0,0,0],[PI/2,0,0]); for(let k=0;k<7;k++){ const a=k/7*PI*2; add(crown,Cn(0.05,0.55,5),iron,[Math.sin(a)*0.36,0.26,Math.cos(a)*0.36],[0,0,0]); nos(add(crown,new THREE.SphereGeometry(0.05,6,5),arc2,[Math.sin(a)*0.36,0.56,Math.cos(a)*0.36])); }
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.82*s,0.85,0],1.5,0.15,0.12,coat,true,[0.2,0,0.3*s]); add(A,lathe([[0.15,0],[0.32,-0.6],[0.38,-1.3],[0.15,-1.4]],14),coat,[0,-0.05,0]); const El=piv(A,[0,-1.5,0],[-0.8,0,0]); add(El,T(0.09,0.07,1.4,8),bone,[0,-0.7,0]); add(El,Tor(0.1,0.03,4,12),copper,[0,-1.2,0],[PI/2,0,0]); const hnd=piv(El,[0,-1.45,0]); add(hnd,E(0.14,0.16,0.1,8,6),bone); for(let f=0;f<4;f++) add(hnd,Cn(0.022,0.36,4),bone,[(f-1.5)*0.06,-0.25,0.04],[PI,0,0]); arms.push({A,E:El,hand:hnd}); }
  // baton: long iron lightning rod with copper bands, a crackling orb on top (right); sparks in the open left hand
  const bt=piv(arms[1].hand,[0,-0.1,0.08]); add(bt,T(0.05,0.06,3.0,8),iron,[0,0.9,0]); for(let k=0;k<4;k++) add(bt,Tor(0.08,0.025,4,10),copper,[0,0.1+k*0.5,0],[PI/2,0,0]); const orb=nos(add(bt,new THREE.SphereGeometry(0.24,14,10),arc,[0,2.5,0])); add(bt,Tor(0.3,0.03,4,20),copper,[0,2.5,0],[PI/2,0,0]);
  const sp=piv(arms[0].hand,[0,-0.3,0.1]); const sparks=[]; for(let k=0;k<4;k++) sparks.push(nos(add(sp,new THREE.SphereGeometry(0.06,6,5),arc2,[Math.cos(k*1.6)*0.25,Math.sin(k*2.1)*0.2,0.1])));
  function update(t){ const b=Math.sin(t*0.9); root.position.y=0.2+b*0.05; torso.rotation.z=Math.sin(t*0.5)*0.04; head.rotation.y=Math.sin(t*0.45)*0.3; strips.forEach((p,i)=>{ p.rotation.x=0.15+Math.sin(t*3.2+i*0.9)*0.22; }); const f=0.7+0.3*Math.abs(Math.sin(t*13)); orb.scale.setScalar(f); coils.forEach((c,i)=>c.children[c.children.length-1].scale.setScalar(0.75+0.35*Math.abs(Math.sin(t*9+i*2)))); sparks.forEach((m,i)=>{ m.visible=Math.sin(t*20+i*2.3)>-0.2; m.position.set(Math.cos(t*7+i*1.6)*0.25,Math.sin(t*9+i*2.1)*0.22,0.1); }); }
  update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms};
}
// F14 enemy: Conduit Thrall -- a storm-bound corpse in tar-black rags with a lightning rod strapped to its back; charges and discharges an arc.
export function makeConduit(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0x8ac8ff,rimK:1.4,roughness:0.7,...o});
  const flesh=mk(0x8a8a9a,{roughness:0.75}), rag=mk(0x2a2e3a,{side:THREE.DoubleSide,normalMap:TEX.nFolds,ns:1.1}), copper=mk(0xc87a4a,{metalness:0.85,roughness:0.3}), iron=mk(0x4a4e58,{metalness:0.8,roughness:0.35}); const arc=glow(0xbfe0ff,3.2);
  blob(g,0.9,0.5);
  const hips=piv(g,[0,0.92,0]); add(hips,E(0.24,0.15,0.18,10,6),rag); add(hips,lathe([[0.2,0.04],[0.36,-0.12],[0.4,-0.5],[0.18,-0.52]],12),rag); const legs=[]; for(const s of[-1,1]){ const L=limb(hips,[0.14*s,0,0],0.48,0.075,0.06,flesh,true); const K=piv(L,[0,-0.48,0],[0.15,0,0]); add(K,T(0.06,0.05,0.46,8),flesh,[0,-0.23,0]); add(K,Tor(0.07,0.02,4,10),copper,[0,-0.2,0],[PI/2,0,0]); legs.push(L); }
  const torso=piv(hips,[0,0.1,0],[0.2,0,0]); add(torso,E(0.26,0.32,0.2,12,8),flesh,[0,0.3,0]); add(torso,Tor(0.25,0.035,4,14),iron,[0,0.25,0],[PI/2,0,0]); add(torso,Tor(0.25,0.035,4,14),iron,[0,0.45,0],[PI/2,0,0]);
  const rod=piv(torso,[0,0.3,-0.22]); add(rod,T(0.035,0.04,1.5,8),iron,[0,0.55,0]); for(let k=0;k<5;k++) add(rod,Tor(0.09,0.025,4,12),copper,[0,0.6+k*0.12,0],[PI/2,0,0]); const cap=nos(add(rod,new THREE.SphereGeometry(0.11,10,8),arc,[0,1.32,0]));
  const head=piv(torso,[0,0.68,0.05]); add(head,E(0.15,0.18,0.16,10,8),flesh,[0,0.08,0]); add(head,lathe([[0.18,0],[0.2,0.12],[0.14,0.3],[0,0.36]],12),rag,[0,0.02,-0.03]); for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.03,6,5),arc,[0.055*s,0.1,0.13]));
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.26*s,0.55,0],0.42,0.05,0.045,flesh,true,[-0.3,0,0.2*s]); const El=piv(A,[0,-0.42,0],[-0.6,0,0]); add(El,T(0.045,0.04,0.42,6),flesh,[0,-0.21,0]); add(El,T(0.06,0.06,0.18,8),copper,[0,-0.3,0]); arms.push({A,E:El}); }
  function update(t){ const w=Math.sin(t*1.4); torso.rotation.z=w*0.06; head.rotation.y=Math.sin(t*1.1)*0.3; cap.scale.setScalar(0.7+0.4*Math.abs(Math.sin(t*11))); arms[0].A.rotation.x=-0.3+w*0.12; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.72),update,legs,head,arms,cap};
}

// ============ FLOOR 15 BOSS: THE SOVEREIGN REMNANT (final boss; 3 phases) ============
// P1 crowned sovereign in black-gold plate with a greatsword. P2 (66%) the crown shatters and wings of ash unfold.
// P3 (33%) the plate falls away and a molten heart blazes through the ribs.
export function makeSovereign(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffc070,rimK:2.3,roughness:0.5,...o});  // bright gold rim: dark plate still reads on phones
  const plate=mk(0x403c4a,{metalness:0.8,roughness:0.35,normalMap:TEX.nMetal,ns:1.0}), gold=mk(0xd8a840,{metalness:0.9,roughness:0.25,normalMap:TEX.nMetal,ns:0.6}), cape=mk(0x6a1a20,{side:THREE.DoubleSide,normalMap:TEX.nFolds,ns:1.3}), bone=mk(0xe0d4bc,{roughness:0.5}), ash=mk(0x3a3634,{side:THREE.DoubleSide,roughness:0.9});
  const ember=glow(0xff7a2a,3.0), core=glow(0xffa040,2.4), eye=glow(0xffd080,3.4);
  blob(g,2.2,0.45);
  const legs=[]; const hips=piv(g,[0,2.2,0]); add(hips,E(0.95,0.45,0.7,16,8),plate); add(hips,Tor(0.95,0.06,5,24),gold,[0,0,0],[PI/2,0,0],[1,0.75,1]);
  for(const s of[-1,1]){ const L=limb(hips,[0.5*s,-0.05,0],1.1,0.26,0.22,plate,true); add(L,Dome(0.32,1,0.6,1,12),gold,[0,-0.05,0.05]); const K=piv(L,[0,-1.1,0],[0.15,0,0]); add(K,T(0.22,0.26,1.0,12),plate,[0,-0.5,0]); add(K,RB(0.5,0.18,0.8,0.06),plate,[0,-1.05,0.12]); add(K,Tor(0.24,0.04,4,14),gold,[0,-0.2,0],[PI/2,0,0]); legs.push({L,K}); }
  // tasset skirt
  for(let i=0;i<8;i++){ const a=i/8*PI*2; add(hips,RB(0.42,0.9,0.06,0.03),plate,[Math.sin(a)*0.9,-0.45,Math.cos(a)*0.72],[0.15*Math.cos(a),a,0]); }
  const torso=piv(hips,[0,0.35,0]);
  // ribcage + molten heart (visible when the plate falls away in P3)
  const ribs=piv(torso,[0,0.9,0]); for(let k=0;k<5;k++) add(ribs,Tor(0.62-k*0.04,0.05,4,18,PI*1.5),bone,[0,0.6-k*0.26,0.02],[PI/2,0,PI*0.75]); add(ribs,T(0.08,0.08,1.6,8),bone,[0,0.0,-0.5]);
  const heart=nos(add(torso,new THREE.SphereGeometry(0.38,16,12),core,[0,1.05,0.05]));
  // breastplate group (falls away in P3)
  const armor=piv(torso,[0,0,0]); add(armor,E(1.0,1.15,0.75,18,12),plate,[0,1.0,0]); add(armor,Tor(0.7,0.05,5,22),gold,[0,1.55,0.4],[0.3,0,0],[1,1,0.6]); for(let k=0;k<3;k++) add(armor,RB(0.9-k*0.1,0.08,0.1,0.03),gold,[0,0.5+k*0.3,0.68]);
  for(const s of[-1,1]){ add(armor,Dome(0.6,1,0.65,1,14),plate,[1.0*s,1.85,0],[0,0,-0.3*s]); add(armor,Tor(0.55,0.05,5,18,PI),gold,[1.0*s,1.85,0],[0,PI/2,-0.3*s]); for(const z of[-0.2,0.2]) add(armor,Cn(0.08,0.4,5),gold,[1.15*s,2.25,z],[0,0,-0.4*s]); }
  // cape
  const capeP=piv(torso,[0,1.9,-0.6]); add(capeP,new THREE.LatheGeometry([[0.7,0],[0.8,-1.2],[0.95,-2.6],[0.9,-2.7]].map(p=>new THREE.Vector2(p[0],p[1])),14,PI/2,PI),cape,[0,0,0.25]);
  // ash wings (P2+): fan of tattered planes
  const wings=piv(torso,[0,1.9,-0.7]); for(const s of[-1,1]){ const w=piv(wings,[0.4*s,0,0],[0,0,0]); for(let k=0;k<6;k++){ const a=0.3+k*0.22; add(w,new THREE.PlaneGeometry(0.55,2.6-k*0.25),ash,[s*(0.9+Math.cos(a)*1.3*0.9),0.4+Math.sin(a)*1.6,-0.1],[0,0,s*(a-PI/2)*0.9]); if(k%3===1) nos(add(w,new THREE.SphereGeometry(0.045,6,5),ember,[s*(0.9+Math.cos(a)*2.1),0.4+Math.sin(a)*2.4,-0.05])); } } wings.visible=false;
  const head=piv(torso,[0,2.35,0.05]); add(head,E(0.38,0.46,0.4,14,10),plate,[0,0.35,0]); add(head,RB(0.5,0.1,0.06,0.02),gold,[0,0.4,0.36]); for(const s of[-1,1]) nos(add(head,new THREE.SphereGeometry(0.06,8,6),eye,[0.13*s,0.4,0.37]));
  const crown=piv(head,[0,0.8,0]); add(crown,T(0.42,0.38,0.18,20),gold,[0,0,0]); for(let k=0;k<8;k++){ const a=k/8*PI*2; add(crown,Cn(0.07,0.42,5),gold,[Math.sin(a)*0.4,0.28,Math.cos(a)*0.4]); nos(add(crown,new THREE.SphereGeometry(0.05,6,5),ember,[Math.sin(a)*0.4,0.08,Math.cos(a)*0.42])); }
  const crownBroken=piv(head,[0,0.8,0]); for(let k=0;k<3;k++){ const a=k/3*PI*2+0.4; add(crownBroken,Cn(0.07,0.3,5),gold,[Math.sin(a)*0.4,0.12,Math.cos(a)*0.4],[0.5,0,0.3]); } add(crownBroken,Tor(0.4,0.05,4,20,PI*1.2),gold,[0,0,0],[PI/2,0,0]); crownBroken.visible=false;
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[1.2*s,1.7,0],1.3,0.24,0.2,plate,true,[0.2,0,0.3*s]); add(A,Tor(0.26,0.05,5,14),gold,[0,-0.3,0],[PI/2,0,0]); const El=piv(A,[0,-1.3,0],[-0.8,0,0]); add(El,T(0.21,0.18,1.2,10),plate,[0,-0.6,0]); add(El,RB(0.34,0.5,0.34,0.06),gold,[0,-0.95,0]); const hnd=piv(El,[0,-1.3,0]); add(hnd,RB(0.32,0.3,0.26,0.05),plate); arms.push({A,E:El,hand:hnd}); }
  // greatsword (right): long blade with a gold guard and an ember fuller
  const sw=piv(arms[1].hand,[0,-0.05,0.1]); add(sw,T(0.06,0.06,0.7,8),cape,[0,0.15,0]); add(sw,RB(0.9,0.12,0.14,0.04),gold,[0,-0.25,0]); add(sw,new THREE.BoxGeometry(0.26,3.6,0.06),plate,[0,-2.1,0]); add(sw,Cn(0.13,0.5,4),plate,[0,-4.15,0],[PI,PI/4,0]); nos(add(sw,new THREE.BoxGeometry(0.06,3.2,0.07),ember,[0,-2.0,0]));
  let phase=0;
  function setPhase(p){ phase=p; crown.visible=p<1; crownBroken.visible=p>=1; wings.visible=p>=1; armor.visible=p<2;  heart.scale.setScalar(p>=2?1.25:0.8); }
  function update(t){ const b=Math.sin(t*0.8); torso.rotation.z=Math.sin(t*0.45)*0.04; head.rotation.y=Math.sin(t*0.4)*0.2; capeP.rotation.x=0.1+Math.sin(t*1.5)*0.06; wings.children.forEach((w,i)=>{ w.rotation.y=(i?-1:1)*(0.15+Math.sin(t*2.2)*0.18); }); heart.scale.setScalar((phase>=2?1.25:0.8)*(0.92+0.1*Math.sin(t*6))); torso.position.y=0.35+b*0.04; }
  setPhase(0); update(0); bakeAO(g,10); return {group:wrap(g,1),update,head,torso,arms,legs,setPhase,get phase(){ return phase; }};
}
// F15 enemy: Oathbound -- a knight sworn to the throne, black plate and a tower shield. Blocks blows from the front: get behind it.
export function makeOathbound(){
  const g=new THREE.Group(); const mk=(c,o)=>cmat(c,{rim:0xffb060,rimK:1.3,roughness:0.5,...o});
  const plate=mk(0x2e2c34,{metalness:0.8,roughness:0.35,normalMap:TEX.nMetal,ns:1.0}), gold=mk(0xd8a840,{metalness:0.9,roughness:0.25}), cloth=mk(0x6a1a20,{side:THREE.DoubleSide,normalMap:TEX.nFolds,ns:1.1}); const eye=glow(0xffb060,3);
  blob(g,0.95,0.5);
  const hips=piv(g,[0,0.95,0]); add(hips,T(0.24,0.28,0.2,12),plate); add(hips,lathe([[0.24,0.02],[0.36,-0.1],[0.4,-0.45],[0.2,-0.47]],12),cloth); const legs=[]; for(const s of[-1,1]){ const L=limb(hips,[0.15*s,0,0],0.5,0.085,0.07,plate,true); add(L,new THREE.SphereGeometry(0.09,10,8),gold,[0,-0.5,0.02]); const K=piv(L,[0,-0.5,0],[0.15,0,0]); add(K,T(0.07,0.06,0.46,10),plate,[0,-0.23,0]); add(K,RB(0.16,0.07,0.26,0.03),plate,[0,-0.48,0.05]); legs.push(L); }
  const torso=piv(hips,[0,0.1,0]); add(torso,E(0.3,0.36,0.22,14,10),plate,[0,0.34,0]); add(torso,RB(0.36,0.05,0.05,0.02),gold,[0,0.5,0.21]); for(const s of[-1,1]) add(torso,Dome(0.17,1,0.6,1,10),plate,[0.3*s,0.62,0],[0,0,-0.3*s]);
  const head=piv(torso,[0,0.72,0.02]); add(head,T(0.15,0.16,0.3,14),plate,[0,0.12,0]); add(head,Dome(0.15,1,0.8,1,12),plate,[0,0.27,0]); add(head,RB(0.2,0.025,0.04,0.01),gold,[0,0.15,0.15]); nos(add(head,new THREE.BoxGeometry(0.18,0.03,0.02),eye,[0,0.15,0.16])); add(head,Cn(0.03,0.28,5),cloth,[0,0.45,-0.05],[-0.6,0,0]);
  const arms=[]; for(const s of[-1,1]){ const A=limb(torso,[0.34*s,0.58,0],0.42,0.06,0.055,plate,true,[-0.3,0,0.2*s]); const El=piv(A,[0,-0.42,0],[-0.6,0,0]); add(El,T(0.055,0.05,0.42,8),plate,[0,-0.21,0]); arms.push({A,E:El}); }
  // tower shield (left) and longsword (right)
  const sh=piv(arms[0].E,[0,-0.3,0.12]); add(sh,RB(0.5,0.8,0.06,0.04),plate,[0,0,0.08]); add(sh,RB(0.4,0.04,0.07,0.01),gold,[0,0.15,0.1]); add(sh,RB(0.04,0.6,0.07,0.01),gold,[0,0.02,0.1]); add(sh,Tor(0.08,0.02,4,12),gold,[0,0.15,0.13]);
  const sw=piv(arms[1].E,[0,-0.45,0.05]); add(sw,RB(0.2,0.04,0.05,0.01),gold,[0,0,0]); add(sw,new THREE.BoxGeometry(0.06,0.75,0.02),plate,[0,0.0,0.4],[PI/2,0,0]);
  function update(t){ const w=Math.sin(t*1.3); torso.rotation.z=w*0.03; head.rotation.y=Math.sin(t*0.9)*0.2; arms[1].A.rotation.x=-0.3+w*0.1; }
  update(0); bakeAO(g,1.9); return {group:wrap(g,0.78),update,legs,head,arms};
}
