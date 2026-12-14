import * as THREE from 'three';
import { TEX, rng } from './textures.js?v=20261213o';
// Procedural PBR detail maps (normal / roughness / albedo / emissive), 64-128px, linear-filtered.
const wrap=(i,n)=>((i%n)+n)%n;
function tex(c,linear){ const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace; return t; }
function stamp(h,n,cx,cy,rad,amp,fn){ const r=Math.ceil(rad); for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){ const d=Math.sqrt(x*x+y*y)/rad; if(d>=1)continue; h[wrap(cy+y,n)*n+wrap(cx+x,n)]+=amp*(fn?fn(d):(1-d*d)); } }
function line(h,n,x0,y0,x1,y1,amp,w=1){ const L=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0))); for(let i=0;i<=L;i++){ const t=i/L, x=Math.round(x0+(x1-x0)*t), y=Math.round(y0+(y1-y0)*t); for(let a=-w+1;a<w;a++)for(let b=-w+1;b<w;b++) h[wrap(y+a,n)*n+wrap(x+b,n)]+=amp; } }
function blur(h,n,it=1){ for(let k=0;k<it;k++){ const o=new Float32Array(h.length); for(let y=0;y<n;y++)for(let x=0;x<n;x++){ let s=0; for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++) s+=h[wrap(y+j,n)*n+wrap(x+i,n)]; o[y*n+x]=s/9; } h.set(o); } }
function canvasOf(n,fn){ const c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d'); const img=g.createImageData(n,n); for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const k=(y*n+x)*4; const v=fn(x,y); img.data[k]=v[0]; img.data[k+1]=v[1]; img.data[k+2]=v[2]; img.data[k+3]=v.length>3?v[3]:255; } g.putImageData(img,0,0); return c; }
function normal(h,n,str){ return tex(canvasOf(n,(x,y)=>{ const dx=(h[y*n+wrap(x+1,n)]-h[y*n+wrap(x-1,n)])*str, dy=(h[wrap(y+1,n)*n+x]-h[wrap(y-1,n)*n+x])*str; const l=Math.hypot(dx,dy,1); return [(-dx/l*0.5+0.5)*255,(dy/l*0.5+0.5)*255,(1/l*0.5+0.5)*255]; }),true); }
const gray=(n,fn,lin=true)=>tex(canvasOf(n,(x,y)=>{ const v=Math.max(0,Math.min(255,fn(x,y)*255)); return [v,v,v]; }),lin);
export function buildPBR(){
  const N=128;
  // hammered metal + scratches
  { const r=rng(101), h=new Float32Array(N*N), sc=new Float32Array(N*N);
    for(let i=0;i<70;i++) stamp(h,N,(r()*N)|0,(r()*N)|0,4+r()*9,-0.5-r()*0.4);
    for(let i=0;i<45;i++){ const x=r()*N,y=r()*N,a=r()*6.28,l=6+r()*26; line(sc,N,x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,1,1); }
    blur(h,N,1); for(let i=0;i<h.length;i++) h[i]-=sc[i]*0.35;
    TEX.nMetal=normal(h,N,2.6); TEX.rMetal=gray(N,(x,y)=>0.62-sc[y*N+x]*0.35+(r()-0.5)*0.08+h[y*N+x]*0.06);
    // edge wear: shiny near UV borders
    TEX.rWear=gray(N,(x,y)=>{ const e=Math.min(x,y,N-1-x,N-1-y)/N; return Math.min(1,0.25+e*3.2)-sc[y*N+x]*0.3; }); }
  // leather grain + seams + stitches
  { const r=rng(103), h=new Float32Array(N*N), st=new Float32Array(N*N);
    for(let i=0;i<900;i++) stamp(h,N,(r()*N)|0,(r()*N)|0,1.5+r()*2.5,(r()-0.5)*0.5);
    for(const y of[6,121]) line(h,N,0,y,N,y,-1.2,2); line(h,N,64,0,64,N,-1.0,2);
    for(const y of[13,114]) for(let x=0;x<N;x+=7) line(st,N,x,y,x+4,y-1,1,1);
    for(const x of[57,71]) for(let y=0;y<N;y+=7) line(st,N,x,y,x+1,y+4,1,1);
    blur(h,N,1); for(let i=0;i<h.length;i++) h[i]+=st[i]*0.9;
    TEX.nLeather=normal(h,N,2.4);
    TEX.aLeather=tex(canvasOf(N,(x,y)=>{ const v=218+h[y*N+x]*40-st[y*N+x]*150+(r()-0.5)*14; return [v+6,v,v-8]; }),false); }
  // cloth weave + soft folds
  { const h=new Float32Array(N*N); for(let y=0;y<N;y++)for(let x=0;x<N;x++){ h[y*N+x]=Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2)*0.35+Math.sin((x+Math.sin(y/N*6.28)*10)/N*6.28*2)*1.6; }
    TEX.nCloth=normal(h,N,1.6); }
  // chitin plates
  { const r=rng(105), h=new Float32Array(N*N); for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const b=(y%32)/32; h[y*N+x]=b*1.4-(b>0.9?(b-0.9)*14:0)+Math.sin(x/N*6.28*8)*0.12; } for(let i=0;i<120;i++) stamp(h,N,(r()*N)|0,(r()*N)|0,1+r()*1.5,-0.3);
    blur(h,N,1); TEX.nChitin=normal(h,N,3.0); }
  // skin pores + veins (+ albedo with veins, roughness with wet patches)
  { const r=rng(107), h=new Float32Array(N*N), vn=new Float32Array(N*N), wet=new Float32Array(N*N);
    for(let i=0;i<700;i++) stamp(h,N,(r()*N)|0,(r()*N)|0,1.2,-0.5);
    for(let k=0;k<9;k++){ let x=r()*N,y=r()*N,a=r()*6.28; for(let s=0;s<60;s++){ const nx=x+Math.cos(a)*2,ny=y+Math.sin(a)*2; line(vn,N,x,y,nx,ny,1,1); x=nx;y=ny;a+=(r()-0.5)*0.9; if(r()<0.05){ let bx=x,by=y,ba=a+1.2; for(let q=0;q<12;q++){ const mx=bx+Math.cos(ba)*2,my=by+Math.sin(ba)*2; line(vn,N,bx,by,mx,my,0.7,1); bx=mx;by=my;ba+=(r()-0.5); } } } }
    for(let i=0;i<14;i++) stamp(wet,N,(r()*N)|0,(r()*N)|0,8+r()*16,1);
    blur(vn,N,1); for(let i=0;i<h.length;i++) h[i]+=Math.min(1,vn[i])*1.1;
    TEX.nSkin=normal(h,N,2.0); TEX.rSkin=gray(N,(x,y)=>0.85-Math.min(1,wet[y*N+x])*0.55);
    TEX.aSkin=tex(canvasOf(N,(x,y)=>{ const v=Math.min(1,vn[y*N+x]); return [230-v*55+(r()-0.5)*8,228-v*80,226-v*30]; }),false); }
  // fur: alpha clumps + directional strokes
  { const r=rng(109), h=new Float32Array(64*64);
    TEX.aFur=tex(canvasOf(64,(x,y)=>{ const s=((x*7+((y/3)|0)*13)%5===0)||r()<0.33; const v=200+r()*55; return [v,v,v,s?255:0]; }),false); TEX.aFur.repeat.set(5,5);
    for(let i=0;i<500;i++){ const x=r()*64,y=r()*64; line(h,64,x,y,x+(r()-0.5)*2,y+4+r()*5,r()<0.5?0.6:-0.4,1); } blur(h,64,1); TEX.nFur=normal(h,64,2.2); }
  // engraved runes (normal + emissive)
  { const r=rng(111), h=new Float32Array(N*N), e=new Float32Array(N*N);
    for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++){ const ox=cx*32+16, oy=cy*32+16; line(h,N,ox-14,oy-15,ox+14,oy-15,-0.8,1); line(h,N,ox-14,oy+15,ox+14,oy+15,-0.8,1);
      if((cx+cy)%2) continue; for(let s=0;s<4;s++){ const a=r()*6.28, l=5+r()*8; const x0=ox+(r()-0.5)*10, y0=oy+(r()-0.5)*10; line(h,N,x0,y0,x0+Math.cos(a)*l,y0+Math.sin(a)*l,-1.2,1); line(e,N,x0,y0,x0+Math.cos(a)*l,y0+Math.sin(a)*l,1,1); } stamp(e,N,ox,oy,9,0.0); }
    for(let i=0;i<40;i++) stamp(h,N,(r()*N)|0,(r()*N)|0,4+r()*7,-0.35); blur(h,N,1); const eb=e.slice(); blur(eb,N,1);
    TEX.nRune=normal(h,N,2.6); TEX.eRune=tex(canvasOf(N,(x,y)=>{ const v=Math.min(1,e[y*N+x]+eb[y*N+x]*1.5); return [v*255,v*150,v*70]; }),false); }
  // chain mail
  { const n=64, h=new Float32Array(n*n); for(let ry=0;ry<8;ry++)for(let rx=0;rx<8;rx++){ const cx=rx*8+(ry%2?4:0), cy=ry*8; stamp(h,n,cx,cy,5.2,1,d=>d>0.45?Math.sin((d-0.45)/0.55*Math.PI):0); }
    TEX.nChain=normal(h,n,3.2); TEX.aChain=tex(canvasOf(n,(x,y)=>{ const v=60+Math.min(1,h[y*n+x])*190; return [v,v,v+6]; }),false); TEX.nChain.repeat.set(6,4); TEX.aChain.repeat.set(6,4); }
  // embossed hazard stripes + dents (matches TEX.hazard stripe period)
  { const r=rng(113), h=new Float32Array(N*N); for(let y=0;y<N;y++)for(let x=0;x<N;x++) h[y*N+x]=(((x+y)>>5)&1)*0.9; blur(h,N,2); for(let i=0;i<30;i++) stamp(h,N,(r()*N)|0,(r()*N)|0,5+r()*10,-0.6); for(let i=0;i<30;i++){ const x=r()*N,y=r()*N,a=r()*6.28,l=8+r()*20; line(h,N,x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,-0.4,1); }
    TEX.nHazard=normal(h,N,2.4); }
  // cape: vertical folds + torn alpha
  { const r=rng(115), h=new Float32Array(N*N); for(let y=0;y<N;y++)for(let x=0;x<N;x++) h[y*N+x]=Math.sin(x/N*6.28*5+Math.sin(y/N*6.28)*0.8)*2+(r()-0.5)*0.1; TEX.nFolds=normal(h,N,1.4);
    const cut=[]; for(let x=0;x<N;x++) cut.push(0); for(let k=0;k<14;k++){ const cx=r()*N, w=4+r()*10, d=20+r()*55; for(let x=0;x<N;x++){ const t=1-Math.abs(x-cx)/w; if(t>0) cut[x]=Math.max(cut[x],t*d); } }
    const holes=[]; for(let k=0;k<6;k++) holes.push([r()*N,40+r()*70,2+r()*5]);
    TEX.aTorn=gray(N,(x,y)=>{ if(y>N-1-cut[x]) return 0; for(const [hx,hy,hr] of holes) if(Math.hypot(x-hx,(N-1-y)-hy+0)<hr) return 0; return 1; }); }
}
