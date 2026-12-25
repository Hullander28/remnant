// Floors 21-25 themes: The Interregnum, The Long Wake, The Keelgrave, The Unlit Gallery, The Afterword.
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261224c';
import { N } from './grid.js?v=20261224c';
import * as M from '../lib/models.js?v=20261224c';
const PI=Math.PI;

export const THEMES7={
 21:{id:'interregnum',f7:true,title:'The Interregnum',sub:'The chair is empty. The guards still swear',bg:0x070708,fog:[0x181616,14,40],hemi:[0xc4beb8,0x100e0d,0.62],moon:[0xd8cec4,0.68],torch:0xc88254,torchLight:0xd48e60,bossFill:0xe09a64,brick:0x666260,floor:[0.66,0.64,0.62],stone:0x76726e,flame:0xd47842,boss:'The Regent'},
 22:{id:'wake',f7:true,title:'The Long Wake',sub:'The procession never reaches the door',bg:0x040406,fog:[0x0e0e14,13,38],hemi:[0xd4d8e4,0x08080c,0.58],moon:[0xeef2ff,0.72],torch:0xe8e4d8,torchLight:0xf0ece0,bossFill:0xeef4ff,brick:0x36363e,floor:[0.44,0.44,0.50],stone:0x484852,flame:0xf4f0e4,boss:'The Keening'},
 23:{id:'keelgrave',f7:true,title:'The Keelgrave',sub:'Every hull that sank found the same floor',bg:0x03080a,fog:[0x0a1c22,13,38],hemi:[0x7ab8c4,0x081214,0.60],moon:[0x9cdce6,0.68],torch:0x3ec8c4,torchLight:0x52dad6,bossFill:0x58e4de,brick:0x2e4246,floor:[0.40,0.54,0.56],stone:0x385056,flame:0x42dcd4,boss:'The Keelwright'},
 24:{id:'unlit',f7:true,title:'The Unlit Gallery',sub:'Keep your lantern close. Something drinks the wick',bg:0x03040c,fog:[0x060818,8,23],hemi:[0x5a68a4,0x050610,0.42],moon:[0x8ea0e0,0.44],torch:0xffb858,torchLight:0xffc46a,bossFill:0xffb850,brick:0x2a3052,floor:[0.42,0.46,0.64],stone:0x363e66,flame:0xffb448,boss:'The Lamplighter'},
 25:{id:'afterword',f7:true,title:'The Afterword',sub:'The last page has been waiting since Floor One',bg:0x050406,fog:[0x141008,15,44],hemi:[0xe4c478,0x0e0a06,0.66],moon:[0xffe098,0.74],torch:0xf4c050,torchLight:0xffcc62,bossFill:0xffd468,brick:0x282428,floor:[0.48,0.44,0.38],stone:0x38322c,flame:0xffc448,boss:'The Colophon'}
};

function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  TX.crush=tex(128,128,(x,w,h)=>{ x.fillStyle='#2a2624'; x.fillRect(0,0,w,h); x.strokeStyle='#b87246'; x.lineWidth=6; x.strokeRect(6,6,w-12,h-12); x.beginPath(); x.moveTo(16,16); x.lineTo(w-16,h-16); x.moveTo(w-16,16); x.lineTo(16,h-16); x.stroke(); });
  TX.wakeRoot=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(64,64,4,64,64,58); gr.addColorStop(0,'rgba(240,244,255,0.85)'); gr.addColorStop(0.7,'rgba(170,178,198,0.45)'); gr.addColorStop(1,'rgba(40,40,52,0)'); x.fillStyle=gr; x.beginPath(); x.arc(64,64,58,0,PI*2); x.fill(); x.strokeStyle='rgba(245,248,255,0.9)'; x.lineWidth=3; x.beginPath(); x.arc(64,64,46,0,PI*2); x.stroke(); });
  TX.colophon=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='rgba(248,200,88,0.95)'; x.lineWidth=4; x.beginPath(); x.arc(64,64,56,0,PI*2); x.stroke(); x.lineWidth=2; x.beginPath(); x.arc(64,64,40,0,PI*2); x.stroke(); for(let i=0;i<6;i++){ const a=i/6*PI*2; x.beginPath(); x.moveTo(64+Math.cos(a)*40,64+Math.sin(a)*40); x.lineTo(64+Math.cos(a+PI*2/3)*40,64+Math.sin(a+PI*2/3)*40); x.stroke(); } x.fillStyle='rgba(255,214,108,0.95)'; x.beginPath(); x.arc(64,64,9,0,PI*2); x.fill(); });
  return TX;
}

const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);

