// Floors 16-20 themes: The Salt Psalm, The Lacuna, The Almonry, The Quietude, The Palinode.
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261224c';
import { N } from './grid.js?v=20261224c';
import * as M from '../lib/models.js?v=20261224c';
const PI=Math.PI;

export const THEMES6={
 16:{id:'salt',f6:true,title:'The Salt Psalm',sub:'The choir sings in crust and rose',bg:0x0c080a,fog:[0x22181d,15,42],hemi:[0xf0dce4,0x181014,0.68],moon:[0xffe8ee,0.72],torch:0xf09cb8,torchLight:0xf4a8c0,bossFill:0xffb6cc,brick:0x9c8e94,floor:[0.90,0.84,0.86],stone:0xb8a8ae,flame:0xf496b2,boss:'The Psalmist'},
 17:{id:'lacuna',f6:true,title:'The Lacuna',sub:'Mind the margins. The map is missing pieces',bg:0x060504,fog:[0x18130d,14,40],hemi:[0xe2cfa8,0x0c0a07,0.64],moon:[0xf2e2be,0.74],torch:0xd8a852,torchLight:0xe4b866,bossFill:0xf0c068,brick:0x5a4e3c,floor:[0.86,0.78,0.62],stone:0x786850,flame:0xe09a3a,boss:'The Cartographer'},
 18:{id:'almonry',f6:true,title:'The Almonry',sub:'Every bowl asks for more than you carry',bg:0x040908,fog:[0x10201d,14,40],hemi:[0x8ecab8,0x0c1412,0.64],moon:[0xd8e8c8,0.68],torch:0xdca84a,torchLight:0xe8b858,bossFill:0xf0c458,brick:0x44665c,floor:[0.56,0.72,0.66],stone:0x4e7468,flame:0xe6a838,boss:'The Almoner'},
 19:{id:'quietude',f6:true,title:'The Quietude',sub:'Even footsteps are weighed and silenced',bg:0x08060e,fog:[0x1a1526,13,36],hemi:[0xc4b4dc,0x100c18,0.62],moon:[0xdfd4f2,0.66],torch:0xa488d8,torchLight:0xb29ae0,bossFill:0xc4a8f0,brick:0x766c88,floor:[0.78,0.74,0.84],stone:0x8e84a0,flame:0x9c7ce0,boss:'The Quietus'},
 20:{id:'palinode',f6:true,title:'The Palinode',sub:'Every blow you strike is remembered here',bg:0x0c0406,fog:[0x220c12,15,42],hemi:[0xe8c4bc,0x16080c,0.64],moon:[0xffe0d0,0.70],torch:0xe85a68,torchLight:0xf07878,bossFill:0xff6a7a,brick:0x743844,floor:[0.74,0.44,0.48],stone:0x944854,flame:0xf04858,boss:'The Palinodist'}
};

function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  TX.saltPlate=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(64,64,6,64,64,60); gr.addColorStop(0,'rgba(255,220,232,0.95)'); gr.addColorStop(0.65,'rgba(218,144,168,0.75)'); gr.addColorStop(1,'rgba(180,108,136,0)'); x.fillStyle=gr; x.beginPath(); x.arc(64,64,58,0,PI*2); x.fill(); x.strokeStyle='rgba(255,244,248,0.95)'; x.lineWidth=3; for(const r of [20,36,52]){ x.beginPath(); x.arc(64,64,r,0,PI*2); x.stroke(); } });
  TX.lacunaSigil=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='rgba(220,68,54,0.92)'; x.lineWidth=4; x.beginPath(); x.arc(64,64,56,0,PI*2); x.stroke(); x.strokeStyle='rgba(232,190,104,0.92)'; x.lineWidth=2.5; x.beginPath(); x.arc(64,64,40,0,PI*2); x.stroke(); for(let i=0;i<8;i++){ const a=i/8*PI*2; x.beginPath(); x.moveTo(64+Math.cos(a)*12,64+Math.sin(a)*12); x.lineTo(64+Math.cos(a)*56,64+Math.sin(a)*56); x.stroke(); } });
  TX.grate=tex(128,128,(x,w,h)=>{ x.fillStyle='#243832'; x.fillRect(0,0,w,h); x.strokeStyle='#b89448'; x.lineWidth=6; x.strokeRect(4,4,w-8,h-8); x.fillStyle='#0a100e'; for(let i=18;i<w-18;i+=18) x.fillRect(i,16,9,h-32); });
  TX.mistPool=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(64,64,4,64,64,60); gr.addColorStop(0,'rgba(176,144,232,0.85)'); gr.addColorStop(0.7,'rgba(116,92,168,0.55)'); gr.addColorStop(1,'rgba(72,56,112,0)'); x.fillStyle=gr; x.beginPath(); x.arc(64,64,58,0,PI*2); x.fill(); x.strokeStyle='rgba(230,220,248,0.7)'; x.lineWidth=2; x.beginPath(); x.arc(64,64,44,0,PI*2); x.stroke(); });
  TX.steam=tex(64,128,(x,w,h)=>{ const gr=x.createLinearGradient(0,h,0,0); gr.addColorStop(0,'rgba(240,196,96,0.9)'); gr.addColorStop(0.6,'rgba(160,210,185,0.45)'); gr.addColorStop(1,'rgba(160,210,185,0)'); x.fillStyle=gr; x.fillRect(0,0,w,h); });
  return TX;
}

