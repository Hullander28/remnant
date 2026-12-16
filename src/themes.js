// Floor 3-5 themes: palettes, lighting, room decor and traps.
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261213x';
import * as M from '../lib/models.js?v=20261213x';
import { N } from './grid.js?v=20261213x';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI;
export const THEMES={
 3:{id:'reliquary',title:'The Reliquary Halls',sub:'Candles, bells and the hymn that never ends',bg:0x07040e,fog:[0x120a22,16,42],hemi:[0x6a4a9a,0x1a0e18,0.62],moon:[0xb69cff,0.6],torch:0xffc062,torchLight:0xffbe6a,bossFill:0xffb640,brick:0x9a8cc4,floor:[0.72,0.64,0.95],stone:0xb4a6d8,flame:0xffc468,boss:'The Cantor'},
 4:{id:'foundry',title:'The Slag Foundry',sub:'Iron, steam and rivers of molten ore',bg:0x0a0503,fog:[0x1a0a05,15,40],hemi:[0x8a4a30,0x1a0a06,0.55],moon:[0xff9a6a,0.42],torch:0xff7a28,torchLight:0xff8a38,bossFill:0xff7a1c,brick:0x8a7f78,floor:[0.62,0.56,0.54],stone:0x7a7470,flame:0xff7a28,boss:'The Smelter'},
 5:{id:'court',title:'The Hollow Court',sub:'Obsidian halls. The throne is not empty',bg:0x050308,fog:[0x0e0610,17,44],hemi:[0x8a4a6a,0x12080c,0.5],moon:[0xe8d8ff,0.7],torch:0xe8f0ff,torchLight:0xaecaff,bossFill:0xff2a46,brick:0x4a4252,floor:[0.5,0.46,0.55],stone:0x3a3442,flame:0xcfe0ff,boss:'The Hollow King'}
};
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  TX.window=tex(128,256,(x,w,h)=>{ x.fillStyle='#07040c'; x.fillRect(0,0,w,h); x.beginPath(); x.moveTo(8,h-8); x.lineTo(8,90); x.quadraticCurveTo(8,10,w/2,6); x.quadraticCurveTo(w-8,10,w-8,90); x.lineTo(w-8,h-8); x.closePath(); x.save(); x.clip();
    const cols=['#e0a020','#b02a6a','#3a50c8','#c8501a','#6a2aa8','#2a9ab0']; let k=0; for(let j=0;j<10;j++) for(let i=0;i<4;i++){ x.fillStyle=cols[(i*3+j*5+k++)%cols.length]; x.fillRect(8+i*28,6+j*25,28,25); }
    x.fillStyle='rgba(255,230,170,0.35)'; x.beginPath(); x.arc(w/2,70,26,0,PI*2); x.fill(); x.restore(); x.strokeStyle='#0a0610'; x.lineWidth=4; for(let i=0;i<=4;i++){ x.beginPath(); x.moveTo(8+i*28,6); x.lineTo(8+i*28,h-8); x.stroke(); } for(let j=0;j<=10;j++){ x.beginPath(); x.moveTo(8,6+j*25); x.lineTo(w-8,6+j*25); x.stroke(); } x.beginPath(); x.arc(w/2,70,26,0,PI*2); x.stroke(); });
  TX.drape=tex(64,256,(x,w,h)=>{ const g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,'#3a0612'); g.addColorStop(0.5,'#7a1226'); g.addColorStop(1,'#3a0612'); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle='rgba(0,0,0,0.25)'; for(let i=0;i<8;i++) x.fillRect(i*8+2,0,3,h); x.fillStyle='#b8922e'; x.fillRect(0,0,w,8); x.fillRect(0,h-20,w,5); x.beginPath(); x.moveTo(0,h-4); for(let i=0;i<=4;i++) x.lineTo(i*16+8,i%2?h-30:h-2); x.lineTo(w,h-4); x.fill(); x.strokeStyle='#b8922e'; x.lineWidth=3; x.beginPath(); x.arc(w/2,110,14,0,PI*2); x.stroke(); x.beginPath(); x.moveTo(w/2,92); x.lineTo(w/2,128); x.moveTo(w/2-18,110); x.lineTo(w/2+18,110); x.stroke(); });
  TX.carpet=tex(64,256,(x,w,h)=>{ x.fillStyle='#5a0d1c'; x.fillRect(0,0,w,h); x.strokeStyle='#b8922e'; x.lineWidth=5; x.strokeRect(5,0,w-10,h); x.lineWidth=2; x.strokeRect(12,0,w-24,h); x.fillStyle='#b8922e'; for(let j=0;j<h;j+=32){ x.beginPath(); x.moveTo(w/2,j+4); x.lineTo(w/2+10,j+16); x.lineTo(w/2,j+28); x.lineTo(w/2-10,j+16); x.closePath(); x.fill(); } });
  TX.plate=tex(128,128,(x,w,h)=>{ x.fillStyle='#2a1c0a'; x.fillRect(0,0,w,h); x.strokeStyle='#ffc060'; x.lineWidth=5; x.strokeRect(6,6,w-12,h-12); x.beginPath(); x.arc(w/2,h/2,34,0,PI*2); x.stroke(); x.fillStyle='#ffb640'; x.beginPath(); x.moveTo(w/2,26); x.quadraticCurveTo(w/2+34,60,w/2+38,92); x.lineTo(w/2-38,92); x.quadraticCurveTo(w/2-34,60,w/2,26); x.fill(); x.beginPath(); x.arc(w/2,100,7,0,PI*2); x.fill(); });
  TX.grate=tex(128,128,(x,w,h)=>{ x.fillStyle='#ffa030'; x.fillRect(0,0,w,h); x.fillStyle='#17110e'; for(let i=0;i<6;i++) x.fillRect(8,10+i*20,w-16,11); x.strokeStyle='#2a2623'; x.lineWidth=8; x.strokeRect(4,4,w-8,h-8); });
  TX.steam=tex(64,64,(x,w,h)=>{ const g=x.createRadialGradient(32,32,2,32,32,30); g.addColorStop(0,'rgba(255,255,255,0.9)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
  return TX; }
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);
const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };  /* keep a 2-cell ring around the stairwell clear of props */
const cyl=(scene,rt,rb,h,seg,mat,p,r)=>M.add(scene,M.Cy(rt,rb,h,seg),mat,p,r);
// trap kinds: tolling plate (F3), vent grate (F4), falling chandelier (F5). Logic lives in main.js (updateTraps); this builds the visuals.
export function decorate(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id; const stone=M.std(TH.stone,{map:TEX.stone}); const dark=M.std(0x14101a,{metalness:0.6,roughness:0.5});
  const iron=M.std(0x2c2a2e,{metalness:0.7,roughness:0.45,map:TEX.iron||null}); const brass=M.std(0xb48a3a,{metalness:0.75,roughness:0.35}); const gold=M.std(0xb8922e,{metalness:0.85,roughness:0.3});
  const flameC=M.glow(TH.flame,2.4); const cand=M.std(0xe8dcc0,{roughness:0.8}); const lava=M.glow(0xff7a1c,2.2); const red=M.glow(0xff2a46,2.4);
  const upd=W.updaters, G=L.grid;
  // shared (flickering) materials so mergeStatics can batch furnace mouths and slag channels into one draw each (phone budget)
  const mouthM=new THREE.MeshBasicMaterial({map:T.grate,color:new THREE.Color(1.0,0.45,0.1).multiplyScalar(2.2)}), slagM=new THREE.MeshBasicMaterial({color:new THREE.Color(1,0.42,0.08).multiplyScalar(2.0)});
  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='reliquary'){
      // stained-glass windows with light shafts on the north wall
      for(let i=r.x+3;i<r.x+r.w-2;i+=6){ if(G[(r.z-1)*N+i]!==0) continue; const wm=new THREE.MeshBasicMaterial({map:T.window,color:new THREE.Color(1.5,1.4,1.5),side:THREE.DoubleSide}); const win=new THREE.Mesh(new THREE.PlaneGeometry(1.4,2.8),wm); win.position.set(i+0.5,2.3,r.z+0.03); scene.add(win);
        M.add(scene,M.B(1.6,0.14,0.2),stone,[i+0.5,3.75,r.z+0.08]); M.add(scene,M.B(1.6,0.14,0.2),stone,[i+0.5,0.85,r.z+0.08]); for(const s of [-1,1]) M.add(scene,M.B(0.14,3.0,0.2),stone,[i+0.5+0.78*s,2.3,r.z+0.08]);
        const ray=new THREE.Mesh(new THREE.PlaneGeometry(1.7,6.5),new THREE.MeshBasicMaterial({map:TEX.beam,color:new THREE.Color(0xffc870).multiplyScalar(0.12),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); ray.position.set(i+0.5,1.5,r.z+2.3); ray.rotation.set(-0.95,0,0); scene.add(ray); }
      // pews
      if(big&&!isStart&&!isStair){ for(let k=0;k<3;k++){ const x=r.x+3+k*3, z=r.z+r.h*0.5; for(const s of [-1,1]){ const px=x+0.5, pz=z+s*2.6; if(!free(L,px,pz)||!free(L,px+1,pz)||!free(L,px-1,pz)) continue; const wood=M.std(0x3a2418,{map:TEX.wood}); M.add(scene,M.B(2.6,0.4,0.55),wood,[px,0.35,pz]); M.add(scene,M.B(2.6,0.9,0.12),wood,[px,0.9,pz+s*0.3]); for(const e of [-1.2,1.2]) M.add(scene,M.B(0.12,1.1,0.6),wood,[px+e,0.55,pz]); block(px-1,pz); block(px,pz); block(px+1,pz); } } }
      // candle clusters
      for(let k=0;k<Math.max(2,(r.w*r.h/28)|0);k++){ const x=r.x+0.8+R()*(r.w-1.6), z=r.z+0.8+R()*(r.h-1.6); if(!free(L,x,z)) continue; const n=3+((R()*4)|0); for(let q=0;q<n;q++){ const h=0.15+R()*0.4, cx=x+(R()-0.5)*0.5, cz=z+(R()-0.5)*0.5; cyl(scene,0.04,0.05,h,6,cand,[cx,h/2,cz]).castShadow=false; M.add(scene,new THREE.SphereGeometry(0.035,6,5),flameC,[cx,h+0.05,cz]).castShadow=false; M.add(scene,M.Cy(0.1,0.1,0.01,8),cand,[cx,0.005,cz]).castShadow=false; } }
      // bell stands
      if(big&&!isStair&&R()<0.7){ const x=r.x+r.w-2.5+0.5, z=r.z+r.h-2.5+0.5; if(free(L,x,z)){ M.add(scene,M.B(0.18,3.0,0.18),dark,[x-0.9,1.5,z]); M.add(scene,M.B(0.18,3.0,0.18),dark,[x+0.9,1.5,z]); M.add(scene,M.B(2.2,0.18,0.18),dark,[x,3.0,z]); const bg=new THREE.Mesh(new THREE.LatheGeometry([[0.04,1.1],[0.2,1.05],[0.34,0.8],[0.45,0.4],[0.6,0.0],[0.55,0.0],[0.4,0.38],[0.3,0.78],[0.04,0.95]].map(p=>new THREE.Vector2(p[0]*1.1,p[1]*1.1)),16),brass); bg.position.set(x,1.55,z); bg.castShadow=true; bg.userData.noMerge=true; scene.add(bg); upd.push(t=>{ bg.rotation.z=Math.sin(t*0.9+x)*0.05; }); block(x,z); } }
      // trap: tolling plates (step on = a bell tolls, a shock ring follows)
      if(!isStart&&!isStair&&R()<0.8) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:T.plate,color:new THREE.Color(1.3,1.1,0.8)})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m); W.traps.push({kind:'bell',x,z,r:0.8,m,t:-1,cd:0}); }
    }
    if(id==='foundry'){
      // pipe runs + furnace mouths on the north wall
      if(G[(r.z-1)*N+(r.cx|0)]===0){ for(const y of [3.1,3.7]){ const len=r.w-2; const p=cyl(scene,0.14,0.14,len,10,iron,[r.cx,y,r.z+0.25],[0,0,PI/2]);  } }
      for(let i=r.x+3;i<r.x+r.w-2;i+=7){ if(G[(r.z-1)*N+i]!==0) continue; M.add(scene,M.B(1.9,2.0,0.3),dark,[i+0.5,1.1,r.z+0.12]); const mw=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.4),mouthM); mw.position.set(i+0.5,1.0,r.z+0.3); scene.add(mw); upd.push(t=>{ mw.material.color.setRGB(1,0.45+Math.sin(t*3+i)*0.08,0.1).multiplyScalar(2.1+Math.sin(t*5+i)*0.4); }); }
      // slag channel: a glowing river across big rooms with iron plank bridges
      if(big&&!isStart&&!isStair){ const z=Math.floor(r.z+r.h*0.35)+0.5; const ch=new THREE.Mesh(new THREE.PlaneGeometry(r.w-3,0.9),slagM); ch.rotation.x=-PI/2; ch.position.set(r.cx,0.05,z); scene.add(ch); upd.push(t=>{ ch.material.color.setRGB(1,0.4+Math.sin(t*2)*0.06,0.08).multiplyScalar(1.9+Math.sin(t*3.3)*0.3); }); M.add(scene,M.B(r.w-3,0.1,0.14),iron,[r.cx,0.1,z+0.52]); M.add(scene,M.B(r.w-3,0.1,0.14),iron,[r.cx,0.1,z-0.52]); }
      // anvils + crates of ingots
      if(big&&!isStart&&!isStair&&R()<0.8){ const x=r.x+r.w-3+0.5, z=r.z+r.h-3+0.5; if(free(L,x,z)){ M.add(scene,M.B(0.9,0.55,0.6),iron,[x,0.28,z]); M.add(scene,M.B(1.5,0.3,0.55),iron,[x,0.7,z]); M.add(scene,M.Co(0.28,0.8,4),iron,[x+1.0,0.7,z],[0,0,-PI/2]); for(let q=0;q<2;q++) M.add(scene,M.B(0.5,0.12,0.25),M.std(0xd8a040,{metalness:0.8,roughness:0.4}),[x-1.3+(q%2)*0.3,0.07+((q/2)|0)*0.13,z+0.7]); block(x,z); } }
      // trap: vent grates (steam jets on a timer)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.4),new THREE.MeshBasicMaterial({map:T.grate,color:new THREE.Color(0.9,0.6,0.35)})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m);
        const jet=new THREE.Mesh(new THREE.ConeGeometry(0.75,3.2,14,1,true),new THREE.MeshBasicMaterial({map:T.steam,color:0xffc890,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})); jet.position.set(x,1.6,z); jet.scale.set(1,0.01,1); scene.add(jet); W.traps.push({kind:'vent',x,z,r:0.95,m,jet,t:R()*4,cd:0}); }
    }
    if(id==='court'){
      // crimson drapes
      W._drapeM=W._drapeM||new THREE.MeshStandardMaterial({map:T.drape,roughness:0.9,side:THREE.DoubleSide,alphaTest:0.1}); for(let i=r.x+2;i<r.x+r.w-1;i+=5){ if(G[(r.z-1)*N+i]!==0) continue; const d=new THREE.Mesh(new THREE.PlaneGeometry(1.5,3.6,6,4),W._drapeM); /* shared material, 5-cell spacing (phone draw calls on the bigger maps) */ d.position.set(i+0.5,2.4,r.z+0.05); scene.add(d); const p=d.geometry.attributes.position, base=p.array.slice(); upd.push(t=>{ for(let q=0;q<p.count;q++){ const y=base[q*3+1]; p.setZ(q,Math.sin(t*1.2+y*1.4+i)*0.05*(1.8-y)/3.6+Math.sin(base[q*3]*6)*0.04); } p.needsUpdate=true; }); M.add(scene,M.Cy(0.06,0.06,1.8,6),gold,[i+0.5,4.25,r.z+0.1],[0,0,PI/2]); }
      // carpet strip
      if(big){ const c=new THREE.Mesh(new THREE.PlaneGeometry(2.0,r.h-2),new THREE.MeshStandardMaterial({map:T.carpet,roughness:0.95})); c.rotation.x=-PI/2; c.position.set((r.cx|0)+0.5,0.03,r.cz); scene.add(c); }
      // gold bands + guard statues
      if(big&&!isStart&&!isStair){ for(const [fx,fz] of [[0.18,0.5],[0.82,0.5]]){ const x=Math.floor(r.x+r.w*fx)+0.5, z=Math.floor(r.z+r.h*fz)+0.5; if(!free(L,x,z)) continue; M.add(scene,M.B(1.1,0.5,1.1),stone,[x,0.25,z]); W.statues=(W.statues||[]); W.statues.push({x,z,ry:fx<0.5?PI/2:-PI/2}); block(x,z); } }
      // obsidian shards at the corners
      if(!isStart){ for(const [cx,cz] of [[r.x+r.w-1.2,r.z+r.h-1.2],[r.x+1.2,r.z+r.h-1.2]]){ if(!free(L,cx,cz)) continue; const sm=W._shardM=W._shardM||M.std(0x1c1426,{metalness:0.7,roughness:0.2}); for(let q=0;q<4;q++){ const h=0.8+R()*1.6; M.add(scene,M.Co(0.18+R()*0.14,h,5),sm,[cx+(R()-0.5)*0.8,h/2,cz+(R()-0.5)*0.8],[(R()-0.5)*0.3,R()*3,(R()-0.5)*0.3]); } M.add(scene,M.Co(0.1,0.5,4),red,[cx,0.9,cz]).castShadow=false; } }
      // trap: falling chandeliers (target ring, then it drops)
      if(!isStart&&!isStair&&big) W.traps.push({kind:'chandelier',room:r,x:r.cx,z:r.cz,r:1.6,t:2+R()*3,state:0});
    }
  }
  W.themeId=id;
}
export function buildStatues(scene,W,makeGuard,finish){ if(!W.statues) return; for(const s of W.statues){ const o=makeGuard(); o.group.scale.setScalar(1.35); const root=new THREE.Group(); root.add(o.group); finish(root,o); root.position.set(s.x,0.5,s.z); root.rotation.y=s.ry; scene.add(root); } }