export function decorate7(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id, G=L.grid, upd=W.updaters;
  const stone=M.std(TH.stone,{map:TEX.stone});
  const ashM=M.std(0x6e6a68,{roughness:0.85}), copper=M.std(0xb87246,{metalness:0.82,roughness:0.35});
  const obsi=M.std(0x18181e,{roughness:0.5}), lily=M.std(0xeef0f6,{roughness:0.5}), vigilGlow=M.glow(0xfff0cc,2.2);
  const tarM=M.std(0x12181a,{roughness:0.2,metalness:0.4}), timber=M.std(0x3a2e26,{roughness:0.85}), tealGlow=M.glow(0x48e4dc,2.2);
  const indigoM=M.std(0x1c2240,{roughness:0.7}), frameM=M.std(0x463a2c,{metalness:0.5,roughness:0.5}), shardM=M.std(0x4c5ca8,{metalness:0.7,roughness:0.2,emissive:0x1a2660,emissiveIntensity:0.5});
  const jetM=M.std(0x141216,{roughness:0.4,metalness:0.3}), gold=M.std(0xe4b84c,{metalness:0.88,roughness:0.26}), goldGlow=M.glow(0xffcc58,2.4);

  let roomIdx=0;
  for(const r of L.rooms){ roomIdx++; const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='interregnum'){
      // Ash-grey pillars & dull-copper regency crests
      for(let i=r.x+2;i<r.x+r.w-2;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Cy(0.28,0.32,3.1,8),ashM,[x,1.55,z]); M.add(scene,M.To(0.32,0.06,5,14),copper,[x,2.6,z],[PI/2,0,0]); }
      // TRAP: crusher (dull-copper crown-seal crusher)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
        const m=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),new THREE.MeshBasicMaterial({map:T.crush})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m);
        const cr=new THREE.Group(); cr.add(new THREE.Mesh(new THREE.BoxGeometry(1.3,1.0,1.3),copper)); cr.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.16,3.2,8),ashM)); cr.children[1].position.y=2.1; cr.position.set(x,3.4,z); cr.userData.noMerge=true; scene.add(cr);
        const off=k*1.5+R(); W.traps.push({kind:'crusher',x,z,r:0.8,m,cr,off}); upd.push(t=>{ const p=(t+off)%3.0; cr.position.y=p<1.6?3.4:p<1.75?3.4-(p-1.6)/0.15*2.9:p<2.2?0.5:0.5+(p-2.2)/0.8*2.9; }); }
    }
    if(id==='wake'){
      // Funeral-black biers & lily-white vigil tapers
      for(let i=r.x+2;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Cy(0.06,0.08,0.85,6),lily,[x,0.42,z]); M.add(scene,M.Sp(0.06,6,5),vigilGlow,[x,0.92,z]).castShadow=false;
        M.add(scene,M.Cy(0.05,0.06,0.6,6),lily,[x+0.22,0.3,z+0.12]); M.add(scene,M.Sp(0.05,6,5),vigilGlow,[x+0.22,0.66,z+0.12]).castShadow=false; }
      if(big&&!isStart&&!isStair&&R()<0.75){ const x=r.x+2.4, z=r.z+2.4; if(free(L,x,z)){ M.add(scene,M.B(1.4,0.55,0.75),obsi,[x,0.28,z]); M.add(scene,M.B(1.2,0.08,0.55),lily,[x,0.58,z]); block(x,z); } }
      // TRAP: roots (spectral lily-white mourner tendrils)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
        const m=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.9),new THREE.MeshBasicMaterial({map:T.wakeRoot,transparent:true,depthWrite:false})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); scene.add(m);
        const claws=new THREE.Group(); for(let q=0;q<5;q++){ const a=q/5*PI*2; const c=new THREE.Mesh(new THREE.ConeGeometry(0.11,1.1,5),lily); c.position.set(Math.cos(a)*0.55,0.4,Math.sin(a)*0.55); c.rotation.set(-Math.sin(a)*0.4,0,Math.cos(a)*0.4); claws.add(c); } claws.position.set(x,-1.0,z); claws.userData.noMerge=true; scene.add(claws);
        W.traps.push({kind:'roots',x,z,r:1.0,m,claws,off:R()*6}); upd.push(t=>{ const p=(t+x)%6; const tele=p>3.6&&p<4.6, on=p>=4.6&&p<5.6; m.material.opacity=tele?0.5+0.4*Math.abs(Math.sin(p*12)):on?0.9:0.35; claws.position.y=on?0:-1.0; }); }
    }
    if(id==='keelgrave'){
      // Splintered ship ribs along walls + tar puddles with teal glow
      for(let i=r.x+2;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.3;
        M.add(scene,M.B(0.24,3.0,0.3),timber,[x,1.5,z],[0.25,0,0]); }
      for(let k=0;k<2;k++){ const x=r.x+1.5+R()*(r.w-3), z=r.z+1.5+R()*(r.h-3); if(!free(L,x,z)) continue;
        const p=new THREE.Mesh(new THREE.CircleGeometry(0.65+R()*0.35,14),tarM); p.rotation.x=-PI/2; p.position.set(x,0.03,z); scene.add(p);
        const tg=new THREE.Mesh(new THREE.RingGeometry(0.55,0.68,14),tealGlow); tg.rotation.x=-PI/2; tg.position.set(x,0.035,z); tg.castShadow=false; scene.add(tg); }
      // TRAP: rafter (sweeping hull beam)
      if(!isStart&&!isStair&&big&&R()<0.85){ const z=(r.z+2+R()*(r.h-4)|0)+0.5;
        const strip=new THREE.Mesh(new THREE.PlaneGeometry(r.w-2,1.4),new THREE.MeshBasicMaterial({color:0x48e4dc,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); strip.rotation.x=-PI/2; strip.position.set(r.cx,0.045,z); scene.add(strip);
        const beam=new THREE.Mesh(new THREE.BoxGeometry(r.w-2.2,0.5,0.55),timber); beam.position.set(r.cx,6,z); beam.userData.noMerge=true; scene.add(beam);
        W.traps.push({kind:'rafter',x:r.cx,z,r:0.7,hw:(r.w-2)/2,strip,beam,off:R()*7,hit:false}); }
    }
    if(id==='unlit'){
      // Deep-indigo framed gallery portraits along north wall
      for(let i=r.x+2;i<r.x+r.w-2;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.14;
        M.add(scene,M.B(1.1,1.6,0.08),indigoM,[x,1.8,z]); M.add(scene,M.B(1.26,0.12,0.12),frameM,[x,2.6,z]); M.add(scene,M.B(1.26,0.12,0.12),frameM,[x,1.0,z]); M.add(scene,M.B(0.12,1.7,0.12),frameM,[x-0.58,1.8,z]); M.add(scene,M.B(0.12,1.7,0.12),frameM,[x+0.58,1.8,z]); }
      // TRAP: icicle (indigo crystal gallery spear dropping from ceiling)
      if(!isStart&&!isStair&&big){ const ic=new THREE.Group(); const sp=new THREE.Mesh(new THREE.ConeGeometry(0.42,2.2,6),shardM); sp.rotation.x=PI; ic.add(sp); ic.visible=false; scene.add(ic);
        W.traps.push({kind:'chandelier',room:r,x:r.cx,z:r.cz,r:1.4,t:2+R()*3,state:0,mesh:ic}); }
    }
    if(id==='afterword'){
      // Jet-black & antique-gold inscribed columns, golden colophon rings & braziers
      for(let i=r.x+2;i<r.x+r.w-2;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.25;
        M.add(scene,M.Cy(0.28,0.34,3.3,10),jetM,[x,1.65,z]); M.add(scene,M.To(0.34,0.05,5,16),gold,[x,0.5,z],[PI/2,0,0]); M.add(scene,M.To(0.34,0.05,5,16),gold,[x,2.9,z],[PI/2,0,0]); }
      if(big&&!isStart){ const cx=r.cx+0.5, cz=r.z+1.8; if(free(L,cx,cz)){ M.add(scene,M.Cy(0.28,0.2,0.9,10),jetM,[cx,0.45,cz]); M.add(scene,M.Cy(0.42,0.28,0.24,10),gold,[cx,1.0,cz]); M.add(scene,M.Co(0.26,0.65,8),goldGlow,[cx,1.42,cz]).castShadow=false; block(cx,cz); } }
      // TRAP: mixed traps (sigil / crusher / bell alternating by room)
      if(!isStart&&!isStair&&R()<0.88){
        const kindIdx=roomIdx%3;
        if(kindIdx===0){
          for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
            const m=new THREE.Mesh(new THREE.PlaneGeometry(2.0,2.0),new THREE.MeshBasicMaterial({map:T.colophon,transparent:true,depthWrite:false,color:new THREE.Color(1,1,1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
            const pil=new THREE.Mesh(new THREE.CylinderGeometry(0.85,0.95,4,16,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffc448).multiplyScalar(1.8),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); pil.position.set(x,2,z); pil.visible=false; scene.add(pil);
            W.traps.push({kind:'sigil',x,z,r:0.95,m,pil,off:k*2.5+R()*2}); }
        } else if(kindIdx===1){
          const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(free(L,x,z)){
            const m=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),new THREE.MeshBasicMaterial({map:T.colophon,transparent:true,depthWrite:false})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
            const cr=new THREE.Group(); cr.add(new THREE.Mesh(new THREE.BoxGeometry(1.3,1.0,1.3),gold)); cr.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.16,3.2,8),jetM)); cr.children[1].position.y=2.1; cr.position.set(x,3.4,z); cr.userData.noMerge=true; scene.add(cr);
            const off=R()*2; W.traps.push({kind:'crusher',x,z,r:0.8,m,cr,off}); upd.push(t=>{ const p=(t+off)%3.0; cr.position.y=p<1.6?3.4:p<1.75?3.4-(p-1.6)/0.15*2.9:p<2.2?0.5:0.5+(p-2.2)/0.8*2.9; }); }
        } else {
          for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue;
            const m=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.8),new THREE.MeshBasicMaterial({map:T.colophon,transparent:true,depthWrite:false,color:new THREE.Color(1.2,1.1,0.9)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
            W.traps.push({kind:'bell',x,z,r:0.9,m,t:-1,cd:0}); }
        }
      }
    }
  }
  W.themeId=id;
}
