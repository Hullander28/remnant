// Floors 6-8 themes: The Bramble Crypt, The Frostbound Nave, The Starless Observatory.
// Static decor shares materials so mergeStatics() collapses it (phone draw-call budget). Traps reuse the existing trap kinds: 6 = spore bloom ('vent'), 7 = falling icicle ('chandelier'), 8 = star-sigil plate ('bell').
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261213q';
import * as M from '../lib/models.js?v=20261213q';
import { N } from './grid.js?v=20261213q';
const PI=Math.PI;
export const THEMES2={
 6:{id:'bramble',more:true,title:'The Bramble Crypt',sub:'Roots through the bones. Something is still growing down here',bg:0x040a05,fog:[0x0a160c,15,40],hemi:[0x5a8a5a,0x0c140a,0.62],moon:[0xb8ffc8,0.55],torch:0xcfff7a,torchLight:0xb8ff70,bossFill:0xb8ff6a,brick:0x7a9a68,floor:[0.58,0.74,0.52],stone:0x869674,flame:0xc8ff70,boss:'The Briar Matron',elite:'wretch'},
 7:{id:'frost',more:true,title:'The Frostbound Nave',sub:'A cathedral sealed in ice. The bells froze mid-toll',bg:0x04080e,fog:[0x0a1422,15,42],hemi:[0x7ab4dc,0x0a1018,0.7],moon:[0xd8f0ff,0.8],torch:0xa8e8ff,torchLight:0x9ad8ff,bossFill:0x7ae8ff,brick:0x8aa8c0,floor:[0.7,0.84,0.98],stone:0xa8c4d8,flame:0x9ae0ff,boss:'Rimefang',elite:'sentinel'},
 8:{id:'observatory',more:true,title:'The Starless Observatory',sub:'The last chart. Every star on it has gone out',bg:0x03040c,fog:[0x080a1c,16,44],hemi:[0x5a6ac8,0x0c0c1a,0.58],moon:[0x9ab0ff,0.65],torch:0xffe6a0,torchLight:0xffd890,bossFill:0xffd070,brick:0x4a5488,floor:[0.5,0.55,0.9],stone:0x7a84b8,flame:0xffe08a,boss:'The Astronomer',elite:'wisp'}
};
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  TX.vines=tex(128,256,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='#2e5a28'; x.lineWidth=5; for(let i=0;i<5;i++){ let px=14+i*24; x.beginPath(); x.moveTo(px,0); for(let y=0;y<h;y+=16){ px+=Math.sin(y*0.07+i*2)*5; x.lineTo(px,y); } x.stroke(); for(let y=20;y<h-10;y+=26){ const lx=14+i*24+Math.sin(y*0.07+i*2)*5; x.fillStyle=(y+i)%52<26?'#4a8a3a':'#6aaa48'; x.beginPath(); x.ellipse(lx+(i%2?9:-9),y,10,5,(i%2?0.6:-0.6),0,PI*2); x.fill(); } } x.fillStyle='#d8ff7a'; for(let i=0;i<7;i++){ x.beginPath(); x.arc(12+((i*37)%110),30+((i*53)%200),3,0,PI*2); x.fill(); } });
  TX.star=tex(128,128,(x,w,h)=>{ x.fillStyle='#10143a'; x.fillRect(0,0,w,h); x.strokeStyle='#ffd070'; x.lineWidth=4; x.strokeRect(6,6,w-12,h-12); x.beginPath(); x.arc(w/2,h/2,38,0,PI*2); x.stroke(); x.fillStyle='#ffd070'; x.beginPath(); for(let i=0;i<10;i++){ const a=-PI/2+i*PI/5, r=i%2?14:34; x.lineTo(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r); } x.closePath(); x.fill(); });
  TX.chart=tex(256,256,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='rgba(255,208,112,0.8)'; x.lineWidth=3; for(const r of [118,92,62]){ x.beginPath(); x.arc(w/2,h/2,r,0,PI*2); x.stroke(); } for(let i=0;i<12;i++){ const a=i/12*PI*2; x.beginPath(); x.moveTo(w/2+Math.cos(a)*62,h/2+Math.sin(a)*62); x.lineTo(w/2+Math.cos(a)*118,h/2+Math.sin(a)*118); x.stroke(); } x.fillStyle='rgba(255,240,184,0.95)'; for(let i=0;i<14;i++){ x.beginPath(); x.arc(w/2+Math.cos(i*1.9)*(30+((i*17)%80)),h/2+Math.sin(i*1.9)*(30+((i*17)%80)),4,0,PI*2); x.fill(); } });
  TX.puff=tex(64,64,(x)=>{ const g=x.createRadialGradient(32,32,2,32,32,30); g.addColorStop(0,'rgba(255,255,255,0.9)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
  return TX; }
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);
const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };  /* keep a 2-cell ring around the stairwell clear of props */
export function decorate2(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id, G=L.grid, upd=W.updaters;
  const stone=M.std(TH.stone,{map:TEX.stone}), dark=M.std(0x141a24,{metalness:0.5,roughness:0.5}), brass=M.std(0xc9a24a,{metalness:0.8,roughness:0.3}), flame=M.glow(TH.flame,2.4);
  const leafM=M.std(0x3f7a34), leafM2=M.std(0x5a9a40), thornM=M.std(0xcfc7a0), capM=M.std(0x8a3a5a), stemM=M.std(0xd8d0b4), sporeM=M.glow(0xd8ff7a,2.2), rootM=M.std(0x5a4a34);
  const iceM=M.std(0xcff0ff,{roughness:0.25,metalness:0.1,emissive:0x3a7a9a,emissiveIntensity:0.5}), snowM=M.std(0xf2f8ff,{roughness:0.9}), iceGlow=M.glow(0x7ae8ff,2.2);
  const shelfM=M.std(0x2a2038,{map:TEX.wood}), spineA=M.std(0x7a2a3a), spineB=M.std(0x2a5a7a), spineC=M.std(0xb89a3a), starM=M.glow(0xfff0b8,3), lensM=M.glow(0x8ad8ff,2.6);
  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='bramble'){
      for(let i=r.x+2;i<r.x+r.w-1;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const v=new THREE.Mesh(new THREE.PlaneGeometry(1.8,3.8),new THREE.MeshStandardMaterial({map:T.vines,transparent:true,alphaTest:0.4,roughness:0.9,side:THREE.DoubleSide,emissive:0x1a3a14,emissiveIntensity:0.5})); v.position.set(i+0.5,2.3,r.z+0.06); v.userData.noMerge=true; scene.add(v); }
      for(let k=0;k<Math.max(2,(r.w*r.h/30)|0);k++){ const x=r.x+0.8+R()*(r.w-1.6), z=r.z+0.8+R()*(r.h-1.6); if(!free(L,x,z)) continue; const n=5+((R()*5)|0); for(let q=0;q<n;q++){ const h=0.5+R()*0.9, a=R()*6.28, rr=R()*0.5; M.add(scene,M.Co(0.07,h,4),thornM,[x+Math.cos(a)*rr,h/2,z+Math.sin(a)*rr],[(R()-0.5)*0.9,R()*3,(R()-0.5)*0.9]); } for(let q=0;q<4;q++){ const a=R()*6.28; M.add(scene,M.Do(0.28),leafM,[x+Math.cos(a)*0.5,0.18,z+Math.sin(a)*0.5]).castShadow=false; } }
      if(big&&!isStair){ for(let k=0;k<2;k++){ const x=r.x+2+R()*(r.w-4), z=r.z+2+R()*(r.h-4); if(!free(L,x,z)) continue; const s=0.8+R()*0.8; const cap=new THREE.Mesh(new THREE.SphereGeometry(0.9*s,12,7,0,PI*2,0,PI/2),capM); cap.position.set(x,1.2*s,z); scene.add(cap); M.add(scene,M.Cy(0.18*s,0.26*s,1.2*s,8),stemM,[x,0.6*s,z]); M.add(scene,M.Cy(0.8*s,0.8*s,0.05,12),sporeM,[x,1.18*s,z]).castShadow=false; block(x,z); } }
      for(let q=0;q<Math.max(3,(r.w/2)|0);q++){ const x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); if(!free(L,x,z)) continue; M.add(scene,M.Co(0.22,2.2,5),rootM,[x,0.08,z],[PI/2,R()*6,0.1]).castShadow=false; }
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const plant=new THREE.Group(); for(let p=0;p<7;p++){ const a=p/7*PI*2; const pet=new THREE.Mesh(new THREE.SphereGeometry(0.5,8,6).scale(0.35,1,0.18),new THREE.MeshStandardMaterial({color:0xd8789a,roughness:0.7,emissive:0x5a1a30,emissiveIntensity:0.6})); pet.position.set(Math.sin(a)*0.5,0.45,Math.cos(a)*0.5); pet.rotation.set(Math.cos(a)*0.7,a,0); plant.add(pet); } const core=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),M.glow(0xd8ff7a,2.4)); core.position.y=0.4; plant.add(core); plant.position.set(x,0,z); scene.add(plant);
        const jet=new THREE.Mesh(new THREE.ConeGeometry(1.5,1.6,16,1,true),new THREE.MeshBasicMaterial({map:T.puff,color:0xb8ff70,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})); jet.position.set(x,0.8,z); jet.scale.set(1,0.01,1); scene.add(jet);
        W.traps.push({kind:'vent',x,z,r:1.3,m:core,jet,t:R()*4,cd:0,bloom:plant}); }
    }
    if(id==='frost'){
      for(let i=r.x+2;i<r.x+r.w-1;i+=2){ if(G[(r.z-1)*N+i]!==0||R()<0.35) continue; const h=0.6+R()*1.4; M.add(scene,M.Co(0.1+R()*0.08,h,5),iceM,[i+0.5,3.9-h/2,r.z+0.2],[PI,0,0]); }
      for(let k=0;k<Math.max(2,(r.w*r.h/26)|0);k++){ const x=r.x+0.8+R()*(r.w-1.6), z=r.z+0.8+R()*(r.h-1.6); if(!free(L,x,z)) continue; for(let q=0;q<4;q++){ const h=0.6+R()*1.8, a=R()*6.28, rr=R()*0.5; M.add(scene,M.Co(0.16+R()*0.14,h,5),iceM,[x+Math.cos(a)*rr,h/2,z+Math.sin(a)*rr],[(R()-0.5)*0.4,R()*3,(R()-0.5)*0.4]); } M.add(scene,M.Do(0.35),snowM,[x,0.1,z]).castShadow=false; M.add(scene,M.Cy(0.1,0.1,0.01,6),iceGlow,[x,0.02,z]).castShadow=false; }
      for(let q=0;q<Math.max(3,(r.w*r.h/30)|0);q++){ const x=r.x+0.8+R()*(r.w-1.6), z=r.z+0.8+R()*(r.h-1.6); if(!free(L,x,z)) continue; const s=0.3+R()*0.5; const d=M.add(scene,M.Do(s),snowM,[x,s*0.3,z]); d.scale.set(1.6,0.45,1.2); d.castShadow=false; }
      if(big&&!isStart&&!isStair&&R()<0.8){ const x=r.cx+0.5, z=r.cz+0.5; if(free(L,x,z)){ M.add(scene,M.Cy(0.5,0.6,3.4,8),iceM,[x,1.7,z]); M.add(scene,M.Co(0.6,0.8,8),iceM,[x,3.7,z]); block(x,z); } }
      if(!isStart&&!isStair&&big){ const ic=new THREE.Group(); ic.add(new THREE.Mesh(new THREE.ConeGeometry(0.4,2.2,6),iceM)); ic.children[0].rotation.x=PI; ic.visible=false; scene.add(ic); W.traps.push({kind:'chandelier',room:r,x:r.cx,z:r.cz,r:1.4,t:2+R()*3,state:0,mesh:ic}); }
    }
    if(id==='observatory'){
      if(G[(r.z-1)*N+(r.cx|0)]===0){ for(let i=r.x+1;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; M.add(scene,M.B(2.6,3.2,0.5),shelfM,[i+1,1.7,r.z+0.28]); for(let row=0;row<4;row++) for(let b=0;b<8;b++) M.add(scene,M.B(0.2,0.55,0.34),[spineA,spineB,spineC][(b+row+i)%3],[i-0.1+b*0.3,0.55+row*0.72,r.z+0.5]); } }
      if(big){ const m=new THREE.Mesh(new THREE.PlaneGeometry(min(r.w,r.h)-2,min(r.w,r.h)-2),new THREE.MeshBasicMaterial({map:T.chart,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.85})); m.rotation.x=-PI/2; m.position.set(r.cx,0.035,r.cz); m.userData.noMerge=true; scene.add(m); upd.push(t=>{ m.rotation.z=t*0.05; }); }
      if(big&&!isStart&&!isStair&&R()<0.8){ const x=r.x+r.w-2.5+0.5, z=r.z+2.5+0.5; if(free(L,x,z)){ for(const a of [0,2.1,4.2]) M.add(scene,M.Cy(0.05,0.05,2.2,5),brass,[x+Math.sin(a)*0.5,1.0,z+Math.cos(a)*0.5],[Math.cos(a)*0.3,0,-Math.sin(a)*0.3]); M.add(scene,M.Cy(0.22,0.28,1.8,10),brass,[x,2.3,z],[0.5,0.3,0]); M.add(scene,M.Cy(0.14,0.14,0.05,10),lensM,[x+0.4,2.85,z+0.3],[0.5,0.3,0]).castShadow=false; block(x,z); } }
      for(let k=0;k<Math.max(2,(r.w*r.h/36)|0);k++){ const x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); if(!free(L,x,z)) continue; const rr=0.6; M.add(scene,M.To(rr,0.04,5,24),brass,[x,1.1,z],[PI/2,0,0]); M.add(scene,M.To(rr,0.04,5,24),brass,[x,1.1,z],[0.4,0,0]); M.add(scene,new THREE.SphereGeometry(0.16,8,6),starM,[x,1.1,z]).castShadow=false; M.add(scene,M.Cy(0.05,0.12,1.0,6),brass,[x,0.5,z]); block(x,z); }
      if(!isStart&&!isStair&&R()<0.8) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:T.star,color:new THREE.Color(1.3,1.2,1.0)})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m); W.traps.push({kind:'bell',x,z,r:0.8,m,t:-1,cd:0}); }
    }
  }
  W.themeId=id;
}
function min(a,b){ return a<b?a:b; }
