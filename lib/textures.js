import * as THREE from 'three';
// Procedural pixel textures (canvas) — tiny sizes + NearestFilter = chunky 64-bit-era look.
export function rng(seed=1){ let s=(seed*2654435761)>>>0||1; return ()=>{ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; }; }
const cl=v=>Math.max(0,Math.min(255,Math.round(v)));
export function rgb(hex,amt=0){ const f=1+amt; return 'rgb('+cl(((hex>>16)&255)*f)+','+cl(((hex>>8)&255)*f)+','+cl((hex&255)*f)+')'; }
export function makeTex(w,draw,{nearest=true,linear=false,h=w}={}){
  const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); draw(g,w,h);
  const t=new THREE.CanvasTexture(c); const f=nearest?THREE.NearestFilter:THREE.LinearFilter;
  t.magFilter=f; t.minFilter=f; t.generateMipmaps=false; t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace; return t;
}
const px=(g,x,y,c)=>{ g.fillStyle=c; g.fillRect(x,y,1,1); };
function noise(g,w,h,base,vary,r){ for(let y=0;y<h;y++)for(let x=0;x<w;x++) px(g,x,y,rgb(base,(r()-0.5)*vary)); }
export const TEX={};
export function buildTextures(){
  TEX.floor=makeTex(16,(g,s)=>{ const r=rng(11); noise(g,s,s,0x8d8882,0.28,r);
    g.fillStyle='rgba(255,240,220,0.13)'; g.fillRect(0,0,s,1); g.fillRect(0,0,1,s);
    g.fillStyle='rgba(0,0,0,0.45)'; g.fillRect(0,s-1,s,1); g.fillRect(s-1,0,1,s);
    let x=3,y=5; for(let i=0;i<9;i++){ px(g,x,y,'rgba(20,15,10,0.5)'); x+=1; y+=r()<0.5?1:0; }
    for(let i=0;i<6;i++) px(g,(r()*s)|0,(r()*s)|0,'rgba(70,95,55,0.55)');
  });
  TEX.brick=makeTex(32,(g,s)=>{ const r=rng(5); g.fillStyle='#1d1a18'; g.fillRect(0,0,s,s);
    const bases=[0x6e665e,0x625a52,0x786e64,0x5b544d,0x6a5f55];
    for(let row=0;row<4;row++){ const off=(row%2)*8; for(let col=-1;col<3;col++){ const x0=col*16+off,y0=row*8; const base=bases[(r()*bases.length)|0];
      for(let yy=y0+1;yy<y0+8;yy++)for(let xx=x0+1;xx<x0+16;xx++){ if(xx<0||xx>=s)continue; let a=(r()-0.5)*0.22; if(yy===y0+1)a+=0.15; if(yy===y0+7)a-=0.2; if(xx===x0+15)a-=0.12; px(g,xx,yy,rgb(base,a)); } } }
    for(let i=0;i<16;i++) px(g,(r()*s)|0,(r()*s)|0,'rgba(60,85,50,0.6)');
  });
  TEX.stone=makeTex(16,(g,s)=>{ const r=rng(9); noise(g,s,s,0x7a746d,0.32,r); g.fillStyle='rgba(0,0,0,0.3)'; g.fillRect(0,s-1,s,1); });
  TEX.wood=makeTex(16,(g,s)=>{ const r=rng(3); for(let x=0;x<s;x++){ const p=x>>2; const base=[0x6b4a2e,0x5e4027,0x74512f,0x553a24][p%4]; for(let y=0;y<s;y++){ let a=(r()-0.5)*0.15+Math.sin(y*0.9+p*2)*0.07; if((x&3)===3)a-=0.4; px(g,x,y,rgb(base,a)); } } });
  TEX.iron=makeTex(16,(g,s)=>{ const r=rng(4); noise(g,s,s,0x6a6560,0.3,r); for(const [x,y] of [[2,2],[12,2],[2,12],[12,12]]){ px(g,x,y,'#b8b0a6'); px(g,x+1,y+1,'#141210'); } for(let i=0;i<12;i++) px(g,(r()*s)|0,(r()*s)|0,'rgba(150,70,30,0.7)'); });
  TEX.hazard=makeTex(16,(g,s)=>{ const r=rng(8); for(let y=0;y<s;y++)for(let x=0;x<s;x++){ const st=((x+y)>>2)&1; px(g,x,y,rgb(st?0xc99a2a:0x221d19,(r()-0.5)*0.3-(r()<0.1?0.45:0))); } });
  TEX.banner=makeTex(16,(g,w,h)=>{ const r=rng(6); noise(g,w,h,0x6a0e12,0.25,r);
    g.fillStyle='#a07a2c'; g.fillRect(0,0,w,1); g.fillRect(0,0,1,h-6); g.fillRect(w-1,0,1,h-6);
    // the Eye — the broadcast's sigil
    g.fillStyle='#c9a13c'; for(let x=3;x<13;x++){ const d=Math.round(Math.sqrt(Math.max(0,25-(x-7.5)*(x-7.5)))*0.55); g.fillRect(x,12-d,1,1); g.fillRect(x,12+d,1,1); }
    g.fillRect(6,11,4,3); g.fillStyle='#120406'; g.fillRect(7,12,2,1);
    g.fillStyle='#c9a13c'; g.fillRect(7,5,2,3); g.fillRect(7,17,2,3); g.fillRect(4,22,8,1);
    g.clearRect(0,h-3,w,3); for(let x=0;x<w;x++){ const d=(x%4<2)?(x%4)+1:4-(x%4); g.clearRect(x,h-3-d,1,d); }
  },{h:32});
  TEX.glow=makeTex(64,(g)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.35,'rgba(255,255,255,0.45)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); },{nearest:false});
  TEX.beam=makeTex(4,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(0.55,'rgba(255,255,255,0.3)'); gr.addColorStop(1,'rgba(255,255,255,1)'); g.fillStyle=gr; g.fillRect(0,0,w,h); },{nearest:false,h:64});
  TEX.fog=makeTex(128,(g)=>{ const r=rng(21); for(let i=0;i<40;i++){ const x=r()*128,y=r()*128,rad=14+r()*30; for(const ox of [-128,0,128])for(const oy of [-128,0,128]){ const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rad); gr.addColorStop(0,'rgba(255,255,255,0.22)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(x+ox-rad,y+oy-rad,rad*2,rad*2);} } },{nearest:false});
  TEX.blood=makeTex(32,(g)=>{ const r=rng(13); for(let i=0;i<60;i++){ const a=r()*6.28, d=Math.pow(r(),1.6)*13; const x=16+Math.cos(a)*d, y=16+Math.sin(a)*d, s=1+((r()*3)|0); g.fillStyle=rgb(0x5a0508,(r()-0.5)*0.4); g.fillRect(x|0,y|0,s,s);} });
  // --- character detail textures (light greys so material colors stay in charge) ---
  TEX.leather=makeTex(32,(g,s)=>{ const r=rng(31); for(let y=0;y<s;y++)for(let x=0;x<s;x++){ const n=(r()-0.5)*0.16+Math.sin(x*0.9+Math.sin(y*0.7)*2)*0.03; px(g,x,y,'rgb('+cl(215+n*255)+','+cl(205+n*255)+','+cl(195+n*255)+')'); }
    for(let i=0;i<26;i++){ let x=(r()*s)|0,y=(r()*s)|0; for(let k=0;k<3+((r()*4)|0);k++){ px(g,x&31,y&31,'rgba(60,40,25,0.5)'); x+=r()<0.5?1:0; y+=r()<0.5?1:0; } } });
  TEX.metal=makeTex(32,(g,s)=>{ const r=rng(33); for(let y=0;y<s;y++)for(let x=0;x<s;x++){ const n=(r()-0.5)*0.1; px(g,x,y,'rgb('+cl(222+n*255)+','+cl(224+n*255)+','+cl(228+n*255)+')'); }
    for(let i=0;i<14;i++){ const x=(r()*s)|0,y=(r()*s)|0,l=3+((r()*9)|0); for(let k=0;k<l;k++) px(g,(x+k)&31,(y+((k*0.4)|0))&31,r()<0.5?'rgba(255,255,255,0.55)':'rgba(40,40,50,0.5)'); }
    for(let i=0;i<10;i++) px(g,(r()*s)|0,(r()*s)|0,'rgba(120,70,40,0.6)'); });
  TEX.weave=makeTex(16,(g,s)=>{ const r=rng(35); for(let y=0;y<s;y++)for(let x=0;x<s;x++){ const w=(((x>>1)+(y>>1))&1)?0.06:-0.05; const n=(r()-0.5)*0.05+w; px(g,x,y,'rgb('+cl(220+n*255)+','+cl(220+n*255)+','+cl(214+n*255)+')'); } });
}
