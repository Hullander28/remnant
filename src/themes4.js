// Floors 11-12 themes (PREVIEW, gameD only): The Bone Orchard, The Clockwork Ossuary.
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261213w';
import { N } from './grid.js?v=20261213w';
import * as M from '../lib/models.js?v=20261213w';
const PI=Math.PI;
export const THEMES4={
 11:{id:'orchard',f4:true,title:'The Bone Orchard',sub:'Pale trees, shallow graves. Nothing here stays down',bg:0x080606,fog:[0x1a1414,15,40],hemi:[0xb8a8a0,0x140c0c,0.62],moon:[0xffd8d0,0.65],torch:0xff6a5a,torchLight:0xff7a6a,bossFill:0xff5a6a,brick:0x8a7a72,floor:[0.78,0.7,0.66],stone:0x9a8a80,flame:0xff4a3a,boss:'The Pale Gardener'},
 12:{id:'clock',f4:true,title:'The Clockwork Ossuary',sub:'Brass and bone, wound tight. Mind the rhythm',bg:0x0a0704,fog:[0x1c140a,15,42],hemi:[0xc8a060,0x120c06,0.6],moon:[0xffe0a0,0.6],torch:0xffc060,torchLight:0xffc870,bossFill:0x8ae0ff,brick:0x8a7458,floor:[0.88,0.76,0.56],stone:0xa48c6a,flame:0xff9a40,boss:'The Horologist'}
};
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  TX.roots=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='rgba(120,70,60,0.95)'; x.lineCap='round'; for(let i=0;i<9;i++){ const a=i/9*PI*2; x.lineWidth=7-i%3*2; x.beginPath(); x.moveTo(64,64); x.quadraticCurveTo(64+Math.cos(a+0.6)*40,64+Math.sin(a+0.6)*40,64+Math.cos(a)*60,64+Math.sin(a)*60); x.stroke(); } x.strokeStyle='rgba(255,90,106,0.9)'; x.lineWidth=4; x.beginPath(); x.arc(64,64,58,0,PI*2); x.stroke(); });
  TX.hazard=tex(128,128,(x,w,h)=>{ x.fillStyle='#1a1208'; x.fillRect(0,0,w,h); x.fillStyle='#e0a030'; for(let i=-4;i<8;i++){ x.beginPath(); x.moveTo(i*24,0); x.lineTo(i*24+12,0); x.lineTo(i*24+12-128,128); x.lineTo(i*24-128,128); x.fill(); } x.strokeStyle='#2a1c0c'; x.lineWidth=10; x.strokeRect(5,5,w-10,h-10); });
  return TX; }
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);
const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };  /* keep a 2-cell ring around the stairwell clear of props */
export function decorate4(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id, G=L.grid, upd=W.updaters;
  const bark=M.std(0xe4dccc,{roughness:0.7}), barkDk=M.std(0xb8ac98,{roughness:0.75}), leafR=M.std(0x8a2030,{side:THREE.DoubleSide,roughness:0.8}), soil=M.std(0x3a2a22,{roughness:1}), stone=M.std(TH.stone,{map:TEX.stone}), lampM=M.glow(0xff5a4a,2.2), boneM=M.std(0xe0d6bc);
  const brass=M.std(0xc89a40,{metalness:0.85,roughness:0.3}), brass2=M.std(0x8a6a2a,{metalness:0.8,roughness:0.35}), steel=M.std(0x6a707a,{metalness:0.8,roughness:0.3}), blueM=M.glow(0x8ae0ff,2.2);
  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='orchard'){
      // pale bone trees: lathe trunk, forked branches, a few blood-red leaves; a hanging red lantern on some
      const nt=big?2:1; for(let k=0;k<nt;k++){ const x=r.x+2+R()*(r.w-4), z=r.z+2+R()*(r.h-4); if(!free(L,x,z)||isStair) continue; const h=2.6+R()*1.2;
        M.add(scene,new THREE.LatheGeometry([[0.32,0],[0.24,0.4],[0.2,h*0.6],[0.14,h]].map(p=>new THREE.Vector2(p[0],p[1])),10),bark,[x,0,z]);
        for(let q=0;q<5;q++){ const a=q/5*PI*2+R(); const len=0.9+R()*0.8; const br=M.add(scene,M.Cy(0.04,0.1,len,6),barkDk,[x+Math.cos(a)*len*0.35,h*0.7+q*0.12+len*0.3,z+Math.sin(a)*len*0.35],[Math.sin(a)*0.9,0,-Math.cos(a)*0.9]); for(let l=0;l<3;l++) M.add(scene,new THREE.PlaneGeometry(0.18,0.26),leafR,[x+Math.cos(a)*len*0.75+(R()-0.5)*0.3,h*0.7+q*0.12+len*0.6+(R()-0.5)*0.3,z+Math.sin(a)*len*0.75+(R()-0.5)*0.3],[R()*3,R()*3,0]).castShadow=false; }
        for(let q=0;q<4;q++){ const a=q/4*PI*2+0.4; M.add(scene,M.Co(0.1,0.9,5),barkDk,[x+Math.cos(a)*0.35,0.06,z+Math.sin(a)*0.35],[Math.sin(a)*1.3,0,-Math.cos(a)*1.3]).castShadow=false; }
        if(R()<0.6){ M.add(scene,M.Cy(0.01,0.01,0.5,4),barkDk,[x+0.6,h*0.62,z]); M.add(scene,M.Sp(0.13,10,8),lampM,[x+0.6,h*0.62-0.33,z]).castShadow=false; }
        block(x,z); }
      // grave rows: mounds + rounded headstones
      for(let k=0;k<Math.max(2,(r.w*r.h/28)|0);k++){ const x=(r.x+1+R()*(r.w-2)|0)+0.5, z=(r.z+1+R()*(r.h-2)|0)+0.5; if(!free(L,x,z)||isStart) continue; const mo=M.add(scene,M.Sp(0.5,10,6),soil,[x,0.0,z+0.2]); mo.scale.set(0.9,0.35,1.5); mo.castShadow=false; M.add(scene,M.B(0.55,0.6,0.12),stone,[x,0.3,z-0.6]); M.add(scene,M.Cy(0.275,0.275,0.12,14),stone,[x,0.6,z-0.6],[PI/2,0,0]); if(R()<0.4) M.add(scene,M.Sp(0.09,8,6),boneM,[x+0.25,0.05,z+0.6]); }
      // TRAP: grasping roots (ring telegraph, then roots snap shut and hold you for a moment)
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),new THREE.MeshBasicMaterial({map:T.roots,transparent:true,depthWrite:false,color:new THREE.Color(1.2,1,1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        const claws=new THREE.Group(); for(let q=0;q<6;q++){ const a=q/6*PI*2; const c=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.9,5),barkDk.clone()); c.position.set(Math.cos(a)*0.6,0.3,Math.sin(a)*0.6); c.rotation.set(-Math.sin(a)*0.6,0,Math.cos(a)*0.6); claws.add(c); } claws.position.set(x,-0.9,z); claws.userData.noMerge=true; scene.add(claws);
        W.traps.push({kind:'roots',x,z,r:1.0,m,claws,off:R()*6}); upd.push(t=>{ const p=(t+x)%6; const tele=p>3.6&&p<4.6, on=p>=4.6&&p<5.6; m.material.opacity=tele?0.5+0.5*Math.abs(Math.sin(p*10)):0.55; claws.position.y=on?0:tele?-0.9+(p-3.6)*0.3:-0.9; }); }
    }
    if(id==='clock'){
      // wall clockwork: big brass gears turning on the north wall, bone-and-brass niches
      for(let i=r.x+2;i<r.x+r.w-2;i+=5){ if(G[(r.z-1)*N+i]!==0) continue; const gg=new THREE.Group(); const rr=0.8+((i*7)%3)*0.25; gg.add(new THREE.Mesh(new THREE.TorusGeometry(rr,0.1,6,28),brass)); for(let k=0;k<14;k++){ const a=k/14*PI*2; const tt=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.22,0.14),brass); tt.position.set(Math.cos(a)*(rr+0.12),Math.sin(a)*(rr+0.12),0); tt.rotation.z=a; gg.add(tt); } for(let k=0;k<3;k++){ const sp=new THREE.Mesh(new THREE.BoxGeometry(0.08,rr*2,0.06),brass2); sp.rotation.z=k*PI/3; gg.add(sp); } gg.position.set(i+0.5,2.2,r.z+0.18); scene.add(gg); const dir=(i%2?1:-1); upd.push(t=>{ gg.rotation.z=t*0.4*dir; });
        M.add(scene,M.Cy(0.14,0.14,0.2,10),brass2,[i+0.5,2.2,r.z+0.12],[PI/2,0,0]); }
      // skull niches with blue lamps
      for(let i=r.x+4;i<r.x+r.w-2;i+=5){ if(G[(r.z-1)*N+i]!==0) continue; for(let q=0;q<3;q++){ M.add(scene,M.Sp(0.16,10,8),boneM,[i+0.5+(q-1)*0.4,1.0,r.z+0.2]); } M.add(scene,M.B(1.5,0.08,0.3),brass2,[i+0.5,0.82,r.z+0.18]); M.add(scene,M.Sp(0.08,8,6),blueM,[i+0.5,1.45,r.z+0.2]).castShadow=false; }
      // floor gearwork + pendulum posts
      if(big&&!isStart&&!isStair){ const x=r.cx+0.5, z=r.cz+0.5; if(free(L,x,z)){ M.add(scene,M.Cy(0.18,0.24,3.2,10),brass2,[x,1.6,z]); M.add(scene,M.B(1.6,0.16,0.16),brass,[x,3.2,z]); const pen=new THREE.Group(); pen.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,2.0,6),brass)); pen.children[0].position.y=-1; const bob=new THREE.Mesh(new THREE.SphereGeometry(0.22,12,9),boneM); bob.position.y=-2.1; pen.add(bob); pen.position.set(x+0.6,3.2,z); scene.add(pen); upd.push(t=>{ pen.rotation.z=Math.sin(t*1.9)*0.5; }); block(x,z); } }
      // TRAP: timed crushers -- hazard-striped plate, a heavy piston block that slams down on a beat
      if(!isStart&&!isStair&&R()<0.9) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),new THREE.MeshBasicMaterial({map:T.hazard,color:new THREE.Color(1.2,1.1,1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        const cr=new THREE.Group(); const blk=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.7,1.4),steel); cr.add(blk); const cap=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.12,1.5),brass); cap.position.y=0.4; cr.add(cap); const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.16,4,10),brass2); rod.position.y=2.4; cr.add(rod); cr.position.set(x,3.4,z); cr.userData.noMerge=true; scene.add(cr);
        const off=k*1.5+R(); W.traps.push({kind:'crusher',x,z,r:0.8,m,cr,off}); upd.push(t=>{ const p=(t+off)%3.0; cr.position.y=p<1.6?3.4:p<1.75?3.4-(p-1.6)/0.15*3.05:p<2.3?0.35:0.35+(p-2.3)/0.7*3.05; m.material.color.setRGB(p>1.0&&p<1.6?1.2+Math.abs(Math.sin(p*14)):1.2,1.1,1); }); }
    }
  }
  W.themeId=id;
}