const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);

export function decorate6(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id, G=L.grid;
  const stone=M.std(TH.stone,{map:TEX.stone});
  const saltM=M.std(0xf2e8ec,{roughness:0.35,metalness:0.08}), roseM=M.glow(0xf09cb8,2.2);
  const inkM=M.std(0x161210,{roughness:0.8}), parchM=M.std(0xd8c69e,{roughness:0.75}), brass=M.std(0xc89a40,{metalness:0.82,roughness:0.32});
  const verdi=M.std(0x4a786c,{metalness:0.55,roughness:0.45}), gold=M.std(0xd4a644,{metalness:0.85,roughness:0.3});
  const boneM=M.std(0xe4dce8,{roughness:0.6}), lavM=M.std(0x7c6a9c,{roughness:0.7}), lavGlow=M.glow(0xb496e8,2.0);
  const wineM=M.std(0x641826,{roughness:0.35,metalness:0.15}), ivoryM=M.std(0xeee6d8,{roughness:0.45}), rubyGlow=M.glow(0xf04a60,2.2);

  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='salt'){
      // Salt crystal spires along north wall + dusty-rose hymn candles
      for(let i=r.x+2;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Co(0.26,1.8,6),saltM,[x,0.9,z]); M.add(scene,M.Co(0.16,1.1,5),saltM,[x+0.22,0.55,z+0.12],[0.15,0,-0.2]); M.add(scene,M.Sp(0.08,7,5),roseM,[x,1.88,z]).castShadow=false; }
      if(big&&!isStart&&!isStair&&R()<0.8){ const x=r.cx+0.5, z=r.z+2.2; if(free(L,x,z)){ M.add(scene,M.Cy(0.12,0.22,1.5,8),saltM,[x,0.75,z]); M.add(scene,M.To(0.45,0.05,5,18),roseM,[x,1.6,z],[PI/2,0,0]).castShadow=false; block(x,z); } }
      // TRAP: bell-plate (salt hymn chime plate)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
        const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7),new THREE.MeshBasicMaterial({map:T.saltPlate,transparent:true,depthWrite:false,color:new THREE.Color(1.2,1.0,1.1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        W.traps.push({kind:'bell',x,z,r:0.9,m,t:-1,cd:0}); }
    }
    if(id==='lacuna'){
      // Ink-black rift strips on floor + brass surveyor plinths along walls
      for(let i=r.x+2;i<r.x+r.w-2;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.B(0.55,1.8,0.4),stone,[x,0.9,z]); M.add(scene,M.To(0.32,0.04,5,16),brass,[x,2.15,z],[0,0.4,0]); M.add(scene,M.To(0.22,0.03,5,14),brass,[x,2.15,z],[PI/2,0,0]); }
      for(let k=0;k<(big?2:1);k++){ const x=r.x+1.5+R()*(r.w-3), z=r.z+1.5+R()*(r.h-3); if(!free(L,x,z)) continue;
        const crack=new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.28),inkM); crack.rotation.x=-PI/2; crack.rotation.z=R()*PI; crack.position.set(x,0.03,z); scene.add(crack); }
      // TRAP: sigil-plate (cartographic astrolabe sigil)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
        const m=new THREE.Mesh(new THREE.PlaneGeometry(2.0,2.0),new THREE.MeshBasicMaterial({map:T.lacunaSigil,transparent:true,depthWrite:false,color:new THREE.Color(1,1,1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        const pil=new THREE.Mesh(new THREE.CylinderGeometry(0.85,0.95,4,16,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xe85a3a).multiplyScalar(1.8),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); pil.position.set(x,2,z); pil.visible=false; scene.add(pil);
        W.traps.push({kind:'sigil',x,z,r:0.95,m,pil,off:k*2.5+R()*2}); }
    }
    if(id==='almonry'){
      // Verdigris arches & offering basins
      for(let i=r.x+2;i<r.x+r.w-2;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Cy(0.22,0.28,2.8,8),verdi,[x,1.4,z]); M.add(scene,M.To(0.32,0.06,5,14),gold,[x,2.8,z],[PI/2,0,0]); }
      if(big&&!isStart&&!isStair&&R()<0.8){ const x=r.x+2.5, z=r.z+2.5; if(free(L,x,z)){ M.add(scene,M.Cy(0.55,0.3,0.75,10),verdi,[x,0.38,z]); M.add(scene,M.Cy(0.46,0.46,0.06,10),gold,[x,0.78,z]); block(x,z); } }
      // TRAP: vent (verdigris offering grate venting molten-gold steam)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
        const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:T.grate,color:new THREE.Color(0.9,0.85,0.6)})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m);
        const jet=new THREE.Mesh(new THREE.ConeGeometry(0.75,3.2,12,1,true),new THREE.MeshBasicMaterial({map:T.steam,color:0xf4c860,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); jet.position.set(x,1.6,z); jet.rotation.x=PI; scene.add(jet);
        W.traps.push({kind:'vent',x,z,r:1.25,m,jet,t:R()*4,cd:0}); }
    }
    if(id==='quietude'){
      // Bone cloister pilasters & muted lavender hush-pillars
      for(let i=r.x+2;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Cy(0.18,0.22,3.0,8),boneM,[x,1.5,z]); M.add(scene,M.Sp(0.12,8,6),lavGlow,[x,3.08,z]).castShadow=false; }
      if(big&&!isStart&&!isStair){ const x=r.cx+0.5, z=r.cz+0.5; if(free(L,x,z)){ M.add(scene,M.Cy(0.32,0.42,1.6,10),lavM,[x,0.8,z]); M.add(scene,M.Sp(0.28,10,8),boneM,[x,1.8,z]); block(x,z); } }
      // TRAP: expanding-pool ('flood' lavender silence pool)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
        const m=new THREE.Mesh(new THREE.CircleGeometry(1.15,20),new THREE.MeshBasicMaterial({map:T.mistPool,transparent:true,opacity:0.5,depthWrite:false})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m);
        const pool=new THREE.Mesh(new THREE.CircleGeometry(1.35,20),new THREE.MeshBasicMaterial({map:T.mistPool,color:new THREE.Color(0.95,0.8,1.35),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); pool.rotation.x=-PI/2; pool.position.set(x,0.055,z); scene.add(pool);
        W.traps.push({kind:'flood',x,z,r:1.3,m,pool,off:R()*6}); }
    }
    if(id==='palinode'){
      // Fluted ivory columns + wine-red marble wainscot panels
      for(let i=r.x+2;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Cy(0.24,0.28,3.2,10),ivoryM,[x,1.6,z]); M.add(scene,M.B(0.7,0.24,0.5),wineM,[x,0.12,z]); M.add(scene,M.B(0.7,0.24,0.5),wineM,[x,3.15,z]); }
      if(big&&!isStart){ const cx=r.x+2.2, cz=r.z+2.2; if(free(L,cx,cz)){ M.add(scene,M.Cy(0.08,0.2,1.5,8),ivoryM,[cx,0.75,cz]); M.add(scene,M.Sp(0.11,8,6),rubyGlow,[cx,1.62,cz]).castShadow=false; block(cx,cz); } }
      // TRAP: chandelier (wine & ivory chandelier)
      if(!isStart&&!isStair&&big) W.traps.push({kind:'chandelier',room:r,x:r.cx,z:r.cz,r:1.6,t:2+R()*3,state:0});
    }
  }
  W.themeId=id;
}