// Draw-call budget: merge static decor meshes that share a material into one mesh per material (visually identical). Skips instanced meshes, trap parts and anything tagged noMerge.
export function mergeStatics(scene,W){ const skip=new Set(); for(const t of W.traps||[]){ skip.add(t.m); skip.add(t.jet); } const groups=new Map();
  scene.updateMatrixWorld(true);
  for(const o of scene.children){ if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||skip.has(o)||o.userData.noMerge||!o.visible||Array.isArray(o.material)||!o.geometry||o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length) continue; const m=o.material; if(m.transparent||m.alphaTest>0) continue; if(o.geometry.userData&&o.geometry.userData.keep) continue; const k=m.uuid+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0); if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(o); }
  let saved=0; for(const list of groups.values()){ if(list.length<3) continue; const geos=[]; for(const o of list){ o.updateMatrix(); let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); for(const a of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(a)) g.deleteAttribute(a); if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); if(!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(o.matrix); geos.push(g); }
    const mg=mergeGeometries(geos,false); if(!mg) continue; const mm=new THREE.Mesh(mg,list[0].material); mm.castShadow=list[0].castShadow; mm.receiveShadow=list[0].receiveShadow; scene.add(mm); for(const o of list) scene.remove(o); saved+=list.length-1; }
  return saved; }
