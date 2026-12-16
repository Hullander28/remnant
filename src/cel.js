// C3 in-game cel look, ported from artlab/lab.js (look=C3). Clean render (look A) + cel shading, thick outlines, geometry upgrades.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { TEX } from '../lib/textures.js?v=20261213v';
import * as C from '../lib/chars.js?v=20261213v';
const PI=Math.PI; const C3=true, C2=true, CEL=true; const RAW={};
const Q=new URLSearchParams(location.search);
let SCARF=[];
function hideIf(root,fn){ root.traverse(o=>{ if(o.isMesh&&fn(o)) o.visible=false; }); }
function mesh(parent,geo,mat,p=[0,0,0],r=[0,0,0],sc){ const m=new THREE.Mesh(geo,mat); m.position.fromArray(p); m.rotation.set(r[0],r[1],r[2]); if(sc) m.scale.fromArray(sc); m.castShadow=true; parent.add(m); return m; }
function pointAlong(m,dir){ m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...dir).normalize()); return m; }
function upgradeC2(){
  const cm=(c,o={})=>C.cmat(c,{roughness:0.8,...o});
  // ---------- HERO ----------
  for(const h of RAW.hero||[]){ const head=h.head;
    // tame the over-glow so scarf + costume read
    h.lamp.traverse(o=>{ if(o.isPointLight) o.intensity=Q.has('nolamp')?0:(C3?0.2:1.6); if(Q.has('nosprite')&&o.isSprite) o.visible=false; if(o.isSprite){ o.material.opacity=0.22; o.scale.multiplyScalar(0.5); } if(o.isMesh&&o.material.isMeshBasicMaterial) o.material.color.multiplyScalar(0.45); });
    // new head: hide old hair cap/spikes/goggles, keep the face
    const hairHex=0x32210f; head.children.forEach(c=>{ if(c.isMesh&&(c.position.y>0.185||(c.material.color&&c.material.color.getHex()===hairHex))) c.visible=false; });
    head.scale.setScalar(1.2);
    const skin=cm(0xd7a47c), hair=cm(0x1a120c), strap=cm(0x3a2416), brass=cm(0xc0902e,{metalness:0.3}), lensM=new THREE.MeshBasicMaterial({color:new THREE.Color(0x2ae8d8).multiplyScalar(1.25)});
    mesh(head,C.RB(0.19,0.07,0.15,0.03),skin,[0,0.045,0.035]);           // square jaw
    mesh(head,C.E(0.05,0.03,0.035,8,6),skin,[0,0.02,0.105]);             // chin
    mesh(head,C.E(0.142,0.105,0.15,14,9),hair,[0,0.2,-0.015]);           // hair mass
    mesh(head,C.E(0.12,0.12,0.11,12,8),hair,[0,0.13,-0.075]);
    const spikes=[[0,0.29,-0.02,-0.5,0],[0.08,0.27,-0.05,-0.7,-0.45],[-0.08,0.27,-0.05,-0.7,0.45],[0.12,0.21,-0.09,-1.2,-0.8],[-0.12,0.21,-0.09,-1.2,0.8],[0.04,0.25,-0.12,-1.5,-0.2],[-0.05,0.24,-0.13,-1.6,0.25],[0.0,0.17,-0.17,-2.0,0]];
    for(const [x,y,z,rx,rz] of spikes) mesh(head,C.Cn(0.055,0.21,5),hair,[x,y,z],[rx,0,rz]);
    for(const [x,rz] of [[-0.06,0.5],[0.0,0.1],[0.065,-0.45]]) mesh(head,C.Cn(0.035,0.13,4),hair,[x,0.24,0.1],[2.3,0,rz]); // bangs over the brow
    for(const s of[-1,1]) mesh(head,C.E(0.03,0.07,0.035,6,5),hair,[0.128*s,0.15,-0.02]);  // sideburns
    // goggles pushed up on the forehead
    mesh(head,C.Tor(0.145,0.017,5,22),strap,[0,0.215,-0.005],[PI/2-0.3,0,0]);
    for(const s of[-1,1]){ const g=new THREE.Group(); g.position.set(0.06*s,0.245,0.118); g.rotation.x=-1.05; head.add(g); mesh(g,C.T(0.05,0.054,0.045,16),brass); mesh(g,C.T(0.04,0.04,0.012,16),lensM,[0,0.026,0]); mesh(g,C.Tor(0.05,0.009,4,16),strap,[0,0.02,0],[PI/2,0,0]); }
    mesh(head,C.RB(0.04,0.02,0.03,0.008),brass,[0,0.25,0.135],[-1.05,0,0]);
    // flowing scarf: hide old tails, add two long wide ribbons on pivot chains
    h.chest.children.forEach(c=>{ if(!c.isMesh&&Math.abs(c.position.y-0.56)<0.02&&Math.abs(c.position.z+0.12)<0.02) c.visible=false; });
    const red=cm(0xb01e1e,{map:TEX.weave}); mesh(h.chest,C.Tor(0.13,0.05,6,18),red,[0,0.555,0.0],[PI/2,0,0]);
    for(const [x,n,k] of [[0.07,5,0],[-0.06,4,1]]){ let p=new THREE.Group(); p.position.set(x,0.56,-0.13); h.chest.add(p); const chain=[];
      for(let i=0;i<n;i++){ const w=0.2-i*0.014; mesh(p,C.RB(w,0.022,0.12,0.008),red,[0,0,-0.06]); if(i===n-1){ mesh(p,C.Cn(w*0.55,0.12,3),red,[0,0,-0.15],[-PI/2,0,0]); } chain.push(p); const q=new THREE.Group(); q.position.set(0,0,-0.12); p.add(q); p=q; }
      SCARF.push({chain,k}); }
    // chunkier hazard pauldron
    let hz=null; h.arms[0].A.traverse(o=>{ if(!hz&&o.isMesh&&o.material.map===TEX.hazard) hz=o.material; });
    const steel=cm(0x8a9096,{metalness:0.5});
    // dark-leather dome with a slim hazard-yellow trim (a full hazard-striped dome read as an orange/black spiral disc from the iso camera)
    const pLeather=cm(0x2e2622), pHaz=cm(0xffc81a);
    mesh(h.arms[0].A,C.Dome(0.2,1.05,0.72,1.15,16),pLeather,[-0.04,0.06,0],[0,0,0.28]);
    mesh(h.arms[0].A,C.Tor(0.2,0.028,5,20),pHaz,[-0.04,0.06,0],[PI/2,0,0.28],[1.05,1.15,0.7]);
    for(const z of[-0.08,0.08]) mesh(h.arms[0].A,C.Cn(0.04,0.2,5),steel,[-0.1,0.17,z],[0,0,0.55]);
    // bold saw-pipe
    h.saw.scale.setScalar(1.25); const dk=cm(0x2a2a30,{metalness:0.4}), teeth=cm(0xc8ccd2,{metalness:0.6});
    mesh(h.saw,C.Tor(0.27,0.03,6,32),dk,[0,0,0],[PI/2,0,0]);
    for(let i=0;i<14;i++){ const a=i/14*PI*2; const m=mesh(h.saw,C.Cn(0.05,0.12,3),teeth,[Math.cos(a)*0.31,0,Math.sin(a)*0.31]); pointAlong(m,[Math.cos(a+0.5),0,Math.sin(a+0.5)]); }
    mesh(h.saw,C.T(0.07,0.07,0.07,8),cm(0xb01e1e),[0,0,0]);
  }
  // ---------- WICK: clearer hound ----------
  for(const p of RAW.wick||[]){ hideIf(p.group,o=>o.material&&o.material.alphaTest>0);   // fur shells read as mud in cel
    const fur=cm(0x2c3040), furL=cm(0x4a5068), dark=cm(0x101218);
    mesh(p.head,C.E(0.07,0.06,0.16,10,7),fur,[0,-0.015,0.17]); mesh(p.head,C.E(0.03,0.024,0.024,6,5),dark,[0,0.012,0.32]);   // long snout + nose
    mesh(p.head,C.E(0.055,0.025,0.11,8,5),dark,[0,-0.06,0.17]);  // jaw line
    (p.ears||[]).forEach(e=>e.scale.set(1.15,1.35,1.15));
    if(C3){ for(const par of [p.body,p.head]) par.children.forEach(o=>{ if(o.isMesh&&o.geometry&&o.geometry.type==='ConeGeometry'&&o.geometry.parameters.radius<0.05) o.visible=false; });
      const muz=cm(0x9aa2c4), inner=cm(0xd88aa8), fm=new THREE.MeshBasicMaterial({color:new THREE.Color(0x22f4ff).multiplyScalar(1.5)}), fc=new THREE.MeshBasicMaterial({color:new THREE.Color(0xe8ffff).multiplyScalar(1.6)});
      p.ears.forEach(e=>{ e.scale.set(1.2,1.3,1.1); mesh(e,C.Cn(0.04,0.2,4),inner,[0,0.13,0.04]); });
      mesh(p.head,C.E(0.055,0.05,0.1,10,7),muz,[0,-0.03,0.2]); mesh(p.head,C.E(0.03,0.02,0.02,6,5),dark,[0,0.0,0.3]);   // pale muzzle + nose
      mesh(p.body,C.E(0.12,0.15,0.12,10,7),muz,[0,-0.03,0.27]);                    // chest bib
      p.legs.forEach(L=>L.scale.set(1.45,1,1.45)); for(let i=0;i<3;i++) mesh(p.body,C.Cn(0.06,0.16,4),fur,[0,0.15-i*0.01,0.14-i*0.14],[-0.6,0,0]);   // 3 clean hackle spikes
      for(let i=0;i<3;i++){ const m=mesh(p.fl,C.Cn(0.075-i*0.018,0.34+i*0.12,6),i===2?fc:fm,[(i-1)*0.06,0.14,0],[0,0,(i-1)*-0.25]); m.castShadow=false; }
      p.group.scale.multiplyScalar(1.38); p.ears.forEach((e,i)=>{ e.rotation.z*=1.7; }); }
    mesh(p.body,C.E(0.19,0.2,0.16,12,8),furL,[0,0.03,0.24]);     // chest ruff
    for(let i=0;i<5;i++) mesh(p.body,C.Cn(0.05,0.16,4),fur,[0,0.15-i*0.01,0.12-i*0.11],[-0.6,0,0]); // hackles ridge
  }
  // ---------- GHOUL: hooded, long claws ----------
  for(const o of RAW.ghoul||[]){ const rag=cm(0x2c2620,{map:TEX.weave}), bone=cm(0xd8ccae);
    mesh(o.head,new THREE.ConeGeometry(0.2,0.34,10,1,true),rag,[0,0.17,-0.03],[-0.35,0,0]);       // hood
    mesh(o.spine,new THREE.ConeGeometry(0.42,0.62,10,1,true),rag,[0,0.42,-0.03],[0,0,0]);          // tattered mantle over the hunch
    for(let i=0;i<7;i++){ const a=i/7*PI*2; mesh(o.spine,C.Cn(0.07,0.2,3),rag,[Math.sin(a)*0.4,0.08,Math.cos(a)*0.4],[PI,0,0]); } // ragged hem
    for(const A of o.arms){ for(let c=-1;c<=1;c++){ const m=mesh(A.E,C.Cn(0.024,0.3,4),bone,[0.035*c,-0.72,0.03],[PI+0.25,0,c*0.12]); } }
    for(const s of[-1,1]) mesh(o.head,new THREE.SphereGeometry(0.032,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color(0x2affd0).multiplyScalar(1.6)}),[0.055*s,0.12,0.13]);
  }
  // ---------- SKITTERER: scythe pincers, raised stinger, dorsal spikes ----------
  for(const o of RAW.skit||[]){ const ch=cm(0x2a1622,{metalness:0.3}), chL=cm(0x4a2a3c,{metalness:0.3}), tip=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2fd0).multiplyScalar(1.4)});
    for(const s of[-1,1]){ const arm=new THREE.Group(); arm.position.set(0.17*s,0.04,0.12); arm.rotation.set(0.2,0.35*s,0); o.H.add(arm); mesh(arm,new THREE.SphereGeometry(0.06,8,6),chL); mesh(arm,C.T(0.045,0.035,0.34,8),ch,[0,0.0,0.17],[PI/2,0,0]);
      const bl=mesh(arm,C.Cn(0.07,0.5,4),chL,[ -0.06*s,0.1,0.36],[0.6,0,0],[0.5,1,1]); }
    o.segs.forEach((sg,i)=>{ if(i<4) mesh(sg,C.Cn(0.06,0.24-i*0.02,4),ch,[0,0.2,0],[-0.3,0,0]); });
    const last=o.segs[o.segs.length-1]; const st=C.tube([[0,0.05,-0.15],[0,0.45,-0.45],[0,0.85,-0.35],[0,0.95,0.0]],0.06,20,8); mesh(last,st,chL); mesh(last,C.Cn(0.06,0.26,6),tip,[0,0.92,0.12],[PI/2+0.4,0,0]);
  }
  // ---------- BRUTE: heavier shoulders, bigger helm ----------
  for(const o of RAW.brute||[]){ const ar=cm(0x6a6660,{metalness:0.5}), dk=cm(0x3a3632,{metalness:0.5});
    o.head.scale.setScalar(1.12);
    for(const s of[-1,1]){ mesh(o.torso,C.Dome(0.42,1.1,0.75,1.2,14),ar,[0.74*s,1.2,0],[0,0,-0.3*s]); mesh(o.torso,C.Tor(0.41,0.05,5,20),dk,[0.74*s,1.2,0],[PI/2,0,-0.3*s],[1.1,1.2,0.75]); }
    mesh(o.torso,C.RB(0.95,0.7,0.12,0.06),ar,[0,0.62,0.42],[0.08,0,0]);     // big chest plate
    for(let i=0;i<5;i++) mesh(o.torso,C.Tor(0.07,0.025,5,10),dk,[-0.4+i*0.2,0.98-Math.sin(i/4*PI)*0.25,0.5],[0,i%2?PI/2:0,0]); // chain across chest
  }
  // ---------- WARDEN: bulkier armored jailer, great helm + crown ----------
  for(const o of RAW.warden||[]){ const ir=cm(0x4a4452,{metalness:0.6}), ir2=cm(0x6a6276,{metalness:0.6}), red=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2412).multiplyScalar(2.2)});
    mesh(o.head,C.T(0.72,0.8,1.15,14),ir,[0,0.55,0.05]); mesh(o.head,C.RB(0.95,0.13,0.2,0.04),red,[0,0.68,0.78]); mesh(o.head,C.RB(0.14,0.7,0.2,0.04),ir2,[0,0.35,0.82]);
    for(let i=0;i<9;i++){ const a=i/9*PI*2; mesh(o.head,C.Cn(0.13,0.75+0.25*(i%2),5),ir2,[Math.sin(a)*0.66,1.38,Math.cos(a)*0.66],[Math.cos(a)*0.15,0,-Math.sin(a)*0.15]); }
    mesh(o.head,C.Tor(0.74,0.08,5,20),ir2,[0,1.1,0.05],[PI/2,0,0]);
    for(const s of[-1,1]){ mesh(o.torso,C.Dome(0.95,1.1,0.8,1.2,14),ir,[1.85*s,3.0,0],[0,0,-0.3*s]); mesh(o.torso,C.Tor(0.98,0.07,5,22),red,[1.85*s,2.9,0],[PI/2,0.3*s,0],[1.1,0.8,1]); for(let k=0;k<2;k++) mesh(o.torso,C.Cn(0.14,0.75,5),ir2,[2.1*s,3.6,(k-0.5)*0.6],[0,0,-0.45*s]); }
    mesh(o.torso,C.RB(2.9,2.1,0.5,0.2),ir,[0,1.9,0.95],[0.06,0,0]); for(let i=0;i<4;i++) mesh(o.torso,C.RB(2.6-i*0.15,0.16,0.2,0.05),ir2,[0,1.1+i*0.5,1.25],[0.06,0,0]);
  }
}
function animScarf(t){ for(const {chain,k} of SCARF) chain.forEach((p,i)=>{ p.rotation.x=(i===0?-1.45:0.2)+Math.sin(t*(4.5+k)+i*0.8)*0.12*(i?1:0.3); p.rotation.y=Math.sin(t*2.2+i*0.6+k)*0.14; }); }
// ================= OPTION C: in-game cel =================
const SAT=(c,k)=>{ const h={}; c.getHSL(h); c.setHSL(h.h,Math.min(1,h.s*k),h.l); return c; };
function gradTex(levels){ const d=new Uint8Array(levels.length*4); levels.forEach((v,i)=>{ d[i*4]=d[i*4+1]=d[i*4+2]=v; d[i*4+3]=255; }); const t=new THREE.DataTexture(d,levels.length,1); t.minFilter=t.magFilter=THREE.NearestFilter; t.generateMipmaps=false; t.needsUpdate=true; return t; }
const G3=gradTex([30,95,200]), G4=gradTex([70,120,185,255]), G2=gradTex([62,218]);
function markChar(m){ const prev=m.onBeforeCompile; const pk=m.customProgramCacheKey?m.customProgramCacheKey():''; m.onBeforeCompile=(sh,r)=>{ if(prev) prev(sh,r); sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=0.0;'); }; m.customProgramCacheKey=()=>pk+'|char'; }
function toonRim(mat,rim,k){ const rc=new THREE.Color(rim); const f=v=>v.toFixed(4); mat.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ float fr=1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0); totalEmissiveRadiance+=vec3('+f(rc.r)+','+f(rc.g)+','+f(rc.b)+')*smoothstep(0.70,0.75,fr)*'+f(k)+'; }'); }; mat.customProgramCacheKey=()=>'toonrim'+rim+k; }
const RIMC={hero:0x6fe8ff,heroF:0x6fe8ff,wick:0x5ff0ff,ghoul:0x2affc8,skit:0xff3ad8,brute:0xff3ad8,warden:0xb050ff,cantor:0xffc060,smelter:0xff7a2a,king:0xff4a5a,acolyte:0xffc060,slagger:0xff7a2a,guard:0xff4a5a};
const DARK=new Set(['warden','cantor','smelter','king','acolyte','slagger','guard']);
const EYE={ghoul:0x2affd0,skit:0xff2fd0,brute:0xff2fd0};
// saturated cutscene accents on the procedural materials
const HERO_OV={0x7a4b30:0x2a2023,0x40291c:0x17110f,0x56593b:0x26282c,0x6b7249:0x33363b,0x92512c:0x3b2e2b,0x7b4a45:0x3a2a2e,0x2d211a:0x16100f,0xa5a398:0x6c6c72};
let HERO_HIT=0;
const WICK_OV={0x363a4a:0x5a6488,0x5a6078:0x9099bc,0x454a5e:0x6a7499};
function accent(name,c){ if(C3&&name==='wick'){ const ov=WICK_OV[c.getHex()]; if(ov!==undefined){ c.setHex(ov); return c; } } if(C3&&name==='hero'){ const ov=HERO_OV[c.getHex()]; if(ov!==undefined){ HERO_HIT++; c.setHex(ov); return c; } } const h={}; c.getHSL(h);
  if(name==='hero'){ if(C2&&h.h>0.03&&h.h<0.15&&!(h.h>0.1&&h.s>0.6)&&!(c.r>0.9&&c.g>0.9)){ c.setHSL(h.h,h.s*0.65,h.l*0.62); return c; } if((h.h<0.03||h.h>0.95)&&h.s>0.5&&h.l>0.3) c.setHex(0xd8102a); else if(h.h>0.1&&h.h<0.17&&h.s>0.5) c.setHex(0xffc81a); else SAT(c,1.15); }
  else if(name==='heroF'){ SAT(c,1.04); }
  else if(name==='warden'||name==='king'||name==='guard'){ SAT(c,name==='warden'?0.7:0.55); c.offsetHSL(0.0,0,0.04); }
  else SAT(c,1.2); return c; }
function toonify(root,name,matCache){ root.traverse(o=>{ if(!o.isMesh) return; const m=o.material; if(!m||Array.isArray(m)) return;
  if(m.isMeshBasicMaterial){ if(m.map===TEX.glow) return; // blob
    let nm=matCache.get(m); if(!nm){ nm=m.clone(); const c=nm.color, h={}; c.getHSL(h); const L=Math.max(c.r,c.g,c.b);
      if(EYE[name]){ const e=new THREE.Color(EYE[name]); nm.color.copy(e).multiplyScalar(Math.max(1.5,L)); }
      else if(name==='wick'){ nm.color.setHex(0x22f4ff).multiplyScalar(Math.max(1.2,L)); }
      if(C2&&!nm.transparent) markChar(nm); matCache.set(m,nm); } o.material=nm; return; }
  if(!(m.isMeshStandardMaterial)) return;
  let nm=matCache.get(m); if(!nm){ nm=new THREE.MeshToonMaterial({color:accent(name,m.color.clone()),map:(C3&&name==='hero'&&m.map!==TEX.hazard&&m.map!==TEX.glow&&HERO_OV[m.color.getHex()]!==undefined)?null:m.map,gradientMap:C2?G2:G3,vertexColors:C2?false:m.vertexColors,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,emissiveMap:m.emissiveMap,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,side:m.side});
    if(m.map&&!(C3&&name==='hero'&&HERO_OV[m.color.getHex()]!==undefined&&m.map!==TEX.hazard)){ nm.map=m.map; } if(name==='skit'&&nm.emissive&&nm.emissive.getHex()!==0) nm.emissive.setHex(0x1ad8c0); if(DARK.has(name)&&nm.emissive&&nm.emissive.getHex()===0&&!nm.transparent){ nm.emissive.copy(nm.color).multiplyScalar(0.16); nm.emissiveIntensity=1; } toonRim(nm,RIMC[name]||0x6fe8ff,DARK.has(name)?0.2:(name==='wick'?(C3?0.18:0.4):0.22)); if(C2&&!nm.transparent&&!(nm.alphaTest>0)) markChar(nm); matCache.set(m,nm); }
  o.material=nm; }); }
// hide sub-pixel parts (rivets, tiny chain links, stitch dots): they cause the sparkle and cost draw calls
function cullTiny(root,minR){ const v=new THREE.Vector3(); root.updateMatrixWorld(true); root.traverse(o=>{ if(!o.isMesh||o.children.length) return; if(o.material&&o.material.isMeshBasicMaterial) return; o.geometry.computeBoundingSphere(); o.getWorldScale(v); if(o.geometry.boundingSphere.radius*v.x<minR) o.visible=false; }); }
// merge static meshes per joint + material (animated meshes detected by sampling two times)
function mergeStatic(actor){ const root=actor.g; const snap=new Map(); if(actor.set) actor.set(0.31,'walk'); else if(actor.pose) actor.pose(0.31); root.updateMatrixWorld(true); root.traverse(o=>{ if(o.isMesh) snap.set(o,o.matrix.clone()); });
  if(actor.set) actor.set(0.93,'attack'); else if(actor.pose) actor.pose(0.93); root.updateMatrixWorld(true); const moving=new Set(); root.traverse(o=>{ if(o.isMesh&&!snap.get(o).equals(o.matrix)) moving.add(o); }); if(actor.set) actor.set(1.15,'walk'); else if(actor.pose) actor.pose(1.15);
  // meshes whose own transform/visibility gets animated stay separate
  const groups=new Map(); root.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||!o.parent||moving.has(o)||!o.visible) return; const m=o.material; if(Array.isArray(m)||m.transparent||m.isSpriteMaterial||(m.map===TEX.glow)) return; const k=o.parent.uuid+'|'+m.uuid; if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(o); });
  let saved=0; for(const list of groups.values()){ if(list.length<2) continue; const geos=[]; let ok=true;
    for(const o of list){ o.updateMatrix(); let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); for(const a of Object.keys(g.attributes)) if(!['position','normal','uv','color'].includes(a)) g.deleteAttribute(a);
      if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); if(!g.attributes.color) g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3)); if(!g.attributes.normal) g.computeVertexNormals(); g.morphAttributes={}; g.applyMatrix4(o.matrix); geos.push(g); }
    const mg=mergeGeometries(geos,false); if(!mg) continue; const mm=new THREE.Mesh(mg,list[0].material); mm.castShadow=true; list[0].parent.add(mm); for(const o of list) o.parent.remove(o); saved+=list.length-1; }
  return saved; }

