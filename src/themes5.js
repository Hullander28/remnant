// Floors 13-15 themes (PREVIEW, gameF only): The Mirror Gallery, The Storm Spire, The Remnant Throne.
import * as THREE from 'three';
import { TEX } from '../lib/textures.js?v=20261213r';
import { N } from './grid.js?v=20261213r';
import * as M from '../lib/models.js?v=20261213r';
const PI=Math.PI;
export const THEMES5={
 13:{id:'mirror',f5:true,title:'The Mirror Gallery',sub:'Every frame holds someone. Not always you',bg:0x07060c,fog:[0x16142a,15,40],hemi:[0xc0b8e8,0x0c0a14,0.64],moon:[0xd8e0ff,0.7],torch:0xb48aff,torchLight:0xc0a0ff,bossFill:0x9ad8ff,brick:0x7a7488,floor:[0.76,0.74,0.86],stone:0x8a8498,flame:0x9a7aff,boss:'The Vanity'},
 14:{id:'storm',f5:true,title:'The Storm Spire',sub:'Keep moving. The sky is aiming',bg:0x05070c,fog:[0x101828,14,38],hemi:[0xa0b8e0,0x080a14,0.62],moon:[0xc8dcff,0.8],torch:0x8ab8ff,torchLight:0x9ac8ff,bossFill:0xbfe0ff,brick:0x5a6070,floor:[0.68,0.72,0.8],stone:0x6a7080,flame:0x6aa8ff,boss:'The Conductor'},
 15:{id:'throne',f5:true,title:'The Remnant Throne',sub:'Everything that fell down here ends up in one place',bg:0x0a0604,fog:[0x1e100a,15,42],hemi:[0xd8a070,0x140a06,0.62],moon:[0xffd0a0,0.62],torch:0xff9a40,torchLight:0xffa850,bossFill:0xffb060,brick:0x6a5848,floor:[0.82,0.7,0.58],stone:0x8a7460,flame:0xff7a2a,boss:'The Sovereign Remnant'}
};
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
let TX=null;
function textures(){ if(TX) return TX; TX={};
  // cracked mirror pane: silver disc with radial cracks + violet rim
  TX.crack=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(64,64,4,64,64,60); gr.addColorStop(0,'rgba(230,240,255,0.95)'); gr.addColorStop(1,'rgba(150,170,210,0.85)'); x.fillStyle=gr; x.beginPath(); x.arc(64,64,58,0,PI*2); x.fill(); x.strokeStyle='rgba(40,40,70,0.9)'; x.lineWidth=2; for(let i=0;i<11;i++){ const a=i/11*PI*2+(i%3)*0.2; x.beginPath(); x.moveTo(64,64); let px=64,py=64; for(let k=1;k<=4;k++){ px=64+Math.cos(a+(k%2?0.12:-0.1))*k*14; py=64+Math.sin(a+(k%2?0.12:-0.1))*k*14; x.lineTo(px,py); } x.stroke(); } for(let r=16;r<58;r+=14){ x.beginPath(); x.arc(64,64,r,0,PI*2); x.stroke(); } x.strokeStyle='rgba(180,138,255,0.95)'; x.lineWidth=4; x.beginPath(); x.arc(64,64,59,0,PI*2); x.stroke(); });
  // judgment sigil: gold ring glyph
  TX.sigil=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='rgba(255,180,90,0.95)'; x.lineWidth=4; x.beginPath(); x.arc(64,64,58,0,PI*2); x.stroke(); x.lineWidth=2; x.beginPath(); x.arc(64,64,44,0,PI*2); x.stroke(); for(let i=0;i<6;i++){ const a=i/6*PI*2; x.beginPath(); x.moveTo(64+Math.cos(a)*44,64+Math.sin(a)*44); x.lineTo(64+Math.cos(a+PI*2/3)*44,64+Math.sin(a+PI*2/3)*44); x.stroke(); } for(let i=0;i<12;i++){ const a=i/12*PI*2; x.fillStyle='rgba(255,200,120,0.95)'; x.fillRect(64+Math.cos(a)*51-3,64+Math.sin(a)*51-3,6,6); } x.beginPath(); x.arc(64,64,10,0,PI*2); x.fillStyle='rgba(255,140,60,0.9)'; x.fill(); });
  // storm rune (where strikes have scorched)
  TX.scorch=tex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(64,64,2,64,64,62); gr.addColorStop(0,'rgba(10,12,20,0.9)'); gr.addColorStop(0.6,'rgba(20,24,40,0.55)'); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(0,0,w,h); x.strokeStyle='rgba(150,200,255,0.8)'; x.lineWidth=2; for(let i=0;i<7;i++){ const a=i/7*PI*2; x.beginPath(); x.moveTo(64,64); x.lineTo(64+Math.cos(a)*30,64+Math.sin(a)*30); x.lineTo(64+Math.cos(a+0.3)*48,64+Math.sin(a+0.3)*48); x.stroke(); } });
  // fake reflection for the wall mirrors: dim silvered gallery seen "behind" the glass (mirrored frames, candle glints, a ghostly figure), bevel highlight and diagonal sheen
  TX.mirror=tex(128,256,(x,w,h)=>{ const gr=x.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#3a4058'); gr.addColorStop(0.55,'#20223a'); gr.addColorStop(1,'#141526'); x.fillStyle=gr; x.fillRect(0,0,w,h);
    x.fillStyle='rgba(120,110,160,0.35)'; for(const [fx,fw] of [[8,30],[90,30]]){ x.fillRect(fx,60,fw,70); x.strokeStyle='rgba(216,176,80,0.45)'; x.lineWidth=3; x.strokeRect(fx,60,fw,70); }
    x.fillStyle='rgba(30,28,50,0.9)'; x.fillRect(0,190,w,66); x.fillStyle='rgba(200,190,240,0.18)'; x.beginPath(); x.ellipse(64,150,16,20,0,0,Math.PI*2); x.fill(); x.fillRect(50,166,28,70);  // ghost of a figure
    for(const [cx,cy] of [[22,140],[106,140],[64,40]]){ const g2=x.createRadialGradient(cx,cy,0,cx,cy,12); g2.addColorStop(0,'rgba(220,200,255,0.9)'); g2.addColorStop(1,'rgba(180,140,255,0)'); x.fillStyle=g2; x.fillRect(cx-12,cy-12,24,24); }
    x.save(); x.globalCompositeOperation='lighter'; for(const [o,a2] of [[-40,0.22],[10,0.14],[40,0.1]]){ const sg=x.createLinearGradient(0,0,w,h); sg.addColorStop(0,'rgba(255,255,255,0)'); x.fillStyle='rgba(230,240,255,'+a2+')'; x.beginPath(); x.moveTo(o+20,0); x.lineTo(o+44,0); x.lineTo(o+44-90,h); x.lineTo(o+20-90,h); x.fill(); } x.restore();
    x.strokeStyle='rgba(235,240,255,0.7)'; x.lineWidth=4; x.strokeRect(2,2,w-4,h-4); });
  TX.mirror.wrapS=THREE.RepeatWrapping;
  return TX; }
