// Floors 9-10 themes: The Drowned Archive, The Ember Tithe.
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261213z';
import * as M from '../lib/models.js?v=20261213z';
import { N } from './grid.js?v=20261213z';
const PI=Math.PI;
export const THEMES3={
 9:{id:'archive',f3:true,title:'The Drowned Archive',sub:'Every book is soaked. The water is still rising',bg:0x030a0c,fog:[0x08181c,15,40],hemi:[0x4a9a9a,0x081214,0.62],moon:[0x9af0e0,0.6],torch:0x9af0d8,torchLight:0x8ae8d0,bossFill:0x6af0d8,brick:0x5a7a7a,floor:[0.5,0.7,0.72],stone:0x6a8a88,flame:0x8af0d8,boss:'The Drowned Archivist'},
 10:{id:'tithe',f3:true,title:'The Ember Tithe',sub:'The cathedral burns. The collection plate is still going round',bg:0x0c0402,fog:[0x200a04,14,38],hemi:[0xc8602a,0x180806,0.6],moon:[0xffa060,0.55],torch:0xff8a2a,torchLight:0xff8030,bossFill:0xff6a1a,brick:0x8a5a48,floor:[0.9,0.62,0.5],stone:0x9a7060,flame:0xff6420,boss:'The Ember Prelate'}
};
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  TX.water=tex(128,128,(x,w,h)=>{ x.fillStyle='rgba(40,140,150,0.75)'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(180,255,240,0.5)'; x.lineWidth=2; for(let i=0;i<9;i++){ x.beginPath(); for(let X=0;X<=w;X+=8) x.lineTo(X,i*15+Math.sin(X*0.1+i)*3); x.stroke(); } });
  TX.ripple=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='rgba(200,255,245,0.9)'; for(const r of [58,42,26]){ x.lineWidth=r===58?5:3; x.beginPath(); x.arc(64,64,r,0,PI*2); x.stroke(); } });
  TX.rose=tex(256,256,(x,w,h)=>{ x.fillStyle='#120604'; x.fillRect(0,0,w,h); const c=['#ff7a1c','#ffc050','#c8301a','#ff9a3a']; for(let i=0;i<12;i++){ x.fillStyle=c[i%4]; x.beginPath(); x.moveTo(128,128); x.arc(128,128,118,i/12*PI*2,(i+1)/12*PI*2-0.04); x.fill(); } x.fillStyle='#120604'; x.beginPath(); x.arc(128,128,40,0,PI*2); x.fill(); x.fillStyle='#ffe08a'; x.beginPath(); x.arc(128,128,28,0,PI*2); x.fill(); x.strokeStyle='#120604'; x.lineWidth=6; for(const r of [118,80]){ x.beginPath(); x.arc(128,128,r,0,PI*2); x.stroke(); } });
  TX.ember=tex(64,64,(x)=>{ const g=x.createRadialGradient(32,32,2,32,32,30); g.addColorStop(0,'rgba(255,240,180,1)'); g.addColorStop(0.4,'rgba(255,140,40,0.7)'); g.addColorStop(1,'rgba(255,60,0,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
  return TX; }
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);
const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };  /* keep a 2-cell ring around the stairwell clear of props */
export function decorate3(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id, G=L.grid, upd=W.updaters;
  const wood=M.std(0x4a3222,{map:TEX.wood}), spA=M.std(0x2a5a5a), spB=M.std(0x6a4a2a), spC=M.std(0xa89a6a), pageM=M.std(0xe0d4b0,{side:THREE.DoubleSide}), brass=M.std(0xb08a3a,{metalness:0.75,roughness:0.35}), seaGlow=M.glow(0x6af0d8,2.4);
  const pewM=M.std(0x6a4028,{map:TEX.wood,roughness:0.75}), pewDk=M.std(0x4a2a18,{map:TEX.wood,roughness:0.8}), charM=M.std(0x2a1a14,{roughness:0.9}), goldM=M.std(0xd8a83a,{metalness:0.85,roughness:0.3}), emberM=M.glow(0xff7a1c,1.8), fireM=M.glow(0xffa040,2.0), stone=M.std(TH.stone,{map:TEX.stone});
  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='archive'){
      // tall bookcases along the north wall, some toppled into the water
      if(G[(r.z-1)*N+(r.cx|0)]===0){ for(let i=r.x+1;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; M.add(scene,M.B(2.6,3.4,0.5),wood,[i+1,1.7,r.z+0.28]); for(let row=0;row<4;row++) for(let b=0;b<8;b++) if((b*7+row*3+i)%9) M.add(scene,M.B(0.2,0.55,0.34),[spA,spB,spC][(b+row+i)%3],[i-0.1+b*0.3,0.5+row*0.78,r.z+0.5],[0,0,((b+row)%4===0)?0.25:0]); } }
      if(!isStart&&!isStair) for(let k=0;k<Math.max(1,(r.w*r.h/45)|0);k++){ const x=r.x+2+R()*(r.w-4), z=r.z+2+R()*(r.h-4); if(!free(L,x,z)) continue; M.add(scene,M.B(2.4,0.5,0.9),wood,[x,0.25,z],[0,R()*3,0.15]); for(let b=0;b<6;b++) M.add(scene,M.B(0.5,0.12,0.36),[spA,spB,spC][b%3],[x+(R()-0.5)*1.8,0.55+b*0.02,z+(R()-0.5)*0.8],[0,R()*3,0]); block(x,z); }
      // book stacks with sea-glass lanterns
      for(let k=0;k<Math.max(2,(r.w*r.h/30)|0);k++){ const x=r.x+0.8+R()*(r.w-1.6), z=r.z+0.8+R()*(r.h-1.6); if(!free(L,x,z)) continue; const n=3+((R()*4)|0); for(let b=0;b<n;b++) M.add(scene,M.B(0.5,0.13,0.38),[spA,spB,spC][(b+k)%3],[x,0.07+b*0.13,z],[0,R()*0.6,0]); M.add(scene,M.Cy(0.08,0.1,0.22,8),brass,[x,0.2+n*0.13,z]); M.add(scene,M.Sp(0.09,8,6),seaGlow,[x,0.3+n*0.13,z]).castShadow=false; }
      // standing water sheets across big rooms
      if(big){ const wm=new THREE.Mesh(new THREE.PlaneGeometry(r.w-1.5,r.h-1.5),new THREE.MeshStandardMaterial({map:T.water,transparent:true,opacity:0.55,roughness:0.15,metalness:0.2,depthWrite:false,emissive:0x0a3a3a,emissiveIntensity:0.5})); wm.rotation.x=-PI/2; wm.position.set(r.cx,0.03,r.cz); wm.userData.noMerge=true; scene.add(wm); upd.push(t=>{ if(wm.material.map) wm.material.map.offset.set(t*0.01,t*0.015); }); }
      // drifting pages
      for(let k=0;k<3;k++){ const x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); const p=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.55),pageM); p.position.set(x,0.06,z); p.rotation.set(-PI/2,0,R()*3); p.castShadow=false; scene.add(p); }
      // TRAP: rising-water patches (ripple ring telegraph, then the patch floods and slows you)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshBasicMaterial({map:T.ripple,color:new THREE.Color(0.8,1.4,1.3),transparent:true,depthWrite:false})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        const pool=new THREE.Mesh(new THREE.CircleGeometry(1.3,24),new THREE.MeshBasicMaterial({map:T.water,color:new THREE.Color(0.6,1.3,1.3),transparent:true,opacity:0.0,depthWrite:false})); pool.rotation.x=-PI/2; pool.position.set(x,0.05,z); scene.add(pool); W.traps.push({kind:'flood',x,z,r:1.3,m,pool,off:R()*6}); }
    }
    if(id==='tithe'){
      // rose window over the north wall + scorched drapes
      for(let i=r.x+3;i<r.x+r.w-2;i+=7){ if(G[(r.z-1)*N+i]!==0) continue; const win=new THREE.Mesh(new THREE.CircleGeometry(1.0,24),new THREE.MeshBasicMaterial({map:T.rose,color:new THREE.Color(1.6,1.3,1.1)})); win.position.set(i+0.5,2.6,r.z+0.04); scene.add(win); M.add(scene,M.To(1.05,0.1,6,24),stone,[i+0.5,2.6,r.z+0.08]); }
      // carved pews (oak, scorched, gilt-edged) -- a few smoulder
      if(big&&!isStart&&!isStair){ for(let k=0;k<3;k++){ const x=r.x+3+k*3, z=r.z+r.h*0.5; for(const s of [-1,1]){ const px=x+0.5, pz=z+s*2.4; if(!free(L,px,pz)||!free(L,px+1,pz)||!free(L,px-1,pz)) continue;
          M.add(scene,M.B(2.5,0.09,0.5),pewM,[px,0.48,pz]); M.add(scene,M.B(2.5,0.06,0.08),goldM,[px,0.53,pz+0.24]);
          for(let q=0;q<3;q++) M.add(scene,M.B(2.5,0.16,0.05),pewM,[px,0.72+q*0.22,pz-0.24],[-0.12,0,0]); M.add(scene,M.B(2.56,0.06,0.09),goldM,[px,1.38,pz-0.28],[-0.12,0,0]);
          M.add(scene,M.B(2.4,0.07,0.22),pewM,[px,0.14,pz+0.36]);
          for(const e of [-1.28,1.28]){ M.add(scene,M.B(0.08,1.0,0.62),pewDk,[px+e,0.5,pz-0.02]); const cap=M.add(scene,M.Cy(0.31,0.31,0.08,12,false),pewDk,[px+e,1.0,pz-0.02],[0,0,PI/2]); cap.scale.set(1,1,1); M.add(scene,M.Sp(0.06,8,6),goldM,[px+e,1.36,pz-0.02]); }
          if((k+s+3)%3===0){ for(let q=0;q<3;q++) M.add(scene,M.Sp(0.05,6,5),emberM,[px-0.8+q*0.8,0.55,pz+(q%2?0.1:-0.1)]).castShadow=false; const f=new THREE.Mesh(new THREE.PlaneGeometry(0.45,0.6),new THREE.MeshBasicMaterial({map:T.ember,transparent:true,opacity:0.5,depthWrite:false,blending:THREE.AdditiveBlending})); f.position.set(px+0.6,0.8,pz); f.rotation.x=-0.9; scene.add(f); upd.push(t=>{ f.scale.setScalar(0.85+0.15*Math.sin(t*9+px)); }); }
          block(px,pz); block(px+1,pz); block(px-1,pz); } } }
      // collapsed rafters with embers
      for(let k=0;k<Math.max(1,(r.w*r.h/40)|0);k++){ const x=r.x+1.5+R()*(r.w-3), z=r.z+1.5+R()*(r.h-3); if(!free(L,x,z)) continue; M.add(scene,M.B(3.2,0.32,0.32),charM,[x,0.25,z],[0.1,R()*3,0.35]); for(let q=0;q<4;q++) M.add(scene,M.Sp(0.06,5,4),emberM,[x+(R()-0.5)*2,0.12,z+(R()-0.5)*0.6]).castShadow=false; }
      // tithe chests overflowing with melted gold
      for(let k=0;k<Math.max(1,(r.w*r.h/50)|0);k++){ const x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); if(!free(L,x,z)||isStart) continue; M.add(scene,M.B(0.9,0.55,0.6),charM,[x,0.28,z]); M.add(scene,M.B(0.95,0.08,0.65),goldM,[x,0.58,z]); M.add(scene,M.Cy(0.26,0.3,0.04,12),emberM,[x+0.45,0.025,z+0.3]).castShadow=false; block(x,z); }
      // braziers
      for(const [fx,fz] of [[0.15,0.15],[0.85,0.15],[0.15,0.85],[0.85,0.85]]){ if(!big) break; const x=Math.floor(r.x+r.w*fx)+0.5, z=Math.floor(r.z+r.h*fz)+0.5; if(!free(L,x,z)) continue; M.add(scene,M.Cy(0.08,0.12,1.1,6),goldM,[x,0.55,z]); M.add(scene,M.Cy(0.4,0.22,0.3,10),goldM,[x,1.2,z]); M.add(scene,M.Co(0.2,0.42,8),fireM,[x,1.52,z]).castShadow=false; block(x,z); }
      // TRAP: falling burning rafters (a long red strip telegraph, then a beam crashes down along it)
      if(!isStart&&!isStair&&big){ const z=Math.floor(r.z+r.h*0.3)+0.5; const strip=new THREE.Mesh(new THREE.PlaneGeometry(r.w-2,1.1),new THREE.MeshBasicMaterial({color:new THREE.Color(1,0.25,0.1).multiplyScalar(2),transparent:true,opacity:0.0,depthWrite:false})); strip.rotation.x=-PI/2; strip.position.set(r.cx,0.05,z); scene.add(strip); const beam=new THREE.Mesh(new THREE.BoxGeometry(r.w-2,0.4,0.4),charM.clone()); beam.userData.noMerge=true; beam.position.set(r.cx,6,z); scene.add(beam); const fl=new THREE.Mesh(new THREE.BoxGeometry(r.w-2.2,0.1,0.42),emberM); beam.add(fl); fl.position.y=0.2;
        W.traps.push({kind:'rafter',x:r.cx,z,r:0.7,hw:(r.w-2)/2,strip,beam,off:R()*7,hit:false}); }
    }
  }
  W.themeId=id;
}
