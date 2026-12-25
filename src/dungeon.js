// Procedural floor: rooms + 3-wide corridors on a 1-unit grid, built with the lookdev room kit.
import * as THREE from 'three';
import { TEX, rng } from '../lib/textures.js?v=20261224c';
import * as M from '../lib/models.js?v=20261224c';
import { decorate, mergeStatics } from './themes.js?v=20261224c';
import { decorate2 } from './themes2.js?v=20261224c';
import { decorate4 } from './themes4.js?v=20261224c';
import { decorate5 } from './themes5.js?v=20261224c';
import { decorate6 } from './themes6.js?v=20261224c';
import { decorate7 } from './themes7.js?v=20261224c';
import { decorate3 } from './themes3.js?v=20261224c';
const PI=Math.PI;
export const RARITY={common:0xe8e4da, rare:0x3f86ff, epic:0xb050ff, legendary:0xff8a1e};
import { N } from './grid.js?v=20261224c';
export { N };
// Cutaway: walls/pillars between the camera and the hero dissolve (dithered) so the hero is never hidden.
export const CUT={uHero:{value:new THREE.Vector3(0,1,0)}};
function cutaway(m){ m.onBeforeCompile=sh=>{ sh.uniforms.uHero=CUT.uHero;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCutW;').replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 cw=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncw=instanceMatrix*cw;\n#endif\nvCutW=(modelMatrix*cw).xyz; }');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCutW; uniform vec3 uHero;').replace('void main() {','void main() {\n{ vec3 th=uHero-cameraPosition; float L=length(th); vec3 dr=th/L; vec3 rl=vCutW-cameraPosition; float t=dot(rl,dr); float d=length(rl-dr*t); float f=(1.0-smoothstep(1.3,2.4,d))*step(t,L-0.7)*smoothstep(0.5,1.1,vCutW.y); '+(globalThis.__CUTCLEAN?'if(f>0.42) discard; cutE=step(0.37,f);':'if(f>0.0){ float n=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453); if(n<f*0.88) discard; }')+' }').replace('void main() {','void main() {\nfloat cutE=0.0;').replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(cutE>0.5) gl_FragColor.rgb=vec3(0.035,0.01,0.06);'); };
  m.customProgramCacheKey=()=>'cutaway'; return m; }
// grid values: 0 solid wall/void, 1 floor, 2 pit (stairwell), 3 blocked prop (pillar etc.)
export function genLayout(seed,floor){
  const R=rng(seed); const grid=new Uint8Array(N*N); const rooms=[];
  const want=floor===1?12:15; // ~25% more area than the original 84-grid layout (boss arena unchanged)
  for(let i=0;i<900&&rooms.length<want;i++){
    const big=rooms.length===1; const w=big?16:9+(R()*7|0), h=big?15:9+(R()*7|0);
    const x=3+(R()*(N-w-6)|0), z=3+(R()*(N-h-6)|0);
    if(rooms.some(r=>x<r.x+r.w+4&&x+w+4>r.x&&z<r.z+r.h+4&&z+h+4>r.z)) continue;
    rooms.push({x,z,w,h,cx:x+w/2,cz:z+h/2,id:rooms.length}); }
  for(const r of rooms) for(let i=r.x;i<r.x+r.w;i++) for(let j=r.z;j<r.z+r.h;j++) grid[j*N+i]=1;
  // Prim MST on centers + a couple of loops
  const edges=[], inT=[0];
  while(inT.length<rooms.length){ let best=null,bd=1e9;
    for(const a of inT) for(let b=0;b<rooms.length;b++){ if(inT.includes(b)) continue; const d=Math.hypot(rooms[a].cx-rooms[b].cx,rooms[a].cz-rooms[b].cz); if(d<bd){bd=d;best=[a,b];} }
    edges.push(best); inT.push(best[1]); }
  for(let k=0;k<2;k++){ const a=R()*rooms.length|0, b=R()*rooms.length|0; if(a!==b) edges.push([a,b]); }
  const carve=(i,j)=>{ for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){ const x=i+di,z=j+dj; if(x>1&&z>1&&x<N-2&&z<N-2&&grid[z*N+x]===0) grid[z*N+x]=1; } };
  for(const [a,b] of edges){ const A=rooms[a],B=rooms[b]; let x=A.cx|0, z=A.cz|0; const tx=B.cx|0, tz=B.cz|0; const hFirst=R()<0.5;
    const stepX=()=>{ while(x!==tx){ carve(x,z); x+=Math.sign(tx-x); } }, stepZ=()=>{ while(z!==tz){ carve(x,z); z+=Math.sign(tz-z); } };
    if(hFirst){ stepX(); stepZ(); } else { stepZ(); stepX(); } carve(x,z); }
  // start = room nearest a corner; stairs = farthest walkable room (big one preferred)
  const start=rooms.reduce((b,r)=>(r.cx+r.cz<b.cx+b.cz?r:b),rooms[0]);
  const dist=bfs(grid,start.cx|0,start.cz|0);
  let stairs=null,sd=-1; for(const r of rooms){ if(r===start) continue; const d=dist[(r.cz|0)*N+(r.cx|0)]+(r.w>=13&&r.h>=13?25:0); if(d>sd){sd=d;stairs=r;} }
  if(stairs.w<13||stairs.h<13){ // grow it into a proper arena
    const nx=Math.max(3,Math.min(N-17,stairs.x-2)), nz=Math.max(3,Math.min(N-17,stairs.z-2)); stairs.x=nx; stairs.z=nz; stairs.w=14; stairs.h=14; stairs.cx=nx+7; stairs.cz=nz+7;
    for(let i=nx;i<nx+14;i++)for(let j=nz;j<nz+14;j++) grid[j*N+i]=1; }
  // pit: 4x5 in the far half of the stairs room (away from start)
  const dx=Math.sign(stairs.cx-start.cx)||1; const px0=Math.round(stairs.cx+dx*2.5-2), pz0=Math.round(stairs.cz-2.5);
  const pit={x0:px0,z0:pz0,x1:px0+4,z1:pz0+5}; for(let i=pit.x0;i<pit.x1;i++)for(let j=pit.z0;j<pit.z1;j++) grid[j*N+i]=2;
  pit.cx=(pit.x0+pit.x1)/2; pit.cz=(pit.z0+pit.z1)/2; pit.dir=dx;
  return {grid,rooms,start,stairs,pit,seed,floor};
}
const BQ=new Int32Array(N*N), OFF=[-1,1,-N,N];
export function bfs(grid,sx,sz,out){ const d=out||new Float32Array(N*N); d.fill(1e9); const q=BQ; let h=0,t=0; const s=sz*N+sx; if(grid[s]!==1) return d; d[s]=0; q[t++]=s;
  while(h<t){ const c=q[h++], dc=d[c]+1; for(let k=0;k<4;k++){ const n=c+OFF[k]; if(grid[n]===1&&d[n]>dc){ d[n]=dc; q[t++]=n; } } } return d; }