// ---------- public API ----------
const MATS=new WeakMap(); // GD-8: was a Map keyed by per-spawn materials = pinned every enemy/boss ever built (+0.9 MB per floor build)
export const Cel={ scarf:()=>SCARF, animScarf,
  // apply geometry upgrades for one character; o = object returned by makeHero/makeCompanion/makeGhoul/...
  upgrade(name,o){ const save={hero:RAW.hero,wick:RAW.wick,ghoul:RAW.ghoul,skit:RAW.skit,brute:RAW.brute,warden:RAW.warden};
    for(const k in RAW) delete RAW[k]; RAW[name]=[o];
    if(name==='hero'){ const keep=SCARF; SCARF=[]; upgradeC2(); o.scarf=SCARF; SCARF=keep.concat(o.scarf); } else upgradeC2(); // hero scarf chains stay registered so animScarf() poses them like the C3 lab
    for(const k in RAW) delete RAW[k]; Object.assign(RAW,save); },
  finish(name,root,pose){ // cull tiny parts, toon shading, merge static meshes. root = the group that holds the model
    if(name==='warden') jailerKitFor(root);
    cullTiny(root,0.035); toonify(root,name,MATS); mergeStatic({g:root,pose}); },
  envToon(scene,actors){ const envCache=new Map(); scene.traverse(o=>{ if(!o.isMesh) return; let inActor=false; for(let p=o;p;p=p.parent) if(actors.some(a=>a===p)){ inActor=true; break; } if(inActor) return; const m=o.material;
    if(o.isInstancedMesh&&m&&m.isMeshStandardMaterial&&!m.onBeforeCompile.toString().includes('uHero')){ let nm=envCache.get(m); if(!nm){ nm=new THREE.MeshToonMaterial({color:m.color,map:m.map,gradientMap:G4}); envCache.set(m,nm); } o.material=nm; } }); },
};
function jailerKitFor(w){ const iron=null;
  const ir=new THREE.MeshToonMaterial({color:0x7a7484,gradientMap:G2}); const br=new THREE.MeshToonMaterial({color:0xe2b24a,gradientMap:G2});
  const k=new THREE.Group(); k.position.set(1.5,2.15,0.85); w.add(k);
  const M=(g,m,p,r)=>{ const x=new THREE.Mesh(g,m); x.position.set(...p); if(r) x.rotation.set(...r); x.castShadow=true; k.add(x); return x; };
  M(new THREE.BoxGeometry(0.2,0.24,0.16),ir,[0,0.5,0]);
  M(new THREE.TorusGeometry(0.5,0.075,6,22),ir,[0,0,0.02]);
  for(const [a,L] of [[-0.42,0.85],[0.0,1.0],[0.42,0.8]]){ const kg=new THREE.Group(); kg.position.set(Math.sin(a)*0.45,-Math.cos(a)*0.45,0.05); kg.rotation.z=a*0.9; k.add(kg);
    const bow=new THREE.Mesh(new THREE.TorusGeometry(0.12,0.04,5,12),br); bow.position.y=-0.1; kg.add(bow);
    const sh=new THREE.Mesh(new THREE.BoxGeometry(0.075,L,0.075),br); sh.position.y=-0.22-L/2; kg.add(sh);
    for(const j of [0,1]){ const bt=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.1,0.075),br); bt.position.set(0.1,-0.22-L+0.05+j*0.17,0); kg.add(bt); } }
  k.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
