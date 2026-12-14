// Safe house: a hand-built room between floors (hearth, merchant stall, workbench, stash, bed, kennel, descend stairwell).
import * as THREE from 'three';
import { TEX, rng } from '../lib/textures.js?v=20261213l';
import * as M from '../lib/models.js?v=20261213l';
import { cmat, E, T, Te, Cn, Tor, RB, limb } from '../lib/chars.js?v=20261213l';
import { N, CUT } from './dungeon.js?v=20261213l';
const PI=Math.PI;
const RX=30, RZ=34, RW=18, RH=12; // room rect on the shared dungeon grid
export function safeLayout(){ const grid=new Uint8Array(N*N); for(let i=RX;i<RX+RW;i++) for(let j=RZ;j<RZ+RH;j++) grid[j*N+i]=1;
  const room={x:RX,z:RZ,w:RW,h:RH,cx:RX+RW/2,cz:RZ+RH/2,id:0};
  const pit={x0:RX+RW-4,z0:RZ+6,x1:RX+RW-1,z1:RZ+10}; for(let i=pit.x0;i<pit.x1;i++) for(let j=pit.z0;j<pit.z1;j++) grid[j*N+i]=2; pit.cx=(pit.x0+pit.x1)/2; pit.cz=(pit.z0+pit.z1)/2; pit.dir=1;
  return {grid,rooms:[room],start:{...room,cx:RX+8.5,cz:RZ+7.5},stairs:room,pit,seed:777,floor:0,safe:true}; }