export function buildFloor(scene,L,TH){
  const R=rng(L.seed*7+3); const {grid}=L; const W={updaters:[],torches:[],labels:[],crates:[],spawns:[],decor:[]};
  const isF=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&grid[j*N+i]!==0;
  const brick=cutaway(M.std(TH?TH.brick:0xffffff,{map:TEX.brick})), brickDark=cutaway(M.std(TH?new THREE.Color(TH.brick).multiplyScalar(0.45).getHex():0x6a6a72,{map:TEX.brick})), stone=cutaway(M.std(TH?TH.stone:0xcfc8c0,{map:TEX.stone})), stoneDark=M.std(0x55504c,{map:TEX.stone});
  const bone=M.std(0xd8ccae), boneD=M.std(0x1c1512);
  // floor tiles (instanced)
  const cells=[]; for(let j=0;j<N;j++)for(let i=0;i<N;i++) if(grid[j*N+i]===1||grid[j*N+i]===3) cells.push([i+0.5,j+0.5]);
  const fl=new THREE.InstancedMesh(new THREE.BoxGeometry(0.96,0.3,0.96),M.std(0xffffff,{map:TEX.floor}),cells.length); fl.receiveShadow=true;
  const dm=new THREE.Object3D(), col=new THREE.Color(), tint=new THREE.Color(0.75,0.95,0.7);
  cells.forEach(([x,z],k)=>{ dm.position.set(x,-0.15+(R()-0.5)*0.04,z); dm.rotation.set((R()-0.5)*0.03,R()<0.5?0:PI/2,(R()-0.5)*0.03); dm.updateMatrix(); fl.setMatrixAt(k,dm.matrix); const v=0.5+R()*0.38; col.setRGB(v,v*0.97,v*0.93); if(R()<0.1) col.multiply(tint); if(TH) col.multiply(new THREE.Color(TH.floor[0],TH.floor[1],TH.floor[2])); fl.setColorAt(k,col); });
  scene.add(fl);
  M.add(scene,M.B(N,0.2,N),M.std(0x050506),[N/2,-0.45,N/2]).receiveShadow=false;
  // walls: tall at the back (floor on the camera side), low and ruined at the front so the hero never hides
  const tall=[],low=[];
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){ if(grid[j*N+i]!==0) continue; let any=false; for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++) if(isF(i+a,j+b)) any=true; if(!any) continue;
    const front=isF(i,j-1)||isF(i-1,j)||(!isF(i,j+1)&&!isF(i+1,j)&&isF(i-1,j-1)); (front?low:tall).push([i+0.5,j+0.5]); }
  const tallH=4.2; const tg=M.uvBox(M.B(1,tallH,1),1,tallH,1); tg.translate(0,tallH/2,0);
  const tm=new THREE.InstancedMesh(tg,brick,tall.length); tm.customDepthMaterial=undefined; tm.castShadow=true; tm.receiveShadow=true;
  tall.forEach(([x,z],k)=>{ dm.position.set(x,0,z); dm.rotation.set(0,0,0); dm.scale.set(1,1+(R()<0.25?0.12*R():0),1); dm.updateMatrix(); tm.setMatrixAt(k,dm.matrix); const v=0.75+R()*0.3; col.setRGB(v,v,v); tm.setColorAt(k,col); }); scene.add(tm);
  const lg=M.uvBox(M.B(1,1,1),1,1,1); lg.translate(0,0.5,0); const lm=new THREE.InstancedMesh(lg,brick,low.length); lm.receiveShadow=true;
  low.forEach(([x,z],k)=>{ dm.position.set(x,0,z); dm.scale.set(1,0.3+R()*0.9,1); dm.updateMatrix(); lm.setMatrixAt(k,dm.matrix); const v=0.6+R()*0.3; col.setRGB(v,v,v); lm.setColorAt(k,col); }); scene.add(lm);
  dm.scale.set(1,1,1);
  // battlement caps on tall walls
  const cg=M.B(1.06,0.3,1.06); const cm=new THREE.InstancedMesh(cg,brickDark,tall.length); tall.forEach(([x,z],k)=>{ dm.position.set(x,tallH+0.15+(R()<0.3?0.25:0),z); dm.updateMatrix(); cm.setMatrixAt(k,dm.matrix); }); scene.add(cm);
  // decor per room
  const fires=[];
  function addFire(obj,x,y,z,ry){ if(TH) obj.flame.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color){ o.material=o.material.clone(); o.material.color.set(TH.flame).multiplyScalar(2.2); } }); obj.group.position.set(x,y,z); obj.group.rotation.y=ry; scene.add(obj.group); obj.group.updateMatrixWorld(true); const fp=obj.firePos.clone().applyMatrix4(obj.group.matrixWorld); W.torches.push({pos:fp,flame:obj.flame,seed:R()*100}); }
  const block=(x,z)=>{ grid[(z|0)*N+(x|0)]=3; };
  for(const r of L.rooms){ const isStair=r===L.stairs, isStart=r===L.start;
    // torches on north (tall) wall, facing +z, and west wall facing +x
    for(let i=r.x+2;i<r.x+r.w-1;i+=5){ if(grid[(r.z-1)*N+i]===0) addFire(M.makeTorch(),i+0.5,2.6,r.z+0.05,0); }
    for(let j=r.z+3;j<r.z+r.h-1;j+=6){ if(grid[j*N+r.x-1]===0) addFire(M.makeTorch(),r.x+0.05,2.6,j+0.5,PI/2); }
    // banner on north wall
    if(grid[(r.z-1)*N+(r.cx|0)]===0&&(isStair||R()<0.6)){ const geo=new THREE.PlaneGeometry(1.2,2.6,1,5); const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:TEX.banner,alphaTest:0.5,side:THREE.DoubleSide,roughness:1,flatShading:true})); m.position.set(r.cx,2.6,r.z+0.04); scene.add(m);
      const p=geo.attributes.position, base=p.array.slice(); const ox=r.cx; W.updaters.push(t=>{ for(let i=0;i<p.count;i++){ const y=base[i*3+1]; p.setZ(i,Math.sin(t*1.5+y*1.6+ox)*0.05*(1.3-y)/2.6); } p.needsUpdate=true; }); }
    // pillars in big rooms
    if(r.w>=12&&r.h>=12&&!isStart&&!isStair){ for(const [fx,fz] of [[0.25,0.25],[0.75,0.25],[0.25,0.75],[0.75,0.75]]){ const x=Math.floor(r.x+r.w*fx)+0.5, z=Math.floor(r.z+r.h*fz)+0.5; if(grid[(z|0)*N+(x|0)]!==1) continue; if(isStair&&Math.abs(x-L.pit.cx)<4&&Math.abs(z-L.pit.cz)<4) continue;
      M.add(scene,M.B(1.0,0.45,1.0),stone,[x,0.22,z]); M.add(scene,M.Cy(0.38,0.43,4.6,8),stone,[x,2.7,z]); M.add(scene,M.B(1.05,0.4,1.05),stone,[x,5.1,z]); block(x,z); } }
    // brazier in start + stairs rooms
    if(isStart||isStair){ const x=r.x+1.5, z=r.z+r.h-1.5; addFire(M.makeBrazier(),x,0,z,0); block(x,z); }
    // bones, rubble, blood
    const n=(r.w*r.h/10)|0; for(let k=0;k<n;k++){ const x=r.x+0.6+R()*(r.w-1.2), z=r.z+0.6+R()*(r.h-1.2); if(grid[(z|0)*N+(x|0)]!==1) continue; const t=R(); const o=t<0.5?M.femur(bone):t<0.75?M.skull(bone,boneD):t<0.85?M.ribcage(bone):null;
      if(o){ o.traverse(c=>{ if(c.isMesh) c.castShadow=false; }); o.position.set(x,0,z); o.rotation.y=R()*6; scene.add(o); } else { for(let q=0;q<3;q++){ const s=0.1+R()*0.25; M.add(scene,M.Do(s),stone,[x+(R()-0.5),s*0.3,z+(R()-0.5)],[R()*3,R()*3,R()*3]).castShadow=false; } } }
    for(let k=0;k<2;k++){ const s=0.8+R()*1.4; const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),new THREE.MeshStandardMaterial({map:TEX.blood,transparent:true,depthWrite:false,roughness:0.4})); m.rotation.set(-PI/2,0,R()*6); m.position.set(r.x+1+R()*(r.w-2),0.035,r.z+1+R()*(r.h-2)); scene.add(m); }
    // rubble piles in corners
    for(const [cx,cz] of [[r.x+0.8,r.z+0.8],[r.x+r.w-0.8,r.z+0.8]]) for(let q=0;q<4;q++){ const s=0.15+R()*0.3; M.add(scene,M.Do(s),stone,[cx+(R()-0.5)*1.1,s*0.3,cz+(R()-0.5)*1.1],[R()*3,R()*3,R()*3]).castShadow=false; }
    // crates + spawn points
    if(!isStart&&!isStair){ const nc=R()<0.55?1:R()<0.5?2:0; for(let k=0;k<nc;k++){ const x=(r.x+1+R()*(r.w-2)|0)+0.5, z=(r.z+1+R()*(r.h-2)|0)+0.5; if(grid[(z|0)*N+(x|0)]!==1) continue; const q=R(); W.crates.push({x,z,rarity:q<0.55?'common':q<0.85?'rare':q<0.97?'epic':'legendary'}); }
      W.spawns.push(r); }
  }
  if(TH) (TH.f7?decorate7:TH.f6?decorate6:TH.f5?decorate5:TH.f4?decorate4:TH.f3?decorate3:TH.more?decorate2:decorate)(scene,L,W,TH,R,block);
  // stairwell (pit with descending steps, runes, beam)
  const P=L.pit, sw=P.x1-P.x0, sd=P.z1-P.z0;
  for(let k=0;k<8;k++){ const top=-0.3*(k+1); const g=M.uvBox(M.B(sw,4,0.5),sw,4,0.5); M.add(scene,g,stone,[P.cx,top-2,P.z1-0.25-0.5*k]); }
  M.add(scene,M.B(0.3,4,sd),brickDark,[P.x0+0.15,-2,P.cz]); M.add(scene,M.B(0.3,4,sd),brickDark,[P.x1-0.15,-2,P.cz]); M.add(scene,M.B(sw,4,0.3),brickDark,[P.cx,-2,P.z0+0.15]);
  const rune=M.glow(0x6ff5dc,2);
  for(const x of [P.x0-0.25,P.x1+0.25]){ M.add(scene,M.B(0.5,2.2,0.5),stoneDark,[x,1.1,P.z1]); M.add(scene,M.Co(0.35,0.6,4),stoneDark,[x,2.5,P.z1],[0,PI/4,0]); M.add(scene,M.B(0.1,1.2,0.52),rune,[x,1.2,P.z1]).castShadow=false; }
  for(let k=0;k<5;k++) for(const x of [P.x0-0.15,P.x1+0.15]) M.add(scene,M.B(0.2,0.7,0.2),stone,[x,0.35,P.z0+0.5+k*1.0]);
  const beamMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0x4fe0c8).multiplyScalar(0.22),map:TEX.beam,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const beams=[]; for(const ry of [0,PI/2]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(4,5),beamMat); m.position.set(P.cx,2,P.cz); m.rotation.y=ry; scene.add(m); beams.push(m); }
  const sig=new THREE.Group(); sig.position.set(P.cx,3.3,P.cz); scene.add(sig); const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,0.05,3,20),rune); ring.rotation.x=PI/2; sig.add(ring);
  for(let i=0;i<8;i++){ const a=i/8*PI*2; const m=new THREE.Mesh(M.B(0.18,0.05,0.08),rune); m.position.set(Math.cos(a)*1.55,0,Math.sin(a)*1.55); m.rotation.y=-a; sig.add(m); }
  const arrow=new THREE.Mesh(M.Co(0.35,0.6,4),rune); arrow.rotation.x=PI; sig.add(arrow);
  W.stairFx={beamMat,sig,rune}; W.updaters.push(t=>{ sig.rotation.y=t*0.5; arrow.position.y=Math.sin(t*2.5)*0.15; });
  W.stairLabel={pos:new THREE.Vector3(P.cx,4.4,P.cz)};
  for(const t of W.torches) fires.push(t);
  W.updaters.push(t=>{ for(const f of W.torches){ const n=Math.sin(t*13+f.seed)*0.5+Math.sin(t*7.3+f.seed*2)*0.3; f.flame.scale.set(1+n*0.08,1+n*0.2,1+n*0.08); } });
  // embers (one shared points cloud near torches)
  const NP=260, pos=new Float32Array(NP*3), cols=new Float32Array(NP*3), PT=[]; const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(cols,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true})); pts.frustumCulled=false; scene.add(pts);
  const cF=new THREE.Color(0xff8a30).multiplyScalar(2.2), cS=new THREE.Color(0x6ff5dc).multiplyScalar(1.6);
  function sp(p){ p.age=0; if(R()<0.7&&W.torches.length){ const f=W.torches[(R()*W.torches.length)|0]; p.x=f.pos.x+(R()-0.5)*0.3; p.y=f.pos.y; p.z=f.pos.z+(R()-0.5)*0.3; p.vy=0.6+R(); p.max=1+R()*1.8; p.c=cF; } else { p.x=P.x0+R()*sw; p.y=-0.8+R(); p.z=P.z0+R()*sd; p.vy=0.4+R()*0.6; p.max=2.5+R()*2.5; p.c=cS; } }
  for(let i=0;i<NP;i++){ const p={}; sp(p); p.age=R()*p.max; PT.push(p); }
  W.updaters.push((t,dt)=>{ for(let i=0;i<NP;i++){ const p=PT[i]; p.age+=dt; if(p.age>p.max) sp(p); p.x+=Math.sin(t*2+i)*0.15*dt; p.y+=p.vy*dt; const u=p.age/p.max, f=Math.sin(PI*u); pos[i*3]=p.x; pos[i*3+1]=p.y; pos[i*3+2]=p.z; cols[i*3]=p.c.r*f; cols[i*3+1]=p.c.g*f; cols[i*3+2]=p.c.b*f; } geo.attributes.position.needsUpdate=true; geo.attributes.color.needsUpdate=true; });
  if(TH) W.merged=mergeStatics(scene,W);
  return W;
}