const free=(L,x,z)=>L.grid[(z|0)*N+(x|0)]===1&&!nearPit(L,x,z);
const nearPit=(L,x,z)=>{ const P=L.pit; if(!P) return false; const i=x|0, j=z|0, m=2; return i>=P.x0-m&&i<P.x1+m&&j>=P.z0-m&&j<P.z1+m; };  /* keep a 2-cell ring around the stairwell clear of props */
export function decorate5(scene,L,W,TH,R,block){
  const T=textures(); W.traps=[]; const id=TH.id, G=L.grid, upd=W.updaters;
  const gold=M.std(0xd8b050,{metalness:0.85,roughness:0.3}), silver=M.std(0xcfe0f0,{metalness:1,roughness:0.06,emissive:0x2a3a5a,emissiveIntensity:0.35,flatShading:false}), velvet=M.std(0x6a1a30,{roughness:0.9}), dark=M.std(0x1a1620,{roughness:0.6}), stone=M.std(TH.stone,{map:TEX.stone});
  const iron=M.std(0x4a4e58,{metalness:0.8,roughness:0.35}), copper=M.std(0xc87a4a,{metalness:0.85,roughness:0.3}), arcM=M.glow(0xbfe0ff,2.6), violetM=M.glow(0xb48aff,2.4), emberM=M.glow(0xff8a3a,2.4), boneM=M.std(0xe0d6bc), banner=M.std(0x7a1a22,{side:THREE.DoubleSide,roughness:0.85});
  const mirrorM=new THREE.MeshStandardMaterial({map:T.mirror,emissiveMap:T.mirror,emissive:0xb0b8e0,emissiveIntensity:0.75,metalness:0.55,roughness:0.12}), giltM=new THREE.MeshStandardMaterial({color:0xd8b050,metalness:0.9,roughness:0.28,emissive:0x3a2a08,emissiveIntensity:0.4});
  if(id==='mirror') upd.push(t=>{ T.mirror.offset.x=Math.sin(t*0.25)*0.12; });  // shared texture: one sheen drift for every mirror (no extra draw calls)
  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start; const big=r.w>=9&&r.h>=9;
    if(id==='mirror'){
      // tall gilt-framed mirrors along the north wall
      for(let i=r.x+1;i<r.x+r.w-1;i+=3){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.12; M.add(scene,new THREE.PlaneGeometry(1.2,2.4),mirrorM,[x,1.6,z+0.05]).castShadow=false; M.add(scene,new THREE.BoxGeometry(1.5,0.16,0.14),giltM,[x,2.88,z]); M.add(scene,new THREE.BoxGeometry(1.5,0.16,0.14),giltM,[x,0.34,z]); M.add(scene,new THREE.BoxGeometry(0.16,2.7,0.14),giltM,[x-0.69,1.6,z]); M.add(scene,new THREE.BoxGeometry(0.16,2.7,0.14),giltM,[x+0.69,1.6,z]); M.add(scene,new THREE.TorusGeometry(0.22,0.05,6,16,PI),giltM,[x,2.96,z+0.02]); M.add(scene,new THREE.SphereGeometry(0.1,10,8),giltM,[x,3.2,z+0.02]); }
      // velvet rope posts + candelabra in big rooms
      if(big&&!isStart){ for(let k=0;k<3;k++){ const x=r.x+2+k*2.2, z=r.z+r.h-2; if(!free(L,x,z)) continue; M.add(scene,M.Cy(0.05,0.07,0.9,8),gold,[x,0.45,z]); M.add(scene,M.Sp(0.08,8,6),gold,[x,0.92,z]); if(k<2){ const rope=M.add(scene,new THREE.TorusGeometry(1.1,0.035,5,16,PI),velvet,[x+1.1,0.9,z],[PI,0,0]); rope.scale.set(1,0.25,1); rope.castShadow=false; } }
        const cx=r.x+r.w-2.5, cz=r.z+2.5; if(free(L,cx,cz)){ M.add(scene,M.Cy(0.06,0.18,1.6,10),gold,[cx,0.8,cz]); for(let q=0;q<5;q++){ const a=q/5*PI*2; const px=cx+Math.cos(a)*0.32, pz=cz+Math.sin(a)*0.32; M.add(scene,M.Cy(0.03,0.03,0.22,6),M.std(0xf0e8e0),[px,1.72,pz]); M.add(scene,M.Sp(0.05,8,6),violetM,[px,1.88,pz]).castShadow=false; } block(cx,cz); } }
      // TRAP: shatterglass panes -- cracked mirror on the floor; step close and it splinters (telegraph), then bursts into shards
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.9),new THREE.MeshBasicMaterial({map:T.crack,transparent:true,depthWrite:false,color:new THREE.Color(1,1,1.1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        const sh=new THREE.Group(); for(let q=0;q<7;q++){ const a=q/7*PI*2; const c=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.7,3),silver); c.position.set(Math.cos(a)*0.55,0.3,Math.sin(a)*0.55); c.rotation.set(-Math.sin(a)*0.5,0,Math.cos(a)*0.5); sh.add(c); } sh.position.set(x,-0.9,z); sh.userData.noMerge=true; scene.add(sh);
        W.traps.push({kind:'shatter',x,z,r:1.1,m,sh,t:-1,cd:0}); }
    }
    if(id==='storm'){
      // broken stained-glass windows on the north wall (cold glow panels)
      for(let i=r.x+2;i<r.x+r.w-2;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.12; M.add(scene,M.B(1.1,2.0,0.05),M.glow(i%2?0x6a8ad8:0x8a6ad8,1.1),[x,2.0,z]); M.add(scene,M.B(0.1,2.2,0.1),iron,[x,2.0,z+0.02]); M.add(scene,M.B(1.2,0.1,0.1),iron,[x,2.0,z+0.02]); M.add(scene,M.B(1.3,0.14,0.14),stone,[x,3.05,z]); }
      // rain puddles + scorch marks
      for(let k=0;k<Math.max(2,(r.w*r.h/30)|0);k++){ const x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); if(!free(L,x,z)) continue; const p=new THREE.Mesh(new THREE.CircleGeometry(0.4+R()*0.4,18),new THREE.MeshStandardMaterial({color:0x101828,metalness:0.9,roughness:0.05})); p.rotation.x=-PI/2; p.position.set(x,0.03,z); p.scale.set(1,0.7,1); scene.add(p); if(R()<0.4){ const s=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.4),new THREE.MeshBasicMaterial({map:T.scorch,transparent:true,depthWrite:false})); s.rotation.x=-PI/2; s.position.set(x+0.8,0.035,z); scene.add(s); } }
      // TRAP: lightning rods -- copper-banded iron masts; the tip glows, then the rod discharges a ring of lightning
      if(!isStart&&!isStair&&R()<0.8){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(free(L,x,z)){ const rod=new THREE.Group(); rod.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.12,3.4,8),iron)); rod.children[0].position.y=1.7; for(let q=0;q<5;q++){ const c=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.04,5,14),copper); c.rotation.x=PI/2; c.position.y=1.2+q*0.35; rod.add(c); } const tip=new THREE.Mesh(new THREE.SphereGeometry(0.18,12,9),arcM); tip.position.y=3.5; rod.add(tip); rod.position.set(x,0,z); scene.add(rod); block(x,z);
          const ring=new THREE.Mesh(new THREE.RingGeometry(1.5,1.75,40),new THREE.MeshBasicMaterial({color:new THREE.Color(0x9ac8ff).multiplyScalar(1.8),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); ring.rotation.x=-PI/2; ring.position.set(x,0.06,z); scene.add(ring);
          W.traps.push({kind:'rod',x,z,r:1.75,tip,ring,off:R()*5}); } }
    }
    if(id==='throne'){
      // tall red banners with gold trim on the north wall; broken pillars; crown-and-helm piles; braziers
      for(let i=r.x+2;i<r.x+r.w-2;i+=4){ if(G[(r.z-1)*N+i]!==0) continue; const x=i+0.5, z=r.z+0.16; M.add(scene,M.B(0.9,2.4,0.03),banner,[x,1.9,z]); M.add(scene,M.B(1.0,0.08,0.08),gold,[x,3.12,z]); M.add(scene,M.B(0.9,0.06,0.05),gold,[x,0.72,z+0.01]); M.add(scene,new THREE.ConeGeometry(0.45,0.5,3),banner,[x,0.48,z],[PI,0,0]).castShadow=false; M.add(scene,M.Sp(0.12,8,6),gold,[x,1.9,z+0.03]); }
      for(let k=0;k<(big?2:1);k++){ const x=r.x+1.5+R()*(r.w-3), z=r.z+1.5+R()*(r.h-3); if(!free(L,x,z)||isStart||isStair) continue; const h=0.8+R()*1.4; M.add(scene,M.Cy(0.34,0.38,h,12),stone,[x,h/2,z]); M.add(scene,M.B(0.9,0.2,0.9),stone,[x,0.1,z]); M.add(scene,M.Cy(0.3,0.34,0.5,12),stone,[x+0.6,0.2,z+0.3],[PI/2,0.6,0]); block(x,z); }
      for(let k=0;k<(big?2:1);k++){ const x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); if(!free(L,x,z)||isStart) continue; for(let q=0;q<5;q++) M.add(scene,M.Sp(0.12,8,6),q%2?boneM:gold,[x+(R()-0.5)*0.6,0.08,z+(R()-0.5)*0.6]); const cr=M.add(scene,new THREE.CylinderGeometry(0.16,0.14,0.1,12,1,true),gold,[x,0.12,z],[0.4,0,0.2]); cr.castShadow=false; }
      if(big&&!isStart){ const x=r.cx+0.5, z=r.z+1.5; if(free(L,x,z)){ M.add(scene,M.Cy(0.3,0.2,0.9,10),iron,[x,0.45,z]); M.add(scene,M.Cy(0.45,0.3,0.25,12),iron,[x,1.0,z]); const fl=M.add(scene,new THREE.ConeGeometry(0.3,0.7,8),emberM,[x,1.4,z]); fl.castShadow=false; upd.push(t=>{ fl.scale.set(1,0.85+0.25*Math.sin(t*9+x),1); }); block(x,z); } }
      // TRAP: judgment sigils -- gold glyphs on the floor; they kindle (telegraph) and erupt in a pillar of fire on a cycle
      if(!isStart&&!isStair&&R()<0.85) for(let k=0;k<2;k++){ const x=(r.x+2+R()*(r.w-4)|0)+0.5, z=(r.z+2+R()*(r.h-4)|0)+0.5; if(!free(L,x,z)) continue; const m=new THREE.Mesh(new THREE.PlaneGeometry(2.0,2.0),new THREE.MeshBasicMaterial({map:T.sigil,transparent:true,depthWrite:false,color:new THREE.Color(1,1,1)})); m.rotation.x=-PI/2; m.position.set(x,0.045,z); scene.add(m);
        const pil=new THREE.Mesh(new THREE.CylinderGeometry(0.85,0.95,4,18,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xff8a3a).multiplyScalar(1.8),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); pil.position.set(x,2,z); pil.visible=false; scene.add(pil);
        W.traps.push({kind:'sigil',x,z,r:0.95,m,pil,off:k*2.5+R()*2}); }
    }
  }
  W.themeId=id;
}