function cutaway(m){ m.onBeforeCompile=sh=>{ sh.uniforms.uHero=CUT.uHero;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCutW;').replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 cw=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncw=instanceMatrix*cw;\n#endif\nvCutW=(modelMatrix*cw).xyz; }');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCutW; uniform vec3 uHero;').replace('void main() {','void main() {\n{ vec3 th=uHero-cameraPosition; float L=length(th); vec3 dr=th/L; vec3 rl=vCutW-cameraPosition; float t=dot(rl,dr); float d=length(rl-dr*t); float f=(1.0-smoothstep(1.3,2.4,d))*step(t,L-0.7)*smoothstep(0.5,1.1,vCutW.y); if(f>0.0){ float n=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453); if(n<f*0.88) discard; } }'); };
  m.customProgramCacheKey=()=>'cutaway'; return m; }
const nos=m=>{ m.castShadow=false; return m; };
// ---- the merchant: Ossian Fell, a gaunt undertaker-shopkeeper with a candle on his hat ----
export function makeMerchant(){ const g=new THREE.Group();
  const coat=cmat(0x2a2230,{rim:0x9a7cff,rimK:0.7}), coatD=cmat(0x17121c,{rim:0x6a5aa0}), skin=cmat(0xd8d0bc,{rim:0xffe2b0,rimK:0.6,roughness:0.6}), hat=cmat(0x1a1416,{rim:0xa08070}), band=cmat(0x7a1820,{rim:0xff6050}), brass=cmat(0xc89a40,{metalness:0.7,roughness:0.35,rim:0xffd080}), dark=M.std(0x0a0708), wax=cmat(0xf0e6c8,{roughness:0.5});
  const body=new THREE.Group(); g.add(body);
  M.add(body,Te(0.30,0.42,1.25,1,0.8),coat,[0,0.62,0]); M.add(body,Te(0.33,0.30,0.35,1.15,0.85),coat,[0,1.38,0.02]);
  M.add(body,Tor(0.2,0.05,6,14),coatD,[0,1.5,0.02],[PI/2,0,0],[1.1,0.9,1]); // collar
  for(let i=0;i<4;i++) M.add(body,new THREE.SphereGeometry(0.022,6,4),brass,[0,1.42-i*0.16,0.27]);
  // measuring tape draped round the neck (a shopkeeper and an undertaker)
  M.add(body,Tor(0.17,0.012,3,14,PI*1.2),cmat(0xe8d070),[0.0,1.42,0.12],[0.9,0,PI*0.9]);
  const head=new THREE.Group(); head.position.set(0,1.72,0.04); body.add(head);
  M.add(head,E(0.13,0.16,0.14),skin,[0,0,0]); M.add(head,E(0.08,0.06,0.07),skin,[0,-0.1,0.04]); // gaunt chin
  for(const s of[-1,1]){ M.add(head,E(0.035,0.03,0.02),dark,[0.05*s,0.02,0.12]); const lens=nos(M.add(head,Tor(0.038,0.008,4,12),brass,[0.05*s,0.02,0.135])); nos(M.add(head,new THREE.CircleGeometry(0.032,12),M.glow(0x8affc8,1.6,{transparent:true,opacity:0.55}),[0.05*s,0.02,0.137])); }
  nos(M.add(head,new THREE.BoxGeometry(0.05,0.006,0.01),brass,[0,0.02,0.14]));
  // stitched grin
  M.add(head,new THREE.BoxGeometry(0.12,0.008,0.01),dark,[0,-0.06,0.125]); for(let i=0;i<5;i++) M.add(head,new THREE.BoxGeometry(0.006,0.03,0.01),dark,[-0.05+i*0.025,-0.06,0.128]);
  // tall battered top hat with a little candle stuck on the brim
  M.add(head,T(0.2,0.2,0.02,16),hat,[0,0.12,0]); const crown=M.add(head,T(0.12,0.13,0.3,14),hat,[0.01,0.28,-0.01],[0.08,0,0.06]); M.add(head,T(0.132,0.132,0.05,14),band,[0.005,0.17,-0.005],[0.08,0,0.06]);
  M.add(head,T(0.018,0.018,0.07,6),wax,[0.14,0.165,0.04]); const flame=nos(M.add(head,Cn(0.014,0.05,6),M.glow(0xffd890,4),[0.14,0.225,0.04]));
  // long thin arms resting on the counter, hands rubbing
  const arms=[]; for(const s of[-1,1]){ const A=limb(body,[0.3*s,1.42,0.05],0.38,0.05,0.04,coat,true,[-0.9,0,0.12*s]); const El=limb(A,[0,-0.38,0],0.34,0.04,0.035,coat,true,[-0.9,0,0]); M.add(El,E(0.045,0.06,0.03),skin,[0,-0.37,0]); for(let f=0;f<3;f++) M.add(El,T(0.009,0.007,0.09,5),skin,[-0.02+f*0.02,-0.44,0.01]); arms.push({A,El,s}); }
  let t0=Math.random()*9; function update(t){ t+=t0; body.position.y=Math.sin(t*1.3)*0.012; body.rotation.x=0.18+Math.sin(t*0.6)*0.03; head.rotation.z=Math.sin(t*0.5)*0.12; head.rotation.y=Math.sin(t*0.37)*0.3; const rub=Math.sin(t*6)*0.12*(Math.sin(t*0.7)>0.3?1:0);
    for(const a of arms){ a.A.rotation.z=0.12*a.s+rub*a.s; a.El.rotation.x=-0.9+Math.sin(t*1.1+a.s)*0.05; } flame.scale.set(1,1+Math.sin(t*17)*0.25,1); }
  return {group:g,update}; }
export function buildSafehouse(scene,L){ const R=rng(4242); const {grid}=L; const W={updaters:[],torches:[],labels:[],crates:[],spawns:[],stations:[],upg:{}};
  const isF=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&grid[j*N+i]!==0;
  const brick=cutaway(M.std(0xd8ccc0,{map:TEX.brick})), brickDark=cutaway(M.std(0x6a6260,{map:TEX.brick})), stone=cutaway(M.std(0xcfc8c0,{map:TEX.stone})), stoneDark=M.std(0x55504c,{map:TEX.stone});
  const wood=M.std(0xc8a080,{map:TEX.wood}), woodD=M.std(0x7a5a40,{map:TEX.wood}), iron=M.std(0x34302e,{metalness:0.6,roughness:0.5}), brass=M.std(0xc89a40,{metalness:0.7,roughness:0.35}), cloth=M.std(0x6a1c1c), clothB=M.std(0xd8ccae), bone=M.std(0xd8ccae);
  const dm=new THREE.Object3D(), col=new THREE.Color();
  // floor: warm planks over stone
  const cells=[]; for(let j=0;j<N;j++)for(let i=0;i<N;i++) if(grid[j*N+i]===1||grid[j*N+i]===3) cells.push([i+0.5,j+0.5]);
  const fl=new THREE.InstancedMesh(new THREE.BoxGeometry(0.98,0.3,0.98),M.std(0xffffff,{map:TEX.floor}),cells.length); fl.receiveShadow=true;
  cells.forEach(([x,z],k)=>{ dm.position.set(x,-0.15+(R()-0.5)*0.02,z); dm.rotation.set(0,R()<0.5?0:PI/2,0); dm.updateMatrix(); fl.setMatrixAt(k,dm.matrix); const v=0.62+R()*0.25; col.setRGB(v*1.05,v*0.9,v*0.74); fl.setColorAt(k,col); }); scene.add(fl);
  M.add(scene,M.B(N,0.2,N),M.std(0x050506),[N/2,-0.45,N/2]).receiveShadow=false;
  const tall=[],low=[]; for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){ if(grid[j*N+i]!==0) continue; let any=false; for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++) if(isF(i+a,j+b)) any=true; if(!any) continue; const front=isF(i,j-1)||isF(i-1,j)||(!isF(i,j+1)&&!isF(i+1,j)&&isF(i-1,j-1)); (front?low:tall).push([i+0.5,j+0.5]); }
  const tallH=4.2; const tg=M.uvBox(M.B(1,tallH,1),1,tallH,1); tg.translate(0,tallH/2,0); const tm=new THREE.InstancedMesh(tg,brick,tall.length); tm.castShadow=tm.receiveShadow=true;
  tall.forEach(([x,z],k)=>{ dm.position.set(x,0,z); dm.rotation.set(0,0,0); dm.scale.set(1,1,1); dm.updateMatrix(); tm.setMatrixAt(k,dm.matrix); const v=0.8+R()*0.2; col.setRGB(v,v*0.96,v*0.92); tm.setColorAt(k,col); }); scene.add(tm);
  const lg=M.uvBox(M.B(1,1,1),1,1,1); lg.translate(0,0.5,0); const lm=new THREE.InstancedMesh(lg,brick,low.length); lm.receiveShadow=true;
  low.forEach(([x,z],k)=>{ dm.position.set(x,0,z); dm.scale.set(1,0.55+R()*0.25,1); dm.updateMatrix(); lm.setMatrixAt(k,dm.matrix); }); scene.add(lm); dm.scale.set(1,1,1);
  const cm=new THREE.InstancedMesh(M.B(1.06,0.3,1.06),brickDark,tall.length); tall.forEach(([x,z],k)=>{ dm.position.set(x,tallH+0.15,z); dm.updateMatrix(); cm.setMatrixAt(k,dm.matrix); }); scene.add(cm);
  // wooden beams across the back wall
  for(let i=RX+2;i<RX+RW;i+=4) M.add(scene,M.B(0.3,4.2,0.3),woodD,[i,2.1,RZ+0.1]);
  M.add(scene,M.B(RW,0.3,0.35),woodD,[RX+RW/2,3.6,RZ+0.12]);
  const block=(x,z)=>{ grid[(z|0)*N+(x|0)]=3; };
  const fire=(obj,x,y,z,ry)=>{ obj.group.position.set(x,y,z); obj.group.rotation.y=ry; scene.add(obj.group); obj.group.updateMatrixWorld(true); const fp=obj.firePos.clone().applyMatrix4(obj.group.matrixWorld); obj.flame.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color){ const h=o.material.color.getHex(); o.material=o.material.clone(); o.material.color.set(h>0x200000&&((h>>16)&255)>((h>>8)&255)*1.6?0xffd08a:0xfff4e0).multiplyScalar(h>0x200000&&((h>>16)&255)>((h>>8)&255)*1.6?2.2:3.2); } }); W.torches.push({pos:fp,flame:obj.flame,seed:R()*100}); };
  const station=(id,name,x,z,r=1.9)=>{ W.stations.push({id,name,x,z,r}); };
  // ---- hearth (north wall, centre) ----
  { const hx=RX+9, hz=RZ+0.6; const g=new THREE.Group(); g.position.set(hx,0,hz); scene.add(g);
    M.add(g,M.B(3.2,0.35,1.2),stone,[0,0.17,0.15]); for(const s of[-1,1]) M.add(g,M.B(0.7,2.2,1.0),stone,[1.25*s,1.1,0.05]); M.add(g,M.B(3.4,0.35,1.25),stoneDark,[0,2.35,0.1]); M.add(g,M.B(2.2,1.9,0.5),stone,[0,3.4,-0.1]);
    M.add(g,M.B(1.8,1.6,0.3),M.std(0x120c0a),[0,1.0,-0.3]); for(let i=0;i<3;i++) M.add(g,T(0.08,0.09,1.1,7),woodD,[0,0.45+i*0.04,0.1-i*0.12],[0,0,PI/2+((i%2)-0.5)*0.3]);
    const flame=M.piv(g,[0,0.55,0.05]); for(let i=0;i<6;i++){ const a=i/6*PI*2; nos(M.add(flame,Cn(0.16,0.75,6),M.glow(0xffdca0,2.0),[Math.sin(a)*0.35,0.32,Math.cos(a)*0.12])); } nos(M.add(flame,Cn(0.26,1.0,6),M.glow(0xfff3dc,3.2),[0,0.42,0]));
    nos(M.add(g,M.B(1.6,0.06,0.6),M.glow(0xffc878,1.8),[0,0.37,0.05]));
    // mantel clutter: candles, a skull, a framed "EMPLOYEE OF THE MONTH" portrait (blank)
    for(const x of[-1.3,-1.0,1.1]){ M.add(g,T(0.04,0.04,0.18,6),M.std(0xf0e6c8),[x,2.62,0.25]); nos(M.add(g,Cn(0.025,0.07,5),M.glow(0xffd890,4),[x,2.75,0.25])); }
    const sk=M.skull(bone,M.std(0x1c1512)); sk.position.set(0.5,2.53,0.3); sk.rotation.y=-0.3; g.add(sk); M.add(g,M.B(0.6,0.75,0.05),brass,[0,3.1,0.18]); M.add(g,M.B(0.5,0.65,0.06),M.std(0x2a2026),[0,3.1,0.19]);
    fire({group:new THREE.Group(),flame,firePos:new THREE.Vector3(hx,1.1,hz+0.6)},0,0,0,0); W.torches[W.torches.length-1].pos.set(hx,1.2,hz+0.9);
    for(let i=hx-2;i<=hx+2;i++) block(i,RZ); for(let i=hx-1;i<=hx+1;i++) block(i,RZ+1); station('hearth','HEARTH',hx,RZ+2.1,1.6); }
  // wall sconces
  fire(M.makeTorch(),RX+3.5,2.6,RZ+0.4,0); fire(M.makeTorch(),RX+14.5,2.6,RZ+0.4,0); fire(M.makeTorch(),RX+0.4,2.6,RZ+8.5,PI/2);
  // ---- merchant stall (north-west) ----
  { const sx=RX+3.5, sz=RZ+2.2; const g=new THREE.Group(); g.position.set(sx,0,sz); scene.add(g);
    M.add(g,M.B(3.0,1.0,0.8),wood,[0,0.5,0.4]); M.add(g,M.B(3.15,0.08,0.95),woodD,[0,1.04,0.4]); for(const s of[-1,1]) M.add(g,M.B(0.12,2.8,0.12),woodD,[1.45*s,1.4,0.85]);
    // striped awning
    for(let i=0;i<6;i++){ const m=M.add(g,M.B(0.52,0.04,1.3),i%2?clothB:cloth,[-1.3+i*0.52,2.75,0.55],[0.35,0,0]); m.castShadow=true; } for(let i=0;i<6;i++) M.add(g,Cn(0.26,0.22,3),i%2?clothB:cloth,[-1.3+i*0.52,2.42,1.15],[PI,PI/6,0]);
    // shelves of wares behind
    M.add(g,M.B(3.0,2.4,0.3),woodD,[0,1.2,-1.1]); for(const y of[0.8,1.5,2.2]) M.add(g,M.B(3.0,0.06,0.45),wood,[0,y,-0.9]);
    const pc=[0xff3a3a,0x3a9aff,0x6ff5e4,0xffc04a,0xb070ff]; for(let i=0;i<14;i++){ const y=[0.8,1.5,2.2][i%3]; const x=-1.3+(i*0.37)%2.6; nos(M.add(g,new THREE.SphereGeometry(0.08,8,6),M.glow(pc[i%5],1.1),[x,y+0.1,-0.85])); M.add(g,T(0.025,0.03,0.08,6),M.std(0x99aabb),[x,y+0.21,-0.85]); }
    // wares on the counter: a bomb, a potion, a skull with a price tag
    const bm=M.add(g,new THREE.SphereGeometry(0.14,10,8),M.std(0x2a2a2a,{metalness:0.5,roughness:0.4}),[-0.9,1.22,0.35]); nos(M.add(g,new THREE.SphereGeometry(0.03,6,4),M.glow(0xffb030,4),[-0.82,1.38,0.35]));
    nos(M.add(g,new THREE.SphereGeometry(0.11,8,6),M.glow(0xff2a2a,1.3),[-0.4,1.2,0.4])); const sk=M.skull(bone,M.std(0x1c1512)); sk.position.set(0.9,1.08,0.4); sk.rotation.y=0.4; g.add(sk); M.add(g,M.B(0.12,0.08,0.01),M.std(0xe8dcc0),[1.05,1.12,0.55],[0,0.4,0.2]);
    // hanging sign
    M.add(g,M.B(1.3,0.42,0.06),woodD,[0,3.25,1.2]); nos(M.add(g,M.B(1.1,0.07,0.07),M.glow(0xffd080,1.6),[0,3.25,1.24]));
    const mer=makeMerchant(); mer.group.position.set(0,0,-0.3); g.add(mer.group); W.updaters.push(t=>mer.update(t));
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) block(sx-1.5+i+0.5,RZ+j); station('shop','MERCHANT',sx,sz+1.7,1.9); W.merchant=mer; }
  // ---- workbench (north-east) ----
  { const bx=RX+14, bz=RZ+1.6; const g=new THREE.Group(); g.position.set(bx,0,bz); scene.add(g);
    M.add(g,M.B(2.6,0.12,1.0),wood,[0,0.95,0]); for(const a of[-1,1]) for(const b of[-1,1]) M.add(g,M.B(0.12,0.95,0.12),woodD,[1.15*a,0.47,0.4*b]); M.add(g,M.B(2.4,0.08,0.8),woodD,[0,0.3,0]);
    M.add(g,M.B(2.6,1.6,0.1),woodD,[0,1.8,-0.5]); // pegboard
    // vise, hammer, saw, gears
    M.add(g,M.B(0.25,0.18,0.25),iron,[-0.95,1.1,0.25]); M.add(g,M.B(0.06,0.06,0.4),iron,[-0.95,1.12,0.5]); M.add(g,T(0.025,0.025,0.4,6),woodD,[0.2,1.03,0.25],[0,0,PI/2]); M.add(g,M.B(0.14,0.08,0.06),iron,[0.4,1.04,0.25]);
    for(let i=0;i<4;i++){ const gr=M.add(g,T(0.07+i*0.02,0.07+i*0.02,0.03,10),brass,[-0.4+i*0.28,1.85+(i%2)*0.3,-0.42],[PI/2,0,0]); }
    for(let i=0;i<4;i++) M.add(g,M.B(0.04,0.4,0.03),iron,[0.4+i*0.2,1.9,-0.43],[0,0,(i-1.5)*0.15]);
    // anvil beside the bench
    const an=new THREE.Group(); an.position.set(-1.9,0,0.4); g.add(an); M.add(an,M.B(0.4,0.5,0.35),iron,[0,0.25,0]); M.add(an,M.B(0.75,0.18,0.3),iron,[0,0.58,0]); M.add(an,Cn(0.12,0.3,4),iron,[0.5,0.58,0],[0,0,-PI/2]);
    // upgrade showpieces (shown once built)
    const tur=new THREE.Group(); tur.position.set(0.85,1.01,0.1); g.add(tur); M.add(tur,T(0.12,0.16,0.18,8),iron,[0,0.09,0]); M.add(tur,new THREE.SphereGeometry(0.11,10,8),brass,[0,0.25,0]); M.add(tur,T(0.03,0.03,0.3,6),iron,[0,0.27,0.16],[PI/2,0,0]); nos(M.add(tur,new THREE.SphereGeometry(0.03,6,4),M.glow(0x6ff5e4,3),[0,0.3,0.07])); W.upg.turret=tur;
    const rack=new THREE.Group(); rack.position.set(1.0,1.55,-0.38); g.add(rack); M.add(rack,M.B(0.9,0.05,0.18),woodD,[0,0,0]); for(let i=0;i<5;i++){ M.add(rack,new THREE.SphereGeometry(0.075,8,6),M.std(0x2a2a2a,{metalness:0.5,roughness:0.4}),[-0.36+i*0.18,0.08,0]); } W.upg.bombs=rack;
    // armor stand with plating
    const st=new THREE.Group(); st.position.set(1.95,0,0.3); g.add(st); M.add(st,T(0.03,0.04,1.4,6),woodD,[0,0.7,0]); M.add(st,M.B(0.5,0.05,0.05),woodD,[0,1.35,0]); const pl=new THREE.Group(); st.add(pl); M.add(pl,M.B(0.46,0.55,0.22),M.std(0x8a8f95,{metalness:0.7,roughness:0.35}),[0,1.1,0]); for(const s of[-1,1]) M.add(pl,E(0.12,0.08,0.12),M.std(0x8a8f95,{metalness:0.7,roughness:0.35}),[0.28*s,1.35,0]); W.upg.plating=pl;
    // hanging lantern above the bench (grows brighter with upgrades)
    const ln=new THREE.Group(); ln.position.set(0,2.9,0.2); g.add(ln); M.add(ln,T(0.01,0.01,0.4,4),iron,[0,0.2,0]); M.add(ln,T(0.14,0.18,0.3,6,true),iron,[0,-0.1,0]); const lglow=nos(M.add(ln,new THREE.SphereGeometry(0.1,8,6),M.glow(0xffe0a0,2),[0,-0.12,0])); W.upg.lantern=lglow;
    for(let i=0;i<4;i++) for(let j=0;j<2;j++) block(bx-2+i+0.5,RZ+j); block(bx-2,RZ+2); station('bench','WORKBENCH',bx,bz+1.5,1.9); }
  // ---- stash (west wall) ----
  { const ch=M.makeChest(); ch.scale.setScalar(1.25); ch.position.set(RX+1,0,RZ+6.5); ch.rotation.y=PI/2; scene.add(ch); nos(M.add(scene,new THREE.SphereGeometry(0.05,6,4),M.glow(0xffd070,3),[RX+1.45,0.68,RZ+6.5]));
    block(RX+1,RZ+6); block(RX+1,RZ+7); station('stash','STASH',RX+2.3,RZ+6.5,1.7); }
  // ---- bed (south-west corner) ----
  { const g=new THREE.Group(); g.position.set(RX+1.6,0,RZ+10.4); scene.add(g); M.add(g,M.B(2.4,0.4,1.2),woodD,[0,0.2,0]); M.add(g,M.B(2.3,0.18,1.1),M.std(0xb8a888),[0,0.48,0]); M.add(g,M.B(1.5,0.12,1.14),cloth,[0.35,0.6,0]); M.add(g,M.B(0.45,0.15,0.75),clothB,[-0.85,0.63,0]); M.add(g,M.B(0.12,0.9,1.2),woodD,[-1.2,0.45,0]);
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) block(RX+0.5+i,RZ+9.5+j); station('bed','BED',RX+2.2,RZ+8.7,1.6); }
  // ---- Wick's corner: a rug now, a kennel once built ----
  { const kx=RX+6.2, kz=RZ+3.6; const rug=M.add(scene,new THREE.CircleGeometry(0.75,16),M.std(0x5a3a6a),[kx,0.02,kz],[-PI/2,0,0]); rug.castShadow=false;
    const ken=new THREE.Group(); ken.position.set(kx,0,kz-0.2); scene.add(ken); M.add(ken,M.B(1.1,0.8,1.0),wood,[0,0.4,0]); for(const s of[-1,1]) M.add(ken,M.B(0.75,0.06,1.12),woodD,[0.3*s,0.98,0],[0,0,-0.7*s]); M.add(ken,M.B(0.5,0.55,0.05),M.std(0x0a0708),[0,0.3,0.51]); nos(M.add(ken,M.B(0.4,0.1,0.02),M.glow(0x6ff0ff,1.8),[0,0.82,0.52]));
    const ken2=new THREE.Group(); ken.add(ken2); const fm=M.femur(bone); fm.position.set(0.5,0,0.7); fm.rotation.y=0.6; ken2.add(fm); M.add(ken2,new THREE.CylinderGeometry(0.35,0.4,0.12,12),M.std(0x6a2a7a),[-0.7,0.06,0.6]);
    W.upg.kennel=ken; W.upg.kennel2=ken2; W.petSpot={x:kx,z:kz+0.6}; }
  // rug, barrels, candles for warmth
  { const rg=M.add(scene,new THREE.PlaneGeometry(4.5,3),M.std(0x5a1a1a),[RX+9,0.02,RZ+6.8],[-PI/2,0,0]); rg.castShadow=false; const rb=M.add(scene,new THREE.PlaneGeometry(4.1,2.6),M.std(0x9a7a3a),[RX+9,0.025,RZ+6.8],[-PI/2,0,0]); rb.castShadow=false; const ri=M.add(scene,new THREE.PlaneGeometry(3.8,2.3),M.std(0x4a1414),[RX+9,0.03,RZ+6.8],[-PI/2,0,0]); ri.castShadow=false;
    for(const [x,z] of [[RX+17.4,RZ+0.6],[RX+16.6,RZ+0.6],[RX+0.6,RZ+3.4]]){ M.add(scene,T(0.32,0.32,0.9,10),woodD,[x,0.45,z]); M.add(scene,T(0.34,0.34,0.05,10),iron,[x,0.25,z]); M.add(scene,T(0.34,0.34,0.05,10),iron,[x,0.7,z]); block(x,z); } }
  // ---- descend stairwell (east) ----
  { const P=L.pit, sw=P.x1-P.x0, sd=P.z1-P.z0;
    for(let k=0;k<8;k++){ const top=-0.3*(k+1); M.add(scene,M.uvBox(M.B(sw,4,0.5),sw,4,0.5),stone,[P.cx,top-2,P.z1-0.25-0.5*k]); }
    M.add(scene,M.B(0.3,4,sd),brickDark,[P.x0+0.15,-2,P.cz]); M.add(scene,M.B(0.3,4,sd),brickDark,[P.x1-0.15,-2,P.cz]); M.add(scene,M.B(sw,4,0.3),brickDark,[P.cx,-2,P.z0+0.15]);
    const rune=M.glow(0x6ff5dc,1.0); for(const x of [P.x0-0.25,P.x1+0.25]){ M.add(scene,M.B(0.5,2.2,0.5),stoneDark,[x,1.1,P.z1]); M.add(scene,M.Co(0.35,0.6,4),stoneDark,[x,2.5,P.z1],[0,PI/4,0]); nos(M.add(scene,M.B(0.1,1.2,0.52),rune,[x,1.2,P.z1])); }
    for(let k=0;k<4;k++) for(const x of [P.x0-0.15]) M.add(scene,M.B(0.2,0.7,0.2),stone,[x,0.35,P.z0+0.5+k*1.0]);
    const beamMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0x4fe0c8).multiplyScalar(0.06),map:TEX.beam,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    for(const ry of [0,PI/2]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(1.4,2.0),beamMat); m.position.set(P.cx,0.9,P.cz); m.rotation.y=ry; scene.add(m); }
    const sig=new THREE.Group(); sig.position.set(P.cx,1.3,P.cz); scene.add(sig); const ring=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.035,3,20),rune); ring.rotation.x=PI/2; sig.add(ring); const arrow=new THREE.Mesh(M.Co(0.3,0.5,4),rune); arrow.rotation.x=PI; sig.add(arrow);
    W.stairFx={beamMat,sig,rune}; W.updaters.push(t=>{ sig.rotation.y=t*0.5; arrow.position.y=Math.sin(t*2.5)*0.15; }); W.stairLabel={pos:new THREE.Vector3(P.cx,3.0,P.cz)}; }
  W.updaters.push(t=>{ for(const f of W.torches){ const n=Math.sin(t*13+f.seed)*0.5+Math.sin(t*7.3+f.seed*2)*0.3; f.flame.scale.set(1+n*0.08,1+n*0.2,1+n*0.08); } });
  // dust motes drifting in the hearth light
  const NP=90, pos=new Float32Array(NP*3), PT=[]; const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:2,sizeAttenuation:false,color:new THREE.Color(0xffe0b0).multiplyScalar(0.9),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0.6})); pts.frustumCulled=false; scene.add(pts);
  for(let i=0;i<NP;i++) PT.push({x:RX+1+R()*(RW-2),y:R()*3,z:RZ+1+R()*(RH-2),s:R()*6});
  W.updaters.push((t,dt)=>{ for(let i=0;i<NP;i++){ const p=PT[i]; p.y+=dt*0.12; if(p.y>3.2) p.y=0.1; pos[i*3]=p.x+Math.sin(t*0.4+p.s)*0.3; pos[i*3+1]=p.y; pos[i*3+2]=p.z+Math.cos(t*0.3+p.s)*0.3; } geo.attributes.position.needsUpdate=true; });
  return W; }
// show built upgrades in the room
export function applySafeUpgrades(W,U,turrets){ if(!W||!W.upg) return; const u=W.upg; u.kennel.visible=(U.kennel||0)>=1; u.kennel2.visible=(U.kennel||0)>=2; u.plating.visible=(U.plating||0)>=1; u.bombs.visible=(U.bombs||0)>=1; u.turret.visible=(turrets||0)>0||(U.turretBuilt||0)>0;
  u.lantern.material.color.set(0xffe0a0).multiplyScalar(1.5+(U.lantern||0)*1.2); u.lantern.scale.setScalar(1+(U.lantern||0)*0.25); }
