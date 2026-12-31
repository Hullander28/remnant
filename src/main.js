// REMNANT — playable slice. Fixed 120 Hz simulation + render interpolation.
window.__bootT0=performance.now();
import * as THREE from 'three';
import { buildTextures, TEX, rng } from '../lib/textures.js?v=20261224c';
import { buildPBR } from '../lib/pbr.js?v=20261224c';
import * as M from '../lib/models.js?v=20261224c';
import * as C from '../lib/chars.js?v=20261224c';
import { genLayout, buildFloor, bfs, N, RARITY } from './dungeon.js?v=20261224c';
import { Audio } from './audio.js?v=20261230a';
import { Voice } from './voice.js?v=20261230c';
import { FLOORHOST, HOST, ACH, itemName, floorRow, MATS, MAT_IDS, BUILDS, BUILD_IDS, WEAPON, BUFFS, MERCHANT } from './content.js?v=20261224c';
import { safeLayout, buildSafehouse, applySafeUpgrades } from './safehouse.js?v=20261224c';
import { setupTouch } from './touch.js?v=20261230a';
import { Cel } from './cel.js?v=20261224c';
import { Cutscene } from './cutscene.js?v=20261230c';
import { runBenchmark } from './bench.js?v=20261231a';
import { createEpow, pickPowers, roomCap, EP, EP_IDS, EP_FL } from './epow.js?v=20261224c';
import { createRunes, cleanRunes, RUNES, RUNE_IDS, RCOST, rv, sockOpen } from './runes.js?v=20261224c';
import { createSkills, cleanSk, TREES, NODE, PTS, GOLD, spentAll } from './skills.js?v=20261224c';
import { Rumble } from './rumble.js?v=20261230a';
import { cleanWick, createWick, WICK_UPG, WICK_IDS } from './wick.js?v=20261224c';
import { createEvents, EVENTS, EVENT_IDS } from './events.js?v=20261224c';
import { thumbImg, portraitURL, specForItem, wickSpec, RARITY_COLOR, RARITY_LABEL } from './itemart.js?v=20261224c';
import * as B from '../lib/bosses.js?v=20261224c';
import { THEMES, buildStatues } from './themes.js?v=20261224c';
import { THEMES2 } from './themes2.js?v=20261224c';
import { THEMES3 } from './themes3.js?v=20261224c';
import * as B3 from '../lib/bosses3.js?v=20261224c';
import * as MN from '../lib/minions5.js?v=20261224c';
import { THEMES4 } from './themes4.js?v=20261224c';
import * as B4 from '../lib/bosses4.js?v=20261224c';
import { THEMES5 } from './themes5.js?v=20261224c';
import { THEMES6 } from './themes6.js?v=20261224c';
import { THEMES7 } from './themes7.js?v=20261224c';
import * as B5 from '../lib/bosses5.js?v=20261224c';
import * as B6 from '../lib/bosses6.js?v=20261224c';
import * as B7 from '../lib/bosses7.js?v=20261224c';
import * as D from './descent.js?v=20261224c';
import * as BD from './board.js?v=20261230a';
import * as B2 from '../lib/bosses2.js?v=20261224c';
import { CUT } from './dungeon.js?v=20261224c';
import { Minimap } from './minimap.js?v=20261228a';
import { rigidMerge, skinMergeRigid, phoneLOD, phoneLODScene, flattenStatic, bakeAll } from './rigidmerge.js?v=20261224c';
import { atkCurve, applyAtkPose } from './heroanim.js?v=20261224c';
import { SwingTrail } from './swingtrail.js?v=20261224c';
import { makeHeroF, HEROF_PALETTES } from '../lib/heroF.js?v=20261224c';
import { createCharSelect, cleanName } from './charselect.js?v=20261230a';
import { isPC, storeGet, storeSet, storeRemove } from './store.js?v=20261230a';
const LODD=+(new URLSearchParams(location.search).get('lodd')||0.16); // phone: hide floor decor smaller than this radius (traps/labels/crates exempt)
const LODR=+(new URLSearchParams(location.search).get('lodr')||0.2); // phone: hide enemy detail meshes smaller than this radius
globalThis.__CUTCLEAN=true; // C3 clean cutaway (no dither dissolve)
buildTextures(); buildPBR();
const Q=new URLSearchParams(location.search); const PC=isPC; if(PC) document.body.classList.add('pc');
const TEST=!PC&&Q.has('test'); const DEBUG=!PC&&(Q.has('debug')||TEST);
const PI=Math.PI, TAU=PI*2, STEP=1/120;
let NEWF=true; // floors 3-5 (themes, bosses, traps) are part of the season now
const SKIPSAFE=TEST&&Q.has('skipsafe');
const TOUCH=!PC&&(Q.has('touch')||matchMedia('(pointer: coarse)').matches||(('ontouchstart' in window)&&navigator.maxTouchPoints>0)); if(TOUCH) document.body.classList.add('touch');
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, damp=(tau,dt)=>1-Math.exp(-dt/tau);
const wrapA=a=>{ a=(a+PI)%TAU; if(a<0)a+=TAU; return a-PI; };
const smooth=(e0,e1,x)=>{ const t=clamp((x-e0)/(e1-e0),0,1); return t*t*(3-2*t); };
// ---------------- tuning ----------------
const T={ run:5.4, walk:2.5, accelTau:0.042, decelTau:0.032, turnRate:16, attackTurnRate:30, leanK:0.035, leanMax:0.17,
  dodgeT:0.36, dodgeDist:3.7, dodgeExp:0.6, iStart:0.02, iEnd:0.3, dodgeCD:0.55, dodgeRecover:0.08,
  atkDur:[0.34,0.34,0.5], atkHit:[0.11,0.11,0.2], atkChain:[0.16,0.16,99], atkReach:[2.05,2.05,2.5], atkArc:[1.0,1.0,PI], atkMul:[1,1.15,1.8], atkKB:[4.5,5,10], atkStop:[0.06,0.065,0.11], atkShake:[0.16,0.18,0.4],
  glide:0.55, camSmooth:0.16, lookSmooth:0.35, lookK:0.32, lookMax:2.2, zoomSmooth:0.15, stickDead:0.15, aimDead:0.3, buffer:0.22 };
window.TUNING=T; const SWING2=!Q.has('swingv1'); if(!SWING2) T.atkStop=[0.045,0.05,0.09]; // GD-5: ?swingv1 = old swing for comparison
// ---------------- renderer + post (same pipeline as lookdev) ----------------
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,TOUCH?1.5:2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const MAXANI=renderer.capabilities.getMaxAnisotropy();
// look A texture fix: upscale tiny pixel textures, mipmap + anisotropic
for(const k in TEX){ const t=TEX[k]; if(!t||!t.isTexture||!t.image) continue; const im=t.image;
  if(im.width<=64){ const s=Math.max(1,Math.floor(256/im.width)); const c=document.createElement('canvas'); c.width=im.width*s; c.height=im.height*s; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(im,0,0,c.width,c.height); t.image=c; }
  t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=MAXANI; t.needsUpdate=true; }
const TOUCHDEV=(navigator.maxTouchPoints>0)||('ontouchstart' in window);
let OUTLINE=Q.has('outline')?Q.get('outline')!=='0':!TOUCHDEV; // outline toggle: ?outline=0/1, off by default on touch devices for performance
let RES_SCALE=1;
// GD-8: adaptive quality judged against the display's own rate. adaptRef = best 150-frame average seen (a 30 fps-capped panel settles at ~33 ms and is not 'slow'); step down above max(22, 1.2 x ref); step back up only after 6 calm windows well under the limit, and never again if it had to drop within 60 s of stepping up.
let adaptRef=1e9, adaptGood=0, adaptUpT=0, adaptUpLock=false, adaptSlow=0, adaptIgnoreUntil=0, adaptLow=1;
function adaptIgnore(ms){ adaptIgnoreUntil=Math.max(adaptIgnoreUntil, performance.now()+(ms||1800)); adaptN=0; adaptAcc=0; adaptSlow=0; }
function adaptJudge(avg){
  if(PC){
    if(state!=='play'||Cutscene.playing||performance.now()<adaptIgnoreUntil) return;
    adaptRef=Math.min(adaptRef,Math.max(6,avg)); const ref=Math.min(33.4,adaptRef), dn=Math.max(20,ref*1.25), up=dn*0.72;
    if(avg>dn){ adaptGood=0; if(++adaptSlow>=2 && RES_SCALE>0.85){ adaptSlow=0; RES_SCALE=Math.max(0.85,+(RES_SCALE-0.05).toFixed(2)); adaptLow=Math.min(adaptLow,RES_SCALE); adaptUpT=clock; resize(); } }
    else if(RES_SCALE<1&&avg<up&&clock-adaptUpT>8){ adaptSlow=0; if(++adaptGood>=8){ adaptGood=0; RES_SCALE=Math.min(1,+(RES_SCALE+0.05).toFixed(2)); adaptUpT=clock; resize(); } }
    else { adaptGood=0; adaptSlow=0; }
    return;
  }
  adaptRef=Math.min(adaptRef,Math.max(6,avg)); const ref=Math.min(33.4,adaptRef), dn=Math.max(22,ref*1.2);
  if(avg>dn){ adaptGood=0; if(adaptUpT>0&&clock-adaptUpT<60) adaptUpLock=true;
    if(RES_SCALE>0.6){ RES_SCALE=Math.max(0.6,RES_SCALE-0.2); resize(); } else if(OUTLINE){ setOutline(false); } else if(renderer.shadowMap.enabled){ renderer.shadowMap.enabled=false; scene.traverse(o=>{ if(o.material) o.material.needsUpdate=true; }); } }
  else if(RES_SCALE<1&&!adaptUpLock&&avg<dn*0.7){ if(++adaptGood>=6){ adaptGood=0; RES_SCALE=Math.min(1,RES_SCALE+0.2); adaptUpT=clock; resize(); } } else adaptGood=0; }
const camera=new THREE.PerspectiveCamera(34,1,0.5,140);
const postMat=new THREE.ShaderMaterial({ uniforms:{tScene:{value:null},res:{value:new THREE.Vector2(1,1)},grade:{value:0},hurt:{value:0},tDepth:{value:null},outl:{value:OUTLINE?1:0},opx:{value:1.5},opxC:{value:3.8}},
  vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader:['uniform sampler2D tScene; uniform vec2 res; uniform int grade; uniform float hurt; uniform sampler2D tDepth; uniform float outl; uniform float opx; uniform float opxC; varying vec2 vUv;',
  'float lin(vec2 u){ float z=texture2D(tDepth,u).x*2.0-1.0; return 2.0*0.5*140.0/(140.0+0.5-z*(140.0-0.5)); }',
  'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }',
  'void main(){ vec2 px=1.0/res; vec2 uv=vUv; vec3 c=texture2D(tScene,uv).rgb; vec3 b=vec3(0.0);',
  ' for(int i=0;i<10;i++){ float a=float(i)*0.6283; vec2 o=vec2(cos(a),sin(a)); b+=max(texture2D(tScene,uv+o*px*4.0).rgb-0.85,0.0); b+=max(texture2D(tScene,uv+o*px*10.0).rgb-0.85,0.0)*0.6; }',
  ' if(outl>0.5){ float d=lin(vUv); float e=0.0; for(int k=0;k<8;k++){ float a=float(k)*0.7854; vec2 u=vUv+vec2(cos(a),sin(a))*px*opx; float dn=lin(u); float an=texture2D(tScene,u).a; e=max(e,smoothstep(0.008,0.02,(d-dn)/d)*step(0.5,an)); } c=mix(c,vec3(0.012,0.0,0.03),e*0.7);',
  '  float eC=0.0; for(int k=0;k<12;k++){ float a=float(k)*0.5236; vec2 o=vec2(cos(a),sin(a))*px*opxC; for(int j=1;j<=2;j++){ vec2 u=vUv+o*float(j)*0.5; if(texture2D(tScene,u).a<0.5){ float dn=lin(u); eC=max(eC,smoothstep(0.004,0.009,(d-dn)/d)); } } } c=mix(c,vec3(0.02,0.0,0.045),eC); }',
  ' c+=b*0.09; c=aces(c*(grade==2?1.0:1.2)); float l=dot(c,vec3(0.2126,0.7152,0.0722));',
  ' if(grade==0){ c=mix(c*vec3(0.9,0.74,1.3), c*vec3(1.12,1.0,0.84), smoothstep(0.06,0.5,l)); c=mix(vec3(l),c,1.22); }',
  ' if(grade==2){ c=mix(vec3(l),c,0.65)*vec3(1.05,0.98,0.9); c=pow(c,vec3(1.15)); }',
  ' c=pow(max(c,0.0),vec3(1.0/2.2)); vec2 q=vUv-0.5; float vg=dot(q,q); c*=1.0-vg*1.05; c=mix(c,vec3(0.7,0.02,0.02),hurt*smoothstep(0.08,0.32,vg));',
  ' c+=(fract(sin(dot(vUv*res,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0; gl_FragColor=vec4(c,1.0); }'].join('\n'), depthTest:false, depthWrite:false });
const postScene=new THREE.Scene(), postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1); postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),postMat));
let pxScale=+(Q.get('px')||2), rt=null; let lastTouchMs=-1e9;
const PC_KEY='remnant.pc.v1';
const PC_RES=[[1280,720],[1280,800],[1920,1080],[2560,1080],[2560,1440],[3440,1440]];
const PC_GFX=['low','medium','high'];
function gpuName(){ try{ const gl=renderer.getContext(); const ext=gl.getExtension('WEBGL_debug_renderer_info'); return String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||''); }catch(e){ return ''; } }
function steamDeck(){ const s=(gpuName()+' '+navigator.userAgent).toLowerCase(); return /steam deck|valve/.test(s)||/amd custom gpu 0405|vangogh|aerith|sephiroth/.test(s); }
function weakGpu(){
  const gpu=gpuName().toLowerCase();
  if(steamDeck()) return true;
  if(/swiftshader|llvmpipe|softpipe/.test(gpu)) return true;
  if(/intel/.test(gpu)&&/\barc\b/.test(gpu)) return false;
  if(/intel/.test(gpu)&&/(uhd graphics|hd graphics|iris|xe graphics)/.test(gpu)) return true;
  if(/(radeon(\(tm\))? graphics|vega 8|vega 11)/.test(gpu)&&!/\brx\s*\d/.test(gpu)) return true;
  return false;
}
function defaultPcGfx(){ return weakGpu()?'medium':'high'; }
function loadPcCfg(){ const d={fullscreen:true,w:1920,h:1080,gfx:defaultPcGfx()}; try{ const j=JSON.parse(storeGet(PC_KEY)||'null'); if(j&&typeof j==='object'){ d.fullscreen=j.fullscreen!==false; if(PC_RES.some(r=>r[0]===(j.w|0)&&r[1]===(j.h|0))){ d.w=j.w|0; d.h=j.h|0; } if(PC_GFX.includes(j.gfx)) d.gfx=j.gfx; } }catch(e){} return d; }
let pcCfg=PC?loadPcCfg():null;
function savePcCfg(){ if(PC&&pcCfg) storeSet(PC_KEY,JSON.stringify(pcCfg)); }
let SHADOW_SIZE=2048, RT_SAMPLES=4;
function applyPcGfx(){ if(!PC||!pcCfg) return; const g=pcCfg.gfx; const deck=steamDeck(); const pr=g==='low'?1:g==='medium'?(deck?1:Math.min(devicePixelRatio||1,1.25)):Math.min(devicePixelRatio||1,2); renderer.setPixelRatio(pr); renderer.shadowMap.enabled=g!=='low'; renderer.shadowMap.type=g==='low'?THREE.PCFShadowMap:THREE.PCFSoftShadowMap; SHADOW_SIZE=g==='high'?2048:g==='medium'?(deck?1024:1536):512; RT_SAMPLES=g==='high'?4:g==='medium'?2:0; setOutline(g!=='low'); resize(); }
function applyPcDisplay(){ if(!PC||!window.remnantDesktop) return; if(pcCfg.fullscreen) window.remnantDesktop.setFullscreen(true); else window.remnantDesktop.setWindowed(pcCfg.w,pcCfg.h); }
function pcToggleFullscreen(){ if(!PC||!pcCfg) return; pcCfg.fullscreen=!pcCfg.fullscreen; savePcCfg(); applyPcDisplay(); toast(pcCfg.fullscreen?'FULLSCREEN':'WINDOWED',1.2); }
function pcQuit(){ if(PC&&window.remnantDesktop) window.remnantDesktop.quit(); }
let rtW=0, rtH=0, rtS=-1;
function resize(){ const w=innerWidth,h=innerHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); const pr=renderer.getPixelRatio()*RES_SCALE; const rw=Math.max(1,Math.floor(w*pr)), rh=Math.max(1,Math.floor(h*pr));
  if(rt&&rtW===rw&&rtH===rh&&rtS===RT_SAMPLES){ postMat.uniforms.res.value.set(rw,rh); return; }
  if(rt){ if(rt.depthTexture) rt.depthTexture.dispose(); rt.dispose(); }
  rt=new THREE.WebGLRenderTarget(rw,rh,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,samples:RT_SAMPLES});
  rt.depthTexture=new THREE.DepthTexture(rw,rh); rt.depthTexture.type=THREE.UnsignedIntType; postMat.uniforms.tDepth.value=rt.depthTexture; postMat.uniforms.tScene.value=rt.texture; postMat.uniforms.res.value.set(rw,rh); postMat.uniforms.opx.value=Math.max(1.0,Math.min(rw,rh)/800*1.4); postMat.uniforms.opxC.value=Math.max(2.4,Math.min(rw,rh)/800*3.8); rtW=rw; rtH=rh; rtS=RT_SAMPLES; }
function setOutline(on){ OUTLINE=!!on; postMat.uniforms.outl.value=OUTLINE?1:0; }
let vOff=-1, resizeTm=0;
function onResizeSoft(){ const w=innerWidth,h=innerHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); vOff=-1; clearTimeout(resizeTm); resizeTm=setTimeout(resize,160); } // GD-8: the render-target rebuild is debounced during drags / rotation
addEventListener('resize',onResizeSoft); addEventListener('orientationchange',onResizeSoft); resize();
// ---------------- DOM ----------------
const $=id=>document.getElementById(id);
const el={timer:$('timer'),floorN:$('floor-n'),floorSub:$('floor-sub'),toast:$('toast-msg'),streak:$('streak'),achv:$('achv'),aName:$('a-name'),aDesc:$('a-desc'),aRew:$('a-rew'),
  hpLiq:$('hp-liq'),hpNum:$('hp-num'),mpLiq:$('mp-liq'),mpNum:$('mp-num'),xpFill:$('xp-fill'),xpTxt:$('xp-txt'),
  cdBomb:$('cd-bomb'),cdDodge:$('cd-dodge'),cdPot:$('cd-pot'),potN:$('pot-n'),boss:$('bossbar'),bossFill:$('boss-fill'),title:$('title'),pause:$('pause'),dead:$('dead'),deadTxt:$('dead-txt'),deadStats:$('dead-stats'),
  lvl:$('lvlup'),lvlPts:$('lvl-pts'),lvlRows:[...document.querySelectorAll('#lvlup .row')],inv:$('inv'),invList:$('inv-list'),fade:$('fade'),labels:$('labels'),dbg:$('dbg'),win:$('win'),winTxt:$('win-txt')};
// ---------------- input ----------------
const keys=new Set(), mouse={x:0,y:0,nx:0,ny:0,lastMove:-99,ldown:false}; const act={attack:0,dodge:0,bomb:0,potion:0}; let padActive=false, lastInput=0, padPrev=[];
const edge=[]; // discrete UI presses this frame
addEventListener('keydown',e=>{ if(e.repeat) return; if(PC&&(e.code==='F11'||(e.altKey&&e.code==='Enter'))){ e.preventDefault(); return; } if(state==='cutscene'&&['Escape','Enter','Space'].includes(e.code)){ e.preventDefault(); onAnyInput(); Cutscene.skip(); return; } keys.add(e.code); edge.push(e.code); onAnyInput(); if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)) e.preventDefault(); handleEdges(); });
if(PC&&window.remnantDesktop&&window.remnantDesktop.onDisplay){ window.remnantDesktop.onDisplay((info)=>{ if(!pcCfg||!info) return; pcCfg.fullscreen=!!info.fullscreen; if(!info.fullscreen&&info.width&&info.height){ pcCfg.w=info.width; pcCfg.h=info.height; } savePcCfg(); }); }
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
function onPointerMove(e){ if(performance.now()-lastTouchMs<1200) return; mouse.x=e.clientX; mouse.y=e.clientY; mouse.lastMove=clock; padActive=false; }
canvas.addEventListener('mousemove',onPointerMove);
if(window.PointerEvent) canvas.addEventListener('pointerrawupdate',onPointerMove);
addEventListener('mousedown',e=>{ if(performance.now()-lastTouchMs<1200) return; onAnyInput(); if(e.target.closest&&e.target.closest('.row,button,.snd')) return; if(e.button===0){ mouse.ldown=true; edge.push('Mouse0'); } if(e.button===2) edge.push('Mouse2'); handleEdges(); });
addEventListener('mouseup',e=>{ if(e.button===0) mouse.ldown=false; });
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{ cam.zoomT=clamp(cam.zoomT+Math.sign(e.deltaY)*1.4,9,26); },{passive:true});
function onAnyInput(){ lastInput=clock; Audio.start(); }
// ---- touch / mobile ----
const touchStick={x:0,y:0,m:0}, touchHold={attack:false,potion:false}; let fsTried=false, tc=null, potHoldT=0, potHoldUsed=false; const buzz=p=>{ Rumble.raw(p); };
function onTouchAny(e){ lastTouchMs=performance.now(); onAnyInput(); if(state==='title'&&!(e&&e.target&&e.target.closest&&e.target.closest('button,.snd'))) edge.push('Enter'); if(!fsTried&&TOUCH&&!TEST){ fsTried=true; const de=document.documentElement; const rq=de.requestFullscreen||de.webkitRequestFullscreen; if(rq&&!document.fullscreenElement){ try{ const p=rq.call(de,{navigationUI:'hide'}); if(p&&p.then) p.catch(()=>{}); }catch(e){} } } }
document.addEventListener('touchstart',onTouchAny,{passive:true}); document.addEventListener('touchend',()=>{ lastTouchMs=performance.now(); Audio.start(); },{passive:true});
document.addEventListener('gesturestart',e=>e.preventDefault()); document.addEventListener('dblclick',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{ if(!e.target.closest||!e.target.closest('#inv-list,.scroll,.snd,.tbox,.screen,#best,#settings,#evcard,#charsel,#station,#lb,.lb-scroll,#st-list,#best-list,.pv-scroll,.set-box,.ev-box')) e.preventDefault(); },{passive:false});
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-key]'); if(b){ edge.push(b.dataset.key); onAnyInput(); } });
if(TOUCH){ tc=setupTouch({ any:onTouchAny, move:(x,y,m)=>{ touchStick.x=x; touchStick.y=y; touchStick.m=m; },
  press:(n)=>{ if(state==='title'){ edge.push('Enter'); return; } if(n==='attack'&&inSafe&&nearStation&&state==='play'){ edge.push('Interact'); return; } if(n==='attack'){ touchHold.attack=true; act.attack=T.buffer; } else if(n==='bomb') act.bomb=T.buffer; else if(n==='dodge') act.dodge=T.buffer; else if(n==='potion'){ if(Rumble.cfg.healMode==='hold'){ touchHold.potion=true; potHoldUsed=false; } else act.potion=T.buffer; } else if(n==='pause') edge.push('Escape'); else if(n==='stats') edge.push('KeyL'); else if(n==='inv') edge.push('KeyI'); },
  release:(n)=>{ if(n==='attack') touchHold.attack=false; if(n==='potion'){ touchHold.potion=false; potHoldT=0; potHoldUsed=false; } } }); }
// GD-8: losing focus / hiding the page / rotating drops every held touch and pauses an active run (a fade in flight finishes first)
function resetTouchState(){ touchStick.x=touchStick.y=touchStick.m=0; touchHold.attack=false; touchHold.potion=false; potHoldT=0; potHoldUsed=false; if(tc&&tc.reset) tc.reset(); }
let pendPause=false;
function autoPause(){ if(state!=='play') return; if(fadeCb){ pendPause=true; return; } pauseOpen(); }
function holdNarrator(){ try{ Voice.pause(); }catch(e){} }
function releaseNarrator(){ try{ Voice.resume(); }catch(e){} }
addEventListener('blur',()=>{ resetTouchState(); autoPause(); });
addEventListener('pagehide',()=>{ keys.clear(); resetTouchState(); autoPause(); });
addEventListener('orientationchange',resetTouchState);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ keys.clear(); resetTouchState(); autoPause(); } if(document.hidden&&state!=='play') Audio.setMode('none'); }); // set mode now: rAF is frozen while hidden, so the per-frame update can't, and coming back must not wake music under the pause menu
const pad={lx:0,ly:0,rx:0,ry:0,btn:[]};
function radial(x,y,dz){ const m=Math.hypot(x,y); if(m<dz) return [0,0,0]; const s=Math.min(1,(m-dz)/(1-dz)); return [x/m*s,y/m*s,s]; }
function pollPad(){ pad.lx=pad.ly=pad.rx=pad.ry=0; const pads=navigator.getGamepads?navigator.getGamepads():[]; let p=null; for(const q of pads) if(q&&q.connected){ p=q; break; } if(!p){ pad.btn.length=0; padPrev.length=0; mouse.ldown=false; return; }
  const [lx,ly]=radial(p.axes[0]||0,p.axes[1]||0,T.stickDead), [rx,ry]=radial(p.axes[2]||0,p.axes[3]||0,T.aimDead); pad.lx=lx; pad.ly=ly; pad.rx=rx; pad.ry=ry;
  for(let i=0;i<p.buttons.length;i++){ const d=p.buttons[i].pressed; if(d&&!padPrev[i]){ edge.push('Pad'+i); onAnyInput(); padActive=true; } padPrev[i]=d; pad.btn[i]=d; }
  if(lx||ly||rx||ry){ padActive=true; lastInput=clock; } }
function moveInput(out){ let x=0,y=0; if(keys.has('KeyA')||keys.has('ArrowLeft'))x-=1; if(keys.has('KeyD')||keys.has('ArrowRight'))x+=1; if(keys.has('KeyW')||keys.has('ArrowUp'))y+=1; if(keys.has('KeyS')||keys.has('ArrowDown'))y-=1;
  let m=Math.hypot(x,y); if(m>0){ x/=m; y/=m; m=keys.has('ShiftLeft')||keys.has('ShiftRight')?0.45:1; x*=m; y*=m; }
  if(pad.lx||pad.ly){ x=pad.lx; y=-pad.ly; m=Math.hypot(x,y); }
  if(touchStick.m>0){ x=touchStick.x; y=touchStick.y; m=touchStick.m; }
  if(testMove){ x=testMove[0]; y=testMove[1]; m=Math.min(1,Math.hypot(x,y)); }
  // camera-relative -> world
  const fx=-Math.sin(cam.yaw), fz=-Math.cos(cam.yaw), rx=Math.cos(cam.yaw), rz=-Math.sin(cam.yaw); out.x=rx*x+fx*y; out.z=rz*x+fz*y; out.m=m; if(m>0.001){ lastInput=clock; } return out; }
let testMove=null;
// ---------------- state ----------------
let descent=false, bioN=1, DS=null; // GD-7 THE REMAINDER (Endless Descent)
let clock=0, simTime=0, state='title', acc=0, hitstop=0, trauma=0, floorN=1, runSeed=+(Q.get('seed')||((Math.random()*1e6)|0));
let inSafe=false, depth=1, FR={...floorRow(1)}, matDrops=[], props=[], caches=[], turretsOn=[], zaps=[], nearStation=null, shopStock=null, shopRerolls=0;
let hazards=[];
let scene=null, L=null, W=null, flow=new Float32Array(N*N), flowT=0, enemies=[], loot=[], projs=[], bombs=[], rings=[], crates=[], fxList=[], torchLights=[], floorTimer=900, stairsOpen=false, boss=null;
const stats={kills:0,dmg:0,time:0,crates:0,floorsCleared:0,bleedTicks:0,fireHits:0,chainHits:0,matsGot:0,propsBroken:0,cachesFound:0};
const H={x:0,z:0,px:0,pz:0,vx:0,vz:0,rot:0,prot:0,y:0,hp:100,maxHp:100,en:100,maxEn:100,lvl:1,xp:0,pts:0,str:0,dex:0,con:0,st:'free',combo:0,atkT:0,hitDone:false,dodgeT:0,dodgeCD:0,dx:0,dz:0,iframe:0,hurtT:0,bombCD:0,potions:3,potCD:0,heal:0,
  weapon:{name:'Trusty Saw-Pipe',kind:'weapon',rarity:'common',val:12,lvl:1}, armor:{name:'Hazard Vest',kind:'armor',rarity:'common',val:6}, trinket:null, bag:[], gold:0, god:false, mats:{scrap:0,bone:0,cloth:0,gear:0,core:0}, bombs:3, bombMax:3, potMax:3, turrets:0, upg:{}, wick:cleanWick(null), stash:[], buffs:{}, buffsActive:{}, lean:0, angV:0, speed:0, anim:0, ph:0, rollA:0, lastHitT:-9, comboCount:0, perfect:false, aimX:0, aimZ:1 };
const mv={x:0,z:0,m:0};
// persistent actors
const heroM=C.makeHero(); const heroSrc=new Map(); heroM.group.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color) heroSrc.set(o,o.material.color.getHex()); }); Cel.upgrade('hero',heroM); const heroRoot=new THREE.Group(), rollPivot=new THREE.Group(); rollPivot.position.y=0.95; heroM.group.position.y=-0.95; rollPivot.add(heroM.group); heroRoot.add(rollPivot);
const lamp=new THREE.PointLight(0xffb066,7,8,1.6); heroM.lamp.add(lamp); const key=new THREE.PointLight(0xffd2a0,1.4,6,1.6); key.position.set(0.4,2.6,1.4); heroRoot.add(key);
heroM.lamp.traverse(o=>{ if(o.isPointLight) o.intensity=0.2; if(o.isSprite){ o.material.opacity=0.22; o.scale.multiplyScalar(0.5); } if(o.isMesh&&o.material.isMeshBasicMaterial) o.material.color.multiplyScalar(0.45); });
const LAMP0={d:lamp.distance,i:lamp.intensity};
heroM.group.scale.multiplyScalar(1.1); Cel.finish('hero',heroM.group,(t)=>heroM.update(t,1/60,1,1)); heroM.trailPts=[0.85,1.42];
let heroF=null, heroPal=0, heroPalM=0;
const hero=new Proxy(heroM,{get:(t,k)=>HERO_ACT[k],set:(t,k,v)=>{ HERO_ACT[k]=v; return true; }});
let HERO_ACT=heroM;
const swingTrail=new SwingTrail(); const _tA=new THREE.Vector3(), _tB=new THREE.Vector3(); let _trailAcc=0;
const pet=C.makeCompanion(); Cel.upgrade('wick',pet); const petL=new THREE.PointLight(0x6ff0ff,3,4,1.8); petL.position.set(0,0.9,-0.5); pet.group.add(petL);
pet.group.scale.multiplyScalar(1.1); Cel.finish('wick',pet.group,(t)=>pet.update(t,1/60,1));
const P={x:0,z:0,px:0,pz:0,vx:0,vz:0,rot:0,prot:0,st:'follow',t:0,cd:2,target:null,speed:0};
const drone=C.makeDrone(); drone.group.scale.multiplyScalar(0.72);
const trail=[]; // hero breadcrumbs for Wick
// ---------------- helpers ----------------
const solid=(i,j)=>i<0||j<0||i>=N||j>=N||L.grid[j*N+i]!==1;
function collide(e,r){ e.wnx=0; e.wnz=0; for(let it=0;it<2;it++){ const x0=Math.floor(e.x-r), x1=Math.floor(e.x+r), z0=Math.floor(e.z-r), z1=Math.floor(e.z+r);
  for(let j=z0;j<=z1;j++) for(let i=x0;i<=x1;i++){ if(!solid(i,j)) continue; const cx=clamp(e.x,i,i+1), cz=clamp(e.z,j,j+1); let dx=e.x-cx, dz=e.z-cz; const d2=dx*dx+dz*dz; if(d2>=r*r) continue;
    let nx,nz,pen; if(d2>1e-10){ const d=Math.sqrt(d2); nx=dx/d; nz=dz/d; pen=r-d; } else { const a=e.x-i, b=i+1-e.x, c=e.z-j, dd=j+1-e.z; const m=Math.min(a,b,c,dd); nx=m===a?-1:m===b?1:0; nz=m===c?-1:m===dd?1:0; pen=m+r; }
    e.x+=nx*pen; e.z+=nz*pen; e.wnx+=nx; e.wnz+=nz; const vn=e.vx*nx+e.vz*nz; if(vn<0){ e.vx-=vn*nx; e.vz-=vn*nz; } } } }
function cellFree(x,z){ return !solid(Math.floor(x),Math.floor(z)); }
function inRoom(r,x,z,m=0){ return x>r.x-m&&x<r.x+r.w+m&&z>r.z-m&&z<r.z+r.h+m; }
const tmpV=new THREE.Vector3(), tmpV2=new THREE.Vector3();
function addShake(k){ trauma=Math.min(1,trauma+k); }
// ---------------- HUD: host, toast, achievements, numbers, labels ----------------
// The on-screen Host box was removed from the HUD (Steven's request). host() stays as a silent no-op so callers keep working.
function host(ev,force){}
function hostToast(k){} // Dec 15: Host floor lines never show in gameplay any more; they live in skippable cutscene cards (hostCard)
function hostCard(k,kicker,title,after){ if(!CUT_OK||!Cutscene.enabled||state!=='play'){ after&&after(); return false; } const F=FLOORHOST[bioN]; if(!F||!F[k]||!F[k].length){ after&&after(); return false; } const a=F[k]; const qi=(Math.random()*a.length)|0; playCut('card',after,false,{card:{k:kicker,t:title,s:'THE HOST',q:a[qi]},ms:4200}); return true; }
function hostCardVoiceKey(k,qi){ const b2=String(Math.max(1,Math.min(15,bioN))).padStart(2,'0'); if(k==='boss') return (bioN===1?'boss_01':'boss_'+b2); if(k==='dead') return 'dead_'+b2; return 'floor_'+b2; }
function updateHost(dt){}
// top-left stack: notification, then toast, then streak - each sits under whatever is showing above it (measured, so a tall notification never overlaps the toast)
let _tlk='';
function layoutTL(){ const ah=$('achv'), t=el.toast, st=el.streak; if(!t) return; const top0=ah?ah.getBoundingClientRect().top:10;
  const ahOn=!!(ah&&ah.classList.contains('show')&&getComputedStyle(ah).visibility!=='hidden');
  const tOn=parseFloat(t.style.opacity||'0')>0.05; const stOn=!!(st&&st.classList.contains('show'));
  const key=[ahOn,tOn,stOn,Math.round(ah?ah.getBoundingClientRect().bottom:0),t.offsetHeight,ah?ah.getBoundingClientRect().left|0:0].join('|'); if(key===_tlk) return; _tlk=key;
  let y=top0; if(ahOn){ y=ah.getBoundingClientRect().bottom+6; t.style.top=Math.round(y)+'px'; } else t.style.top='';
  if(tOn) y=t.getBoundingClientRect().bottom+6;
  if(st) st.style.top=(ahOn||tOn)?Math.round(y)+'px':''; }
let toastT=0; function toast(s,t=2.2){ const ah=$('achv'); if(ah&&ah.offsetHeight) document.documentElement.style.setProperty('--achv-h',ah.offsetHeight+'px'); el.toast.textContent=s; el.toast.style.opacity=1; toastT=t; }
const got=new Set(); let achT=0; const achQ=[];
function achieve(id){ if(got.has(id)) return; got.add(id); achQ.push(ACH[id]); if(id==='combo'||id==='dodge') aud(2); if(id==='crate') aud(1); if(id==='floor2') aud(3); if(id==='clutch') H.potions++; if(id==='bomb2') spawnCrate(H.x+1.5,H.z+1.5,'rare'); if(id==='kills25') spawnCrate(H.x+1.5,H.z+1.5,'epic'); if(id==='firstKill') spawnCrate(H.x-1.4,H.z+1.2,'common'); }
function updateAch(dt){ if(achT>0){ achT-=dt; if(achT<=0) el.achv.classList.remove('show'); } else if(achQ.length){ const a=achQ.shift(); el.aName.textContent=a.name; el.aDesc.textContent=a.desc; el.aRew.innerHTML='Reward: <b>'+a.rew+'</b>'; el.achv.classList.add('show'); achT=4.5; Audio.play('cheer'); } }
const NUMS=[]; for(let i=0;i<40;i++){ const d=document.createElement('div'); d.className='dmg'; d.style.display='none'; el.labels.appendChild(d); NUMS.push({el:d,t:9,x:0,y:0,z:0,vx:0}); }
let numI=0; function dmgNum(x,y,z,v,cls){ const n=NUMS[numI++%NUMS.length]; n.x=x; n.y=y; n.z=z; n.t=0; n.vx=(Math.random()-0.5)*0.8; n.el.textContent=v; n.el.className='dmg '+(cls||''); n.el.style.display='block'; }
const LBL=[]; for(let i=0;i<14;i++){ const d=document.createElement('div'); d.className='lbl'; d.style.display='none'; el.labels.appendChild(d); LBL.push(d); }
const stairLbl=document.createElement('div'); stairLbl.className='lbl exit'; el.labels.appendChild(stairLbl);
const bossLbl=null;
function project(x,y,z){ tmpV.set(x,y,z).project(camera); return tmpV.z<1&&Math.abs(tmpV.x)<1.1&&Math.abs(tmpV.y)<1.1; }
function updateLabels(dt){ const w=innerWidth,h=innerHeight;
  for(const n of NUMS){ if(n.t>=1.0){ if(n.el.style.display!=='none') n.el.style.display='none'; continue; } n.t+=dt; const y=n.y+n.t*1.6-n.t*n.t*0.9; if(project(n.x+n.vx*n.t,y,n.z)){ n.el.style.transform='translate3d('+((tmpV.x*0.5+0.5)*w|0)+'px,'+((-tmpV.y*0.5+0.5)*h|0)+'px,0) translate(-50%,-50%) scale('+(n.t<0.08?1.6-n.t*7:1)+')'; n.el.style.opacity=n.t>0.7?(1-n.t)/0.3:1; } else n.el.style.display='none'; }
  let k=0; for(const it of loot){ if(k>=LBL.length) break; if(it.dead) continue; const dx=it.x-H.x, dz=it.z-H.z; if(dx*dx+dz*dz>110) continue; if(!project(it.x,0.85,it.z)) continue; const d=LBL[k++]; if(d._t!==it.name){ d._t=it.name; d.textContent=it.name; d.className='lbl '+it.rarity; } d.style.display='block'; d.style.transform='translate3d('+((tmpV.x*0.5+0.5)*w|0)+'px,'+((-tmpV.y*0.5+0.5)*h|0)+'px,0) translate(-50%,-100%)'; }
  for(;k<LBL.length;k++) if(LBL[k].style.display!=='none') LBL[k].style.display='none';
  if(W&&!(TOUCH&&boss&&boss.active&&!stairsOpen)&&project(W.stairLabel.pos.x,W.stairLabel.pos.y,W.stairLabel.pos.z)){ const txt=inSafe?(descent?'DESCEND ▼ DEPTH ':'DESCEND ▼ FLOOR ')+depth:stairsOpen?((!descent&&floorN>=LAST_FLOOR)?'STAIRWELL ▼ END OF SEASON':'STAIRWELL ▼ SAFE HOUSE'):'STAIRWELL · SEALED BY '+(boss?$('boss-name').textContent:'THE WARDEN'); if(stairLbl._t!==txt){ stairLbl._t=txt; stairLbl.textContent=txt; } stairLbl.style.display='block'; { let lx=(tmpV.x*0.5+0.5)*w, ly=(-tmpV.y*0.5+0.5)*h; const hw=stairLbl.offsetWidth/2+6; let rx=w-hw; if(TOUCH&&(inSafe||(boss&&boss.active&&!stairsOpen))){ const bb=document.getElementById('tb-bomb'); if(bb){ const q=bb.getBoundingClientRect(); if(q.width&&ly>q.top-4&&ly-stairLbl.offsetHeight<q.bottom+4) rx=Math.min(rx,q.left-8-hw); } } lx=clamp(lx,hw,Math.max(hw,rx)); ly=Math.max(ly,stairLbl.offsetHeight+6); stairLbl.style.transform='translate3d('+(lx|0)+'px,'+(ly|0)+'px,0) translate(-50%,-100%)'; } } else stairLbl.style.display='none'; }
// audience
let audV=3, audIdle=0, sponsorReady=false; // audience value still drives gameplay logic silently (no on-screen meter)
function aud(k){ audV=Math.min(10,audV+k); audIdle=0; if(audV>=10&&!sponsorReady){ sponsorReady=true; } }
const hudCache={};
let promptPad=null;
function refreshPrompts(){ if(promptPad===padActive) return; promptPad=padActive; const kb=[...document.querySelectorAll('#bar .slot kbd')]; if(kb.length>=4){ kb[0].textContent=padActive?'A':'LMB'; kb[1].textContent=padActive?'X':'RMB'; kb[2].textContent=padActive?'B':'SPC'; kb[3].textContent=padActive?'Y':'E'; } const help=$('help'); if(help) help.textContent=padActive?'LEFT STICK MOVE · RIGHT STICK AIM · A ATTACK · B DODGE · X BOMB · Y POTION · SELECT STATS · START PAUSE':'WASD move · SHIFT walk · LMB/J attack · RMB/K bomb · SPACE dodge · E potion · L stats · I inventory · ESC pause · M mute'; }
function setT(node,key,v){ if(hudCache[key]!==v){ hudCache[key]=v; node.textContent=v; } }
function setS(node,key,prop,v){ if(hudCache[key]!==v){ hudCache[key]=v; node.style[prop]=v; } }
const xpNeed=l=>Math.round(80*Math.pow(l,1.45));
function updateHud(dt){
  const mmPins=[]; if(!inSafe){ for(const cc of caches) if(!cc.dead&&cc.scented) mmPins.push({x:cc.x,z:cc.z,color:'#8cf0ff'}); const ep=Ev.minimapPin(); if(ep) mmPins.push(ep); } Minimap.update(dt,H,!inSafe&&(state==='play'||state==='levelup')&&!document.body.classList.contains('cutscene'),mmPins);
  setS(el.hpLiq,'hp','height',(H.hp/H.maxHp*100).toFixed(1)+'%'); setT(el.hpNum,'hpn',Math.ceil(H.hp)+'');
  setT($('hp-max'),'hpmax','/'+H.maxHp);
  setS(el.mpLiq,'mp','height',(H.en/H.maxEn*100).toFixed(1)+'%'); setT(el.mpNum,'mpn',Math.floor(H.en)+'');
  setS(el.xpFill,'xp','width',(H.xp/xpNeed(H.lvl)*100).toFixed(1)+'%'); setT(el.xpTxt,'xpt',TOUCH?('LV '+H.lvl+' · '+H.xp+'/'+xpNeed(H.lvl)+(H.pts?' · '+H.pts+' PTS':'')):('LVL '+H.lvl+' · '+H.xp+' / '+xpNeed(H.lvl)+' XP'+(H.pts?' · '+H.pts+' PTS [L]':'')));  /* touch: short, no keyboard hint */
  const s=Math.max(0,Math.ceil(floorTimer)); setT(el.timer,'tm',inSafe?'NO CLOCK':String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')); setS(el.timer,'tmc','color',inSafe?'#9fe8d8':s<=120?(s%2?'#ff2a2a':'#ffd0a0'):'');
  setS(el.cdBomb,'cb','height',(H.bombCD>0?H.bombCD/1.2*100:H.bombs<=0?100:0).toFixed(0)+'%'); setT(el.bombN,'bn',H.bombs+''); setS(el.cdDodge,'cdd','height',(Math.max(0,H.dodgeCD)/T.dodgeCD*100).toFixed(0)+'%'); setS(el.cdPot,'cp','height',(H.potCD/1*100).toFixed(0)+'%'); setT(el.potN,'pn',H.potions+'');
  if(boss&&boss.active&&!boss.dead){ setS(el.boss,'bb','display','block'); setS(el.bossFill,'bf','width',(boss.hp/boss.max*100).toFixed(1)+'%'); } else setS(el.boss,'bb','display','none');
  if(toastT>0){ toastT-=dt; if(toastT<=0) el.toast.style.opacity=0; }
  if(descent&&DS){ const sc=dsScore(), st=D.runStats(DS.cur?DS.log.concat([{...DS.cur}]):DS.log); setS($('dsc'),'dscd','display','block'); setT($('dsc'),'dsct','SCORE '+fmtN(sc.total)+' · KILLS '+fmtN(st.kills)); } else setS($('dsc'),'dscd','display','none');
  layoutTL();
  if(tc){ setS(tcBomb,'tcb','height',el.cdBomb.style.height); setT(tcPot,'tcp',H.potions+''); setT(tcBombN,'tcbn',H.bombs+''); tc.setStats(H.pts); }
  refreshPrompts();
  updateMetaHud();
  postMat.uniforms.hurt.value=Math.max(H.hurtT*2.2,H.hp<H.maxHp*0.3?0.35+0.15*Math.sin(clock*5):0); }

// ---------------- floor construction ----------------
const decal=(color,op=0.8)=>{ const m=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); m.rotation.x=-PI/2; m.visible=false; m.renderOrder=2; return m; };
const ringGeo=new THREE.RingGeometry(0.9,1,48);
function makeTele(){ const g=new THREE.Group(); const ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xff2a14,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); ring.rotation.x=-PI/2; const disk=decal(0xff2010,0.26); disk.visible=true; g.add(ring,disk); g.visible=false; g.position.y=0.05; scene.add(g); return {g,ring,disk}; }
// GD-8: textures are always released with the scene (cheap to re-upload); materials (= shader programs) only when the next floor has a different theme, so same-theme restarts do not recompile. keep-flagged geometry/materials/textures are never touched.
let sceneKey=null; const thKeyOf=n=>{ const b=descent?D.bio(n):n; return (NEWF&&b>=3)?b:0; };
function disposeScene(s,full){ s.traverse(o=>{ const kp=o.userData&&o.userData.keep; if(o.geometry&&!kp) o.geometry.dispose(); if(o.isLight&&o.shadow&&o.dispose) o.dispose(); if(!kp&&o.material){ for(const m of (Array.isArray(o.material)?o.material:[o.material])){ if(!m||(m.userData&&m.userData.keep)) continue; for(const k in m){ const t=m[k]; if(t&&t.isTexture&&!(t.userData&&t.userData.keep)) t.dispose(); } if(full) m.dispose(); } } }); } // lights too: each build's shadow map is a GPU texture that otherwise stays allocated (GD-6: floor restarts)
let compileScene=null, shaderReady=true, compileGen=0; const heldScenes=[];
function releaseScene(s,full){ if(!s) return; if(compileScene===s){ heldScenes.push({s,full}); return; } disposeScene(s,full); }
function flushHeldScenes(){ if(compileScene) return; while(heldScenes.length){ const h=heldScenes.shift(); if(h.s!==scene) disposeScene(h.s,h.full); } }
const SPEC={ ghoul:{make:C.makeGhoul,hp:38,dmg:11,spd:3.1,r:0.45,xp:20,reach:3.4,wind:0.5,cd:1.6},
  skitter:{make:C.makeSkitter,hp:16,dmg:6,spd:5.0,r:0.5,xp:9,reach:1.9,wind:0.28,cd:1.0},
  brute:{make:C.makeBrute,hp:130,dmg:26,spd:1.9,r:0.85,xp:60,reach:2.9,wind:0.95,cd:2.2},
  acolyte:{make:B.makeAcolyte,as:'ghoul',hp:62,dmg:15,spd:2.7,r:0.5,xp:34,reach:3.2,wind:0.62,cd:1.8},
  slagger:{make:B.makeSlagger,as:'skitter',hp:44,dmg:13,spd:4.4,r:0.6,xp:30,reach:1.9,wind:0.32,cd:1.1},
  guard:{make:B.makeGuard,as:'ghoul',hp:95,dmg:22,spd:2.4,r:0.55,xp:48,reach:3.0,wind:0.8,cd:2.0},
  wretch:{make:B2.makeWretch,as:'ghoul',hp:78,dmg:18,spd:2.5,r:0.55,xp:40,reach:3.4,wind:0.66,cd:1.8},
  sentinel:{make:B2.makeSentinel,as:'ghoul',hp:125,dmg:25,spd:2.2,r:0.6,xp:58,reach:3.1,wind:0.85,cd:2.0},
  scribe:{make:B3.makeScribe,as:'ghoul',hp:90,dmg:20,spd:2.5,r:0.5,xp:46,reach:3.6,wind:0.66,cd:1.8},
  penitent:{make:B3.makePenitent,as:'ghoul',hp:110,dmg:24,spd:2.8,r:0.55,xp:52,reach:3.0,wind:0.6,cd:1.7},
  revenant:{make:B4.makeRevenant,as:'ghoul',hp:96,dmg:22,spd:2.7,r:0.5,xp:50,reach:3.2,wind:0.6,cd:1.7},
  automaton:{make:B4.makeAutomaton,as:'ghoul',hp:120,dmg:26,spd:2.9,r:0.55,xp:56,reach:3.0,wind:0.55,cd:1.6},
  mirrorling:{make:B5.makeMirrorling,as:'ghoul',hp:110,dmg:24,spd:3.4,r:0.45,xp:60,reach:2.8,wind:0.45,cd:1.4},
  conduit:{make:B5.makeConduit,as:'ghoul',hp:120,dmg:22,spd:2.6,r:0.5,xp:62,reach:2.6,wind:0.6,cd:2.2},
  oathbound:{make:B5.makeOathbound,as:'ghoul',hp:170,dmg:30,spd:2.4,r:0.55,xp:70,reach:3.0,wind:0.65,cd:1.8},
  reflection:{make:B5.makeReflection,as:'ghoul',hp:260,dmg:16,spd:3.0,r:0.6,xp:30,reach:3.0,wind:0.5,cd:2.4},
  gloammoth:{make:MN.makeGloamMoth,as:'skitter',hp:40,dmg:12,spd:4.2,r:0.4,xp:22,reach:2.6,wind:0.45,cd:2.6},
  thurible:{make:MN.makeThuribleImp,as:'ghoul',hp:55,dmg:10,spd:2.6,r:0.4,xp:26,reach:3.0,wind:0.6,cd:3.2},
  ossuarytick:{make:MN.makeOssuaryTick,as:'skitter',hp:48,dmg:14,spd:3.6,r:0.45,xp:24,reach:2.4,wind:0.4,cd:1.3},
  mite:{make:MN.makeOssuaryTick,as:'skitter',hp:16,dmg:7,spd:4.4,r:0.3,xp:6,reach:1.8,wind:0.35,cd:1.2},
  shacklehound:{make:MN.makeShackleHound,as:'ghoul',hp:70,dmg:16,spd:4.4,r:0.5,xp:34,reach:3.2,wind:0.45,cd:2.4},
  wisp:{make:B2.makeLensWisp,as:'skitter',hp:34,dmg:10,spd:5.4,r:0.45,xp:36,reach:2.0,wind:0.3,cd:0.9} };
// floor-by-floor minion plan: F1-2 Ticks, F3-5 Moths + Imps, F6-8 Hound pairs + Moths, F9-10 Imps + Hound packs, F11+ all four
function MINION_PLAN(n){ return n<=2?['ossuarytick']:n<=5?['gloammoth','thurible']:n<=8?['shacklehound','gloammoth']:n<=10?['thurible','shacklehound']:['ossuarytick','gloammoth','thurible','shacklehound']; }
const NEWMIN=new Set(['gloammoth','thurible','ossuarytick','mite','shacklehound','mirrorling','conduit','reflection']);
let smokes=[]; let bolts=[];
const WIND_MIN=0.45; // GD-8: no enemy telegraph is shorter than 0.45 s on any floor (skitters included); damage ramps are unchanged
function stripModelLights(o){ const ls=[]; o.group.traverse(c=>{ if(c.isLight) ls.push(c); }); ls.forEach(l=>{ if(l.parent) l.parent.remove(l); }); }
function spawnEnemy(type,x,z,f){ const S=SPEC[type]; const o=S.make(); if(type==='gloammoth') stripModelLights(o); /* moth glow uses a fixed scene pool so light count never changes */ Cel.upgrade(type==='skitter'?'skit':type,o); const root=new THREE.Group(); root.add(o.group); o.group.scale.multiplyScalar(1.1); Cel.finish(type==='skitter'?'skit':type,o.group,(t)=>o.update(t,1/60)); if(TOUCH&&type==='reflection'){ o._lod=phoneLOD(o.group,LODR); o._rm=bakeAll(o.group); } else if(TOUCH){ o._fl=flattenStatic(o.group,o,(t)=>o.update(t,1/60)); o._lod=phoneLOD(o.group,LODR); o._rm=rigidMerge(o.group,o); o._sk=skinMergeRigid(o.group,o,(t)=>o.update(t,1/60)); } else { o._rm=rigidMerge(o.group,o); }  /* phone multi-part enemies: flatten static joints, drop tiny specks, then pose-safe skin merge */ scene.add(root);
  const e={type:S.as||type,variant:type,o,root,x,z,px:x,pz:z,vx:0,vz:0,rot:Math.random()*TAU,prot:0,r:S.r,hp:S.hp*f.hp,max:S.hp*f.hp,dmg:S.dmg*f.dmg,spd:S.spd,xp:Math.round(S.xp*f.xp),S,st:'idle',t:Math.random()*2,cd:1+Math.random(),hx:x,hz:z,
    flank:(Math.random()<0.5?-1:1)*(0.9+Math.random()*0.6),atk:f.atk||1,wind:Math.max(WIND_MIN,S.wind*(f.atk||1)),ph:Math.random()*6,lean:0,flash:0,dieT:0,dead:false,hitOnce:false,ldx:0,ldz:1,tele:makeTele(),awake:false,animSpd:0};
  e.prot=e.rot; root.position.set(x,0,z); if(f.elite){ e.elite=true; e.hp*=2.2; e.max*=2.2; e.dmg*=1.35; e.xp*=2; o.group.scale.multiplyScalar(1.18); const au=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(0xffb030).multiplyScalar(2),transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); au.rotation.x=-PI/2; au.position.y=0.06; au.scale.setScalar(e.r*1.9); root.add(au); e.aura=au; }
  if(f.elite&&f.pw) Ep.init(e,f.pw);
  if(type==='mite'){ o.group.scale.multiplyScalar(0.55); e.mite=true; }
  if(type==='ossuarytick'){ e.st='buried'; e.burrow=0; }
  enemies.push(e); return e; }
function spawnCrate(x,z,rarity){ const g=M.makeCrate(RARITY[rarity]); g.scale.setScalar(rarity==='legendary'?1.05:0.85); g.position.set(x,0.45,z); scene.add(g); const c={x,z,rarity,g,hp:1,dead:false,bob:Math.random()*6}; crates.push(c); return c; }
function buildLevel(n){ if(PC) adaptIgnore(2200);
  Ep.reset(); Rn.reset(); Sk.reset(); takeFloorSnap(n);
  if(scene){ releaseScene(scene,sceneKey!==null&&thKeyOf(n)!==sceneKey); }
  streak=0; streakShown=-1; if(el.streak) el.streak.classList.remove('show');
  toastT=0; el.toast.style.opacity=0; el.toast.textContent=''; // a notice from the previous floor never carries over
  const bn=descent?D.bio(n):n; bioN=bn; floorN=n; const seed=runSeed+n*1013; L=genLayout(seed,bn); Minimap.init(); Minimap.reset(L); scene=new THREE.Scene(); sceneKey=thKeyOf(n); const TH=(NEWF&&bn>=3)?(bn>=21?THEMES7[Math.min(bn,25)]:bn>=16?THEMES6[Math.min(bn,20)]:bn>=13?THEMES5[Math.min(bn,15)]:bn>=11?THEMES4[Math.min(bn,12)]:bn>=9?THEMES3[Math.min(bn,10)]:bn>=6?THEMES2[bn]:THEMES[bn]):null; curTH=TH; scene.background=new THREE.Color(TH?TH.bg:0x030407); scene.fog=TH?new THREE.Fog(TH.fog[0],TH.fog[1],TH.fog[2]):new THREE.Fog(0x05070c,18,46);
  W=buildFloor(scene,L,TH); if(TH) buildStatues(scene,W,B.makeGuard,(root,o)=>Cel.finish('guard',root,(t)=>o.update(t,1/60))); if(TOUCH) W.lodHidden=phoneLODScene(scene,W,LODD); enemies=[]; smokes=[]; bolts=[]; loot=[]; projs=[]; bombs=[]; rings=[]; crates=[]; fxList=[]; boss=null; stairsOpen=false; hazards=[];
  scene.add(TH?new THREE.HemisphereLight(TH.hemi[0],TH.hemi[1],TH.hemi[2]):new THREE.HemisphereLight(0x3a4a7c,0x120b09,0.5));
  moon=new THREE.DirectionalLight(TH?TH.moon[0]:0xa9bbff,TH?TH.moon[1]:0.75); moon.castShadow=true; moon.shadow.mapSize.set(TOUCH?512:SHADOW_SIZE,TOUCH?512:SHADOW_SIZE); const sc=moon.shadow.camera; sc.left=-13; sc.right=13; sc.top=13; sc.bottom=-13; sc.near=1; sc.far=60; moon.shadow.bias=-0.00025; moon.shadow.normalBias=0.045; moon.shadow.radius=3; scene.add(moon,moon.target);
  torchLights=[]; for(let i=0;i<(TOUCH?3:5);i++){ const l=new THREE.PointLight(TH?TH.torchLight:0xffae78,0,11,1.7); scene.add(l); torchLights.push({l,src:null,k:0}); }
  stairL=new THREE.PointLight(0x5fe8d0,stairsOpen?12:4,9,1.8); stairL.position.set(L.pit.cx,-0.6,L.pit.cz); scene.add(stairL);
  flashL=new THREE.PointLight(0xffa040,0,9,1.5); scene.add(flashL);
  bossFill=new THREE.PointLight(0xff4a1a,0,12,1.4); scene.add(bossFill);
  mothLights=[]; if(PC) for(let i=0;i<4;i++){ const l=new THREE.PointLight(0xffa040,0,4,2); scene.add(l); mothLights.push(l); }
  W.stairFx.beamMat.color.set(stairsOpen?0x4fe0c8:0xc83018).multiplyScalar(0.22); W.stairFx.rune.color.set(stairsOpen?0x6ff5dc:0xff4020).multiplyScalar(2);
  scene.add(heroRoot,pet.group,drone.group);
  const sr=L.start; H.x=H.px=Math.floor(sr.cx)+0.5; H.z=H.pz=Math.floor(sr.cz)+0.5; H.vx=H.vz=0; H.rot=H.prot=PI*0.75; H.st='free';
  P.x=P.px=H.x-1; P.z=P.pz=H.z+1; P.vx=P.vz=0; trail.length=0;
  inSafe=false; nearStation=null; FR=frow(n); depth=n; H.buffsActive=H.buffs||{}; H.buffs={}; const f={hp:FR.hp,dmg:FR.dmg,xp:FR.xp,atk:FR.atk}; const R=rng(seed+5), RP=rng(seed+77); matDrops=[]; props=[]; caches=[]; turretsOn=[]; zaps=[];
  for(const r of W.spawns){ const pick=R(); const list=pick<0.35?['ghoul','ghoul',R()<0.5?'ghoul':null]:pick<0.6?['skitter','skitter','skitter',R()<0.6?'skitter':null]:pick<0.85?['brute','ghoul',R()<0.5?'ghoul':null]:['ghoul','skitter','skitter'];
    let lst=list.filter(Boolean); if(TH){ const v=TH.id==='reliquary'?'acolyte':TH.id==='foundry'?'slagger':TH.id==='bramble'?'wretch':TH.id==='frost'?'sentinel':TH.id==='observatory'?'wisp':TH.id==='archive'?'scribe':TH.id==='tithe'?'penitent':TH.id==='orchard'?'revenant':TH.id==='clock'?'automaton':TH.id==='mirror'?'mirrorling':TH.id==='storm'?'conduit':TH.id==='throne'?'oathbound':TH.id==='salt'?'acolyte':TH.id==='lacuna'?'scribe':TH.id==='almonry'?'guard':TH.id==='quietude'?'wisp':TH.id==='palinode'?'mirrorling':TH.id==='interregnum'?'oathbound':TH.id==='wake'?'revenant':TH.id==='keelgrave'?'sentinel':TH.id==='unlit'?'conduit':TH.id==='afterword'?'oathbound':'guard'; lst=lst.map(t=>t==='brute'?v:(t==='ghoul'&&R()<0.35)?v:(t==='skitter'&&TH.id==='foundry')?v:t); }  // foundry: slag crawlers replace the 107-part centipedes (phone draw-call budget) if(FR.pack<1){ lst=lst.filter((t,i)=>i===0||R()<FR.pack); } else if(R()<FR.pack-1) lst.push(R()<0.5?'skitter':'ghoul');
    if(MINION_PLAN(bn).length&&R()<0.45){ const P_=MINION_PLAN(bn); const t=P_[(R()*P_.length)|0]; lst.push(t); if(t==='shacklehound') lst.push(t); const nm=t==='shacklehound'?2:1; for(let q=0;q<nm;q++){ let j=lst.indexOf('skitter'); if(j<0&&lst.filter(u=>!NEWMIN.has(u)).length>2) j=lst.findIndex(u=>!NEWMIN.has(u)); if(j>=0) lst.splice(j,1); } }  // new minions (approved Dec 14) replace regulars (skitters first) so phone draw calls stay in budget
    let rpc=0; for(const t of lst){ f.elite=R()<FR.elite; f.pw=null; for(let k=0;k<20;k++){ const x=r.x+1.5+R()*(r.w-3), z=r.z+1.5+R()*(r.h-3); if(cellFree(x,z)&&cellFree(x+0.6,z)&&cellFree(x-0.6,z)&&cellFree(x,z+0.6)&&cellFree(x,z-0.6)){ if(f.elite&&n>=2&&!NEWMIN.has(t)&&rpc<roomCap(n)&&!inRoom(L.start,x,z,0)&&Math.hypot(x-L.pit.cx,z-L.pit.cz)>=8){ f.pw=pickPowers(n,bn,RP); if(f.pw) rpc++; } spawnEnemy(t,x,z,f); break; } } } f.pw=null;
    spawnProps(r,R); }
  f.elite=false; placeCaches(R); Wk.resetFloor(); Ev.spawn(n,descent,R);
  for(const c of W.crates) spawnCrate(c.x,c.z,c.rarity);
  spawnBoss(bn);
  if(descent) dsBegin(n);
  floorTimer=FR.timer+(H.buffsActive.oil?120:0); flowT=0; computeFlow();
  const ftitle=(bn===1?'The Ossuary Antechamber':bn===2?'The Drowned Cellars':TH?TH.title:'The Lower Dark');
  if(descent){ const th=n>LAST_FLOOR?D.threat(n,floorRow):0; setT(el.floorN,'fn','DEPTH '+n); setT(el.floorSub,'fs',ftitle+(TOUCH?' · C'+D.cycleOf(n)+(th>1.004?' · ×'+th.toFixed(1):''):' · cycle '+D.cycleOf(n)+(th>1.004?' · threat ×'+th.toFixed(1):''))); }
  else { setT(el.floorN,'fn','FLOOR '+n+modeTag()); setT(el.floorSub,'fs',ftitle+' · stairwell seals at zero'); }
  
  if(FLOORHOST[bn]&&(!descent||n<=LAST_FLOOR)) setTimeout(()=>{ if(floorN===n&&!inSafe&&state==='play') hostCard('start',descent?'DEPTH '+n+' · CYCLE '+D.cycleOf(n):'FLOOR '+n,ftitle.toUpperCase()); },700);
  // narrator: every floor 1-15 and every Remainder depth gets a spoken floor intro (audio only, no HUD box)
  clearTimeout(floorSayT); floorSayN=n; floorSayT=setTimeout(()=>{ if(floorSayN!==n||floorN!==n||inSafe) return; if(state!=='play'&&state!=='cutscene'&&state!=='pause') return; const rem=descent&&n>LAST_FLOOR; Voice.say(rem?'rem_'+(((n-(LAST_FLOOR+1))%4)+1):'floor_'+String(Math.max(1,Math.min(LAST_FLOOR,bn))).padStart(2,'0'),'high'); if(state==='pause') holdNarrator(); },FLOORHOST[bn]&&(!descent||n<=LAST_FLOOR)&&CUT_OK&&Cutscene.enabled?1100:700);
  warmScene(); prewarmCombat();
  window.__sceneTris=undefined; }
let moon,stairL,flashL,bossFill,curTH=null, floorSayT=0, floorSayN=0, mothLights=[];
// ---------------- boss ----------------
function spawnBoss(n){ const TH=curTH; const V=n>1; let o,sc,hp,nm,fill=null,vr=V; const bn=TH?(n===3?'cantor':n===4?'smelter':n===5?'king':n===6?'briar':n===7?'rime':n===8?'astro':n===9?'archivist':n===10?'prelate':n===11?'gardener':n===12?'horologist':n===13?'vanity':n===14?'conductor':n===15?'remnant':n===16?'psalmist':n===17?'cartographer':n===18?'almoner':n===19?'quietus':n===20?'palinodist':n===21?'regent':n===22?'keening':n===23?'keelwright':n===24?'lamplighter':'colophon'):'warden';
  if(TH){ o=n===3?B.makeCantor():n===4?B.makeSmelter():n===5?B.makeKing():n===6?B2.makeBriar():n===7?B2.makeRimefang():n===8?B2.makeAstronomer():n===9?B3.makeArchivist():n===10?B3.makePrelate():n===11?B4.makeGardener():n===12?B4.makeHorologist():n===13?B5.makeVanity():n===14?B5.makeConductor():n===15?B5.makeSovereign():n===16?B6.makePsalmist():n===17?B6.makeCartographer():n===18?B6.makeAlmoner():n===19?B6.makeQuietus():n===20?B6.makePalinodist():n===21?B7.makeRegent():n===22?B7.makeKeening():n===23?B7.makeKeelwright():n===24?B7.makeLamplighter():B7.makeColophon(); sc=n===3?0.4:n===4?0.44:n===5?0.42:n===6?0.35:n===7?0.37:n===8?0.31:n===9?0.36:n===10?0.34:n===11?0.48:n===12?0.47:n===13?0.56:n===14?0.58:n===15?0.6:n===23?0.56:n===25?0.62:0.58; hp=n===3?1700:n===4?2100:n===5?2600:n===6?2950:n===7?3300:n===8?3700:n===9?4100:n===10?4600:n===11?5000:n===12?5500:n===13?6000:n===14?6500:n===15?7600:n===16?8200:n===17?8800:n===18?9500:n===19?10200:n===20?11000:n===21?11800:n===22?12700:n===23?13600:n===24?14600:16500; nm=TH.boss.toUpperCase(); fill=TH.bossFill; vr=false; }
  else { o=C.makeBoss(); Cel.upgrade('warden',o); sc=V?0.46:0.42; hp=V?1400:800; nm=V?'THE DROWNED WARDEN':'THE WARDEN'; }
  if(descent&&floorN>LAST_FLOOR) hp=Math.max(hp,D.BOSS_BASE_MIN);
  hp=Math.round(hp*(FR.boss||1)); const root=new THREE.Group(); o.group.scale.setScalar(sc); root.add(o.group); root.scale.setScalar(1.1); Cel.finish(bn,root,(t)=>o.update(t,1/60)); scene.add(root);
  const x=L.pit.cx-L.pit.dir*4.2, z=L.pit.cz; root.position.set(x,0,z);
  boss={o,root,x,z,px:x,pz:z,vx:0,vz:0,rot:-L.pit.dir*PI/2,prot:0,r:1.3,hp,max:hp,variant:vr,sc,st:'dormant',t:0,pattern:0,active:false,dead:false,dieT:0,flash:0,waves:0,phase2:false,tele:makeTele(),lean:0,ph:0,kind:bn};
  boss.rot=Math.atan2(-L.pit.dir,0); boss.prot=boss.rot; boss.tele.disk.material.opacity=0.14; boss.tele.ring.material.opacity=0.75;
  bossFill.color.set(fill!==null?fill:(V?0x3fb8ff:0xff4a1a)); $('boss-name').textContent=nm; }
// ---------------- projectiles, rings, fx ----------------
const fxGeo=new THREE.SphereGeometry(1,10,8); fxGeo.userData.keep=true;
const fuseGeo=new THREE.SphereGeometry(0.06,6,4); fuseGeo.userData.keep=true;
const ringMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff3a10).multiplyScalar(2.5),transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}); ringMat.userData.keep=true;
ringGeo.userData.keep=true;
function prepRingMat(m){ m.userData.gapN=0; m.userData.gaps=[0,0,0,0]; m.userData.gw=0; m.customProgramCacheKey=()=>'remnant-gap-ring';
  m.onBeforeCompile=(shader)=>{ shader.uniforms.uGapN={value:m.userData.gapN|0}; shader.uniforms.uGaps={value:m.userData.gaps}; shader.uniforms.uGw={value:m.userData.gw||0}; m.userData.shader=shader;
    shader.vertexShader='varying vec2 vRingP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRingP=position.xy;');
    shader.fragmentShader='varying vec2 vRingP;\nuniform int uGapN;\nuniform float uGaps[4];\nuniform float uGw;\n'+shader.fragmentShader.replace('#include <dithering_fragment>','if(uGapN>0){ float ang=atan(vRingP.y,vRingP.x); for(int i=0;i<4;i++){ if(i<uGapN){ float d=abs(ang-uGaps[i]); d=min(d,6.28318530718-d); if(d<uGw) discard; } } }\n#include <dithering_fragment>'); };
  return m; }
function setRingGaps(m,gaps,w){ const n=gaps?Math.min(4,gaps.length):0; m.userData.gapN=n; m.userData.gw=w||0; for(let i=0;i<4;i++) m.userData.gaps[i]=gaps&&i<n?gaps[i]:0; const sh=m.userData.shader; if(sh){ sh.uniforms.uGapN.value=n; sh.uniforms.uGw.value=w||0; for(let i=0;i<4;i++) sh.uniforms.uGaps.value[i]=m.userData.gaps[i]; } }
const orbGeo=new THREE.IcosahedronGeometry(0.26,1); orbGeo.userData.keep=true;
const orbMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff6a20).multiplyScalar(3)}), orbMatB=new THREE.MeshBasicMaterial({color:new THREE.Color(0x30d8ff).multiplyScalar(3)}); const orbCore=new THREE.MeshBasicMaterial({color:new THREE.Color(0xffe0a0).multiplyScalar(4)});
function fireOrb(x,z,dx,dz,spd,dmg){ let p=projs.find(q=>q.dead); if(!p){ const m=new THREE.Mesh(orbGeo,orbMat); const c=new THREE.Mesh(orbGeo,orbCore); c.scale.setScalar(0.5); m.add(c); scene.add(m); p={m}; projs.push(p); }
  p.m.material=boss&&boss.variant?orbMatB:orbMat; Object.assign(p,{x,z,px:x,pz:z,vx:dx*spd,vz:dz*spd,life:3.2,dmg,dead:false,smoke:false}); p.m.visible=true; }
function shockRing(x,z,dmg,speed=7,max=11){ let r=rings.find(q=>q.done); if(!r){ const m=new THREE.Mesh(ringGeo,prepRingMat(ringMat.clone())); m.rotation.x=-PI/2; scene.add(m); r={m}; rings.push(r); } if(r.m.geometry!==ringGeo) r.m.geometry=ringGeo; setRingGaps(r.m.material,null,0); r.m.position.set(x,0.12,z); r.m.visible=true; r.m.material.opacity=1; Object.assign(r,{x,z,R:0.5,speed,max,dmg,hit:false,done:false,gaps:null,gw:0}); return r; }
function burst(x,y,z,color,size,life){ let f=fxList.find(q=>q.dead&&q.color===color); if(!f){ const m=new THREE.Mesh(fxGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(2.5),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); scene.add(m); f={m,color}; fxList.push(f); }
  f.dead=false; f.t=0; f.life=life; f.size=size; f.m.position.set(x,y,z); f.m.visible=true; }
const bombGeo=new THREE.SphereGeometry(0.18,10,8); bombGeo.userData.keep=true;
const bombMat=M.std(0x2a2a2a,{metalness:0.5,roughness:0.4}); bombMat.userData.keep=true;
const fuseMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xffb030).multiplyScalar(4)}); fuseMat.userData.keep=true;
function throwBomb(tx,tz,quiet){ let b=bombs.find(q=>q.dead); if(!b){ const m=new THREE.Mesh(bombGeo,bombMat); const fuse=new THREE.Mesh(fuseGeo,fuseMat); fuse.position.y=0.2; m.add(fuse); b={m}; bombs.push(b); } if(b.m.parent!==scene) scene.add(b.m); b.m.visible=true;
  Object.assign(b,{sx:H.x,sz:H.z,tx,tz,t:0,dur:0.55,dead:false}); if(!quiet) Audio.play('throw'); }
// ---------------- loot ----------------
const RMUL={common:1,rare:1.3,epic:1.65,legendary:2.1};
function rollRarity(bias=0){ const o=FR.odds, w=[o[0],o[1]*(1+bias*3),o[2]*(1+bias*5),o[3]*(1+bias*7)]; let s=w[0]+w[1]+w[2]+w[3], r=Math.random()*s; const n=['common','rare','epic','legendary']; for(let i=0;i<4;i++){ r-=w[i]; if(r<=0) return n[i]; } return 'common'; }
function dropLoot(x,z,bias=0,forceKind){ const rar=rollRarity(bias); const r=Math.random(); const kind=forceKind||(r<0.12?'potion':r<0.42?'gold':r<0.66?'weapon':r<0.86?'armor':'trinket'); const R=Math.random;
  let it; if(kind==='potion') it={kind,name:'Suspicious Red Tonic',rarity:'common'}; else if(kind==='gold'){ const v=Math.round((5+R()*20)*FR.gold); it={kind,name:v+' Gold',rarity:'common',val:v}; }
  else it=makeGear(kind,rar);
  const g=M.lootItem(kind==='weapon'?'sword':kind==='armor'?'gauntlet':kind==='trinket'?'ring':kind==='potion'?'potion':'ring'); if(kind==='gold'){ g.scale.setScalar(0.8); }
  const a=Math.random()*TAU; it.x=x+Math.cos(a)*0.6; it.z=z+Math.sin(a)*0.6; for(let k=0;k<6&&!cellFree(it.x,it.z);k++){ it.x=(it.x+x)/2; it.z=(it.z+z)/2; }
  g.position.set(it.x,0,it.z); scene.add(g); it.g=g; it.t=0; it.dead=false;
  const col=RARITY[it.rarity], h=it.rarity==='legendary'?6:it.rarity==='epic'?5:it.rarity==='rare'?4:2.2;
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.14,h,8,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(0.34),map:TEX.beam,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); beam.position.set(it.x,h/2,it.z); scene.add(beam); it.beam=beam;
  loot.push(it); return it; }
function pickup(it){ it.dead=true; scene.remove(it.g); scene.remove(it.beam); it.beam.geometry.dispose();
  if(it.kind==='gold'){ if(H.buffsActive.teeth) it.val=Math.round(it.val*1.5); { const gr=affSum('greed'); it.val=Math.round(it.val*(1+gr/100)*streakMul()*Rn.goldMul()*Ev.goldMul()); } H.gold+=it.val; Audio.play('gold'); Rumble.play('pickup'); toast('+'+it.val+' GOLD',1.2); return; }
  if(it.kind==='potion'){ if(H.potions>=H.potMax){ const g=10; H.gold+=g; toast('POUCH FULL · +'+g+' GOLD',1.2); Audio.play('gold'); return; } H.potions++; Audio.play('pickup'); Rumble.play('pickup'); toast('+1 POTION',1.2); return; }
  Audio.play('pickup'); const slot=it.kind; const cur=H[slot]; H.bag.push(it);
  const ci=cleanItem(it); H.bag.pop(); if(!cur||gearScore(ci)>gearScore(cur)){ if(cur) stow(cur); H[slot]=ci; toast('EQUIPPED: '+itemLabel(ci).toUpperCase()+' ('+statTxt(ci)+')',2.6); recalc(); }
  else if(stow(ci)) toast(it.name+' — stowed. Sell it at the safe house.',2.2); else { const g=sellValue(ci); H.gold+=g; toast('Bag full — a sponsor bought '+it.name+' for '+g+' gold.',2.4); } }
function recalc(){ const old=H.maxHp; H.maxHp=Math.round((100+H.con*12+(H.lvl-1)*6+affSum('vigor'))*(1+0.03*bossesLogged())*Sk.hpMul()); H.hp=Math.min(H.maxHp,H.hp+Math.max(0,H.maxHp-old)); }
const critCh=()=>0.05+H.dex*0.01+(H.trinket?H.trinket.val/100:0)+affSum('crit')/100;
// ---------------- combat ----------------
function damageEnemy(e,amt,dirx,dirz,kb,crit,src){ if(e.dead||e.ghost) return; if(e.tb) amt*=0.5; if(e.shell&&(src==='hit'||src==='combo2')) Ep.reflect(e,amt); if(e.variant==='oathbound'&&src!=='trap'){ const hx=H.x-e.x, hz=H.z-e.z, hd=Math.hypot(hx,hz)||1; if((Math.sin(e.rot)*hx+Math.cos(e.rot)*hz)/hd>0.35){ amt*=0.25; kb*=0.2; e.blocks=(e.blocks||0)+1; if(!e.blockT||clock-e.blockT>0.35){ e.blockT=clock; burst(e.x+hx/hd*0.5,1.0,e.z+hz/hd*0.5,0xffd080,0.6,0.2); } } }  /* Oathbound: tower shield turns frontal blows */ if(src!=='trap'){ if(e!==boss) amt*=bestDmg(e); const fu=affSum('fury'); if(fu) amt*=1+fu/100; const le=affSum('leech'); if(le&&H.hp>0) H.hp=Math.min(H.maxHp,H.hp+amt*le/100); } amt*=Rn.dmgMul(e,src)*Sk.dmgMul(e,src)*Ev.dmgMul(); e.hp-=amt; stats.dmg+=amt; Rn.afterDmg(e,amt,src); e.flash=1; dmgNum(e.x,e===boss?3.2:e.type==='brute'?2.6:e.type==='skitter'?1.0:1.9,e.z,Math.round(amt)+(crit?'!':''),crit?'crit':'');
  const heavy=e===boss||e.type==='brute'; const k=heavy?(e===boss?0.04:0.25):1; e.vx+=dirx*kb*k; e.vz+=dirz*kb*k;
  if(!heavy&&e.st!=='strike'&&src!=='dot'){ e.st='hurt'; e.t=0.22; e.tele.g.visible=false; }
  e.awake=true; if(e===boss&&!boss.active) activateBoss();
  if(e.hp<=0) killEnemy(e,src); }
function killEnemy(e,src){ if(e.kid){ e.dead=true; e.st='die'; e.dieT=0; e.tele.g.visible=false; Audio.play('death'); return; } if(e!==boss) logKill(e.elite?'elite':(NEWMIN.has(e.variant)&&e.variant!=='mite'?e.variant:e.variant==='mite'?'ossuarytick':e.type)); e.dead=true; e.st='die'; e.dieT=0; e.tele.g.visible=false; if(e.pw){ Ep.onDeath(e); Rn.eliteReward(e); } Rn.onKill(e,src); Sk.onKill(e,src); stats.kills++; if(descent) dsKill(e); Audio.play('death');
  if(e===boss){ bossDeath(); return; }
  if(e.variant==='ossuarytick'&&!e.mite){ for(const sd of [-1,1]){ let mx=e.x+sd*0.6, mz=e.z+0.3; if(!cellFree(mx,mz)){ mx=e.x; mz=e.z; } if(cellFree(mx,mz)){ const m=spawnEnemy('mite',mx,mz,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp,atk:FR.atk}); m.awake=true; m.st='chase'; } } }
  streak++; gainXP(Math.round(e.xp*streakMul())); updateStreak(); aud(e.type==='brute'?1.0:0.5); if(!got.has('firstKill')){ achieve('firstKill'); host('firstKill',true); } else if(Math.random()<0.15) host('kill');
  if(src==='combo2'){ achieve('combo'); if(Math.random()<0.4) host('combo'); aud(0.4); }
  if(stats.kills>=25) achieve('kills25');
  const chance=e.type==='brute'?1:e.type==='ghoul'?0.45:0.25; if(Math.random()<chance||e.elite) dropLoot(e.x,e.z,(e.type==='brute'?0.2:0)+(e.elite?0.25:0));
  if(Math.random()<FR.drop||e.elite||e.type==='brute') dropMat(e.x,e.z,rollMat(e.elite?0.5:0),e.elite?2:1); }
// Kill streak: every 5 kills without taking damage adds +10% gold/XP (max x2.0). Shown small in the top left.
let streak=0, streakShown=-1;
const streakMul=()=>1+Math.min(10,Math.floor(streak/5))*0.1;
function updateStreak(){ const e=el.streak; if(!e) return; const show=streak>=5&&!inSafe; const k=show?streak:0; if(k===streakShown) return; streakShown=k; if(!show){ e.classList.remove('show'); return; } e.innerHTML='STREAK <b>'+streak+'</b> · ×'+streakMul().toFixed(1); e.classList.add('show'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
function breakStreak(){ if(streak>=5){ dmgNum(H.x,2.4,H.z,'STREAK LOST','style'); } streak=0; updateStreak(); }
function gainXP(v){ H.xp+=v; while(H.xp>=xpNeed(H.lvl)){ H.xp-=xpNeed(H.lvl); H.lvl++; H.pts+=3; H.sp=(H.sp|0)+1; recalc(); H.hp=H.maxHp; Audio.play('levelup'); Rumble.play('levelup'); host('levelUp',true); achieve('level'); burst(H.x,1,H.z,0xffd070,2.2,0.5); pendingLevel=true; } }
let pendingLevel=false;
function hurtHero(amt,fromx,fromz,kb=6){ if(H.god||H.iframe>0||H.hp<=0) return false; breakStreak(); const red=amt*100/(100+armorVal()*3)*(1-Math.min(40,affSum('ward'))/100)*Sk.hurtMul(fromx,fromz)*Wk.hurtMul(fromx,fromz); H.hp-=red; if(descent&&DS&&DS.cur) DS.cur.h++; H.hurtT=0.3; H.iframe=0.4; addShake(0.35); hitstop=Math.max(hitstop,0.04); Audio.play('hurt'); Rumble.play('hurt'); Wk.onHeroHurt(); if(H.hp>0&&H.hp<H.maxHp*0.25) Rumble.play('lowhp',clock);
  const dx=H.x-fromx, dz=H.z-fromz, d=Math.hypot(dx,dz)||1; H.vx+=dx/d*kb; H.vz+=dz/d*kb; dmgNum(H.x,2.2,H.z,Math.round(red),'hero'); audIdle=0; audV=Math.max(0,audV-0.4);
  if(H.hp<H.maxHp*0.3&&clock-lowHpT>20){ lowHpT=clock; host('lowHealth',true); Voice.sayAny(['lowhp_1','lowhp_2'],'ambient'); }
  if(H.hp<=0&&!Sk.saveLethal()){ H.hp=0; die('death'); } return true; }
let lowHpT=-99;
let bossVidPlayed=false;
function activateBoss(){ if(boss.active||bossScenePending) return; if(boss.kind==='warden'&&CUT_OK&&Cutscene.enabled&&!bossSceneShown[boss.variant?'d':'w']&&state==='play'){ bossSceneShown[boss.variant?'d':'w']=1; bossScenePending=true; const b=boss; playCut(b.variant?'drowned_warden':'warden',(why)=>{ bossScenePending=false; bossVidPlayed=(why!=='skip'); if(boss===b) activateBoss(); }); return; } boss.active=true; boss.st='intro'; boss.t=1.4; Audio.play('roar'); Rumble.play('boss'); host('bossIntro',true); if(!(boss.kind==='warden'&&bossVidPlayed)) Voice.say(bossVoiceKey('boss'),'high'); bossVidPlayed=false; addShake(0.5); if(boss.kind!=='warden'&&(!descent||floorN<=15)) hostCard('boss','BOSS',$('boss-name').textContent,null); }
function bossDeath(){ Sk.earn(1); META.maxFloor=Math.max(META.maxFloor|0,floorN); applyUpgrades(); logKill('b:'+(boss.kind==='warden'&&boss.variant?'wardenV':boss.kind),$('boss-name').textContent); flushMeta(); recalc(); boss.dieT=0; addShake(1); hitstop=0.25; gainXP(boss.kind==='cantor'?900:boss.kind==='smelter'?1100:boss.kind==='king'?1400:boss.kind==='briar'?1600:boss.kind==='rime'?1800:boss.kind==='astro'?2100:boss.kind==='archivist'?2400:boss.kind==='prelate'?2800:boss.kind==='gardener'?3200:boss.kind==='horologist'?3600:boss.kind==='vanity'?4000:boss.kind==='conductor'?4400:boss.kind==='remnant'?5200:boss.variant?700:400); aud(4); achieve('boss'); host('bossDead',true); Voice.say(bossVoiceKey('dead'),'high'); if(boss.arc){ boss.arc.visible=false; boss.line.visible=false; } if(boss.kind==='remnant'){ addShake(2.2); hitstop=0.5; const bx={x:boss.x,z:boss.z}; for(let i=0;i<14;i++){ const an=i/14*Math.PI*2; setTimeout(()=>{ if(state==='play') burst(bx.x+Math.cos(an)*1.6,1+Math.random()*2.2,bx.z+Math.sin(an)*1.6,i%2?0xffc070:0xff5a2a,0.6,0.9); },i*70); } setTimeout(()=>toast('THE THRONE IS EMPTY · SEASON COMPLETE',3.6),600); } /* finale moment */ boss.dashing=false; stairsOpen=true; Audio.sting('clear'); boss.tele.g.visible=false;
  { const dd=descent?depth:depth; setTimeout(()=>{ if(state!=='title') Rn.bossReward(dd); },2600); }
  { const tk=TROPHY[boss.kind]?boss.kind:'warden'; H.trophies=H.trophies||{}; H.trophies[tk]=(H.trophies[tk]||0)+1; setTimeout(()=>toast('TROPHY: '+TROPHY[tk].name.toUpperCase()+' — bring it to Ossian Fell',3),1200); dmgNum(boss.x,3.6,boss.z,'TROPHY','crit'); }
  dropLoot(boss.x,boss.z,0.5,'weapon'); dropLoot(boss.x+1,boss.z,0.35); dropLoot(boss.x-1,boss.z,0.35,'potion');
  W.stairFx.beamMat.color.set(0x4fe0c8).multiplyScalar(0.22); W.stairFx.rune.color.set(0x6ff5dc).multiplyScalar(2); stairL.color.set(0x5fe8d0); stairL.intensity=12; toast('THE STAIRWELL IS OPEN',3); }

// ---------------- flow field (enemy pathing) ----------------
function computeFlow(){ const i=Math.floor(H.x), j=Math.floor(H.z); if(!solid(i,j)) bfs(L.grid,i,j,flow); }
const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function flowDir(e,out){ const i=Math.floor(e.x), j=Math.floor(e.z); const here=flow[j*N+i]; let best=here, bx=0, bz=0;
  for(const [a,b] of NB){ const ni=i+a, nj=j+b; if(solid(ni,nj)) continue; if(a&&b&&(solid(i+a,j)||solid(i,j+b))) continue; const v=flow[nj*N+ni]+(a&&b?0.41:0); if(v<best){ best=v; bx=a; bz=b; } }
  if(bx===0&&bz===0){ out[0]=H.x-e.x; out[1]=H.z-e.z; } else { out[0]=(i+bx+0.5)-e.x; out[1]=(j+bz+0.5)-e.z; } const m=Math.hypot(out[0],out[1])||1; out[0]/=m; out[1]/=m; return here; }
const fd=[0,0];
// ---------------- simulation step ----------------
function savePrev(){ H.px=H.x; H.pz=H.z; H.prot=H.rot; P.px=P.x; P.pz=P.z; P.prot=P.rot; for(const e of enemies){ e.px=e.x; e.pz=e.z; e.prot=e.rot; } if(boss){ boss.px=boss.x; boss.pz=boss.z; boss.prot=boss.rot; } for(const p of projs){ p.px=p.x; p.pz=p.z; } }
function faceToward(cur,target,rate,dt){ const d=wrapA(target-cur); return cur+d*(1-Math.exp(-rate*dt)); }
function aimDir(){ // returns world dir for attacks/bombs
  if(pad.rx||pad.ry){ const fx=-Math.sin(cam.yaw), fz=-Math.cos(cam.yaw), rx=Math.cos(cam.yaw), rz=-Math.sin(cam.yaw); const x=pad.rx, y=-pad.ry; H.aimX=rx*x+fx*y; H.aimZ=rz*x+fz*y; return true; }
  if(!padActive&&clock-mouse.lastMove<4&&mouseWorld.ok){ const dx=mouseWorld.x-H.x, dz=mouseWorld.z-H.z, m=Math.hypot(dx,dz); if(m>0.2){ H.aimX=dx/m; H.aimZ=dz/m; return true; } }
  // aim assist: nearest enemy within 3.5m in a 50° cone of facing/move
  let fx=Math.sin(H.rot), fz=Math.cos(H.rot); if(mv.m>0.1){ fx=mv.x/mv.m; fz=mv.z/mv.m; } let best=null, bs=1e9;
  for(const e of enemies){ if(e.dead) continue; const dx=e.x-H.x, dz=e.z-H.z, d=Math.hypot(dx,dz); if(d>3.6) continue; const dot=(dx*fx+dz*fz)/(d||1); if(dot<0.6) continue; const s=d*(2-dot); if(s<bs){ bs=s; best=e; } }
  if(boss&&boss.active&&!boss.dead){ const dx=boss.x-H.x, dz=boss.z-H.z, d=Math.hypot(dx,dz); if(d<4.5) best=boss; }
  if(best){ const dx=best.x-H.x, dz=best.z-H.z, d=Math.hypot(dx,dz)||1; H.aimX=dx/d; H.aimZ=dz/d; } else { H.aimX=fx; H.aimZ=fz; } return !!best; }
let _safeX=0,_safeZ=0;
// GD-10 elite powers (src/epow.js): context handed to the module
const SHARD={name:'Rune Shard',color:0xb48cff,css:'#b48cff'};
const Ep=createEpow({ H, TOUCH, Audio, labels:el.labels, scene:()=>scene, enemies:()=>enemies, boss:()=>boss,
  solid:(x,z)=>solid(x,z), cellFree:(x,z)=>cellFree(x,z), collide:(o,r)=>collide(o,r), hurtHero:(a,x,z,k)=>hurtHero(a,x,z,k), hitHeroOrPerfect:(a,x,z,k)=>hitHeroOrPerfect(a,x,z,k), perfectDodge:()=>perfectDodge(),
  damageEnemy:(e,a,dx,dz,kb,c,src)=>damageEnemy(e,a,dx,dz,kb,c,src), burst:(x,y,z,c,r,t)=>burst(x,y,z,c,r,t), addShake:(v)=>addShake(v), dmgNum:(x,y,z,v,c)=>dmgNum(x,y,z,v,c), boltFx:(x,z)=>boltFx(x,z), faceToward:(a,b,c,d)=>faceToward(a,b,c,d),
  kidCount:()=>enemies.filter(q=>q.kid&&!q.dead).length,
  spawnKid:(x,z)=>{ const k=spawnEnemy('skitter',x,z,{hp:FR.hp*0.4,dmg:FR.dmg*0.7,xp:0,atk:FR.atk}); k.kid=true; k.awake=true; k.st='chase'; k.o.group.scale.multiplyScalar(0.75); k.r*=0.8; return k; },
  dropShard:(x,z,n)=>{ n+=Rn.shardBonus(); for(let i=0;i<n;i++) dropMat(x,z,'shard',1); },
  epKill:(ids)=>{ for(const id of ids) META.best['ep:'+id]=Math.min(1e6,bestN('ep:'+id)+1); metaDirty=true; },
  epSeen:(id)=>{ if(!bestN('eps:'+id)){ META.best['eps:'+id]=1; metaDirty=true; toast('ELITE POWER — '+EP[id].n.toUpperCase()+': '+EP[id].eff,3.2); } },
  project:(x,y,z)=>{ tmpV.set(x,y,z).project(camera); return (tmpV.z<1&&Math.abs(tmpV.x)<1.1&&Math.abs(tmpV.y)<1.1)?[(tmpV.x*0.5+0.5)*innerWidth,(-tmpV.y*0.5+0.5)*innerHeight]:null; } });
// GD-10 weapon runes (src/runes.js)
const Rn=createRunes({ H, Audio, scene:()=>scene, enemies:()=>enemies, boss:()=>boss, cellFree:(x,z)=>cellFree(x,z), damageEnemy:(e,a,dx,dz,kb,c,src)=>damageEnemy(e,a,dx,dz,kb,c,src), burst:(x,y,z,c,r,t)=>burst(x,y,z,c,r,t), addShake:(v)=>addShake(v), dmgNum:(x,y,z,v,c)=>dmgNum(x,y,z,v,c), toast:(m,t)=>toast(m,t), explode:(x,z,m,e)=>explode(x,z,m,e), baseDmg:()=>effDmg(H.weapon)*(1+H.str*0.06) });
const Sk=createSkills({ H, Audio, scene:()=>scene, enemies:()=>enemies, boss:()=>boss, heroId:()=>heroSel.id, inSafe:()=>inSafe, damageEnemy:(e,a,dx,dz,kb,c,src)=>damageEnemy(e,a,dx,dz,kb,c,src), burst:(x,y,z,c,r,t)=>burst(x,y,z,c,r,t), addShake:(v)=>addShake(v), dmgNum:(x,y,z,v,c)=>dmgNum(x,y,z,v,c), toast:(m,t)=>toast(m,t), explode:(x,z,m,e)=>explode(x,z,m,e), baseDmg:()=>effDmg(H.weapon)*(1+H.str*0.06), ignite:(e,d,t)=>Rn.ignite(e,d,t,0), clearSlow:()=>Ep.clearSlow(), aim:()=>aimDir(), changed:()=>{ applyUpgrades(); recalc(); } });
const Wk=createWick({ H, P, pet, Audio, scene:()=>scene, enemies:()=>enemies, boss:()=>boss, caches:()=>caches, matDrops:()=>matDrops, loot:()=>loot, inSafe:()=>inSafe, clock:()=>clock, burst:(x,y,z,c,s,l)=>burst(x,y,z,c,s,l), dmgNum:(x,y,z,t,c)=>dmgNum(x,y,z,t,c), toast:(t,d)=>toast(t,d) });
const Ev=createEvents({ H, Audio, scene:()=>scene, W:()=>W, L:()=>L, inSafe:()=>inSafe, state:()=>state, floorN:()=>floorN, clock:()=>clock, cellFree:(x,z)=>cellFree(x,z), burst:(x,y,z,c,s,l)=>burst(x,y,z,c,s,l), dmgNum:(x,y,z,t,c)=>dmgNum(x,y,z,t,c), toast:(t,d)=>toast(t,d), dropLoot:(x,z,b,k)=>dropLoot(x,z,b,k), dropMat:(x,z,id)=>dropMat(x,z,id), rollMat:(b)=>rollMat(b), grantEventRune:()=>Rn.eventReward(), spawnEventEnemy:(t,x,z,el)=>spawnEnemy(t,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp,atk:FR.atk,elite:!!el,pw:el&&floorN>=2?pickPowers(floorN,bioN,Math.random):null}) });
const attackHeld=()=>!!(mouse.ldown||keys.has('KeyJ')||pad.btn[0]||pad.btn[7]||touchHold.attack);
function openSkills(){ state='skills'; Sk.openUI(); }
function closeSkills(){ Sk.closeUI(); if(state==='skills') state='play'; }
function openRunes(){ state='runes'; Rn.openUI(); }
function closeRunes(){ Rn.closeUI(); if(state==='runes') state='play'; }
function sim(dt){ if(Number.isFinite(H.x)&&Number.isFinite(H.z)){ _safeX=H.x; _safeZ=H.z; } else { H.x=H.px=_safeX; H.z=H.pz=_safeZ; H.vx=H.vz=0; } // guard: a zero-length push-out can never poison the camera
  simTime+=dt; if(hitstop>0){ hitstop-=dt; return; }
  stats.time+=dt; if(descent&&DS){ if(!inSafe&&DS.cur) DS.cur.ms+=dt*1000; if((H.god||debugOn)&&!(TEST&&Q.has('notaint'))) DS.taint=true; } if(!inSafe){ floorTimer-=dt; if(floorTimer<=120&&floorTimer+dt>120){ host('timer',true); Voice.sayAny(['timer_1','timer_2'],'ambient'); } if(floorTimer<=0){ floorTimer=0; die('sealed'); return; } }
  for(const k in act) if(act[k]>0) act[k]-=dt;
  moveInput(mv);
  // --- hero ---
  H.iframe-=dt; H.hurtT=Math.max(0,H.hurtT-dt); H.dodgeCD-=dt; H.bombCD=Math.max(0,H.bombCD-dt); H.potCD=Math.max(0,H.potCD-dt); if(H.bombs<H.bombMax){ H.en+=dt*9; if(H.en>=H.maxEn){ H.en=0; H.bombs++; } } else H.en=H.maxEn;
  if(H.heal>0){ const h=Math.min(H.heal,dt*H.maxHp*0.9); H.heal-=h; H.hp=Math.min(H.maxHp,H.hp+h); }
  if(!inSafe&&H.potCD<=0&&H.potions>0&&H.hp>0&&H.hp<H.maxHp){
    if(Rumble.cfg.autoHeal&&H.hp<H.maxHp*0.25){ act.potion=T.buffer; toast('AUTO-HEAL',1.2); }
    if(Rumble.cfg.healMode==='hold'){
      const holding=touchHold.potion||keys.has('KeyE')||keys.has('Digit4')||!!pad.btn[3];
      if(holding&&!potHoldUsed){ potHoldT+=dt; if(potHoldT>=0.4){ potHoldUsed=true; potHoldT=0; act.potion=T.buffer; } }
      else if(!holding){ potHoldT=0; potHoldUsed=false; }
    } else { potHoldT=0; }
  } else { potHoldT=0; }
  if(act.potion>0&&H.potCD<=0&&H.potions>0&&H.hp<H.maxHp&&!inSafe){ act.potion=0; H.potions--; H.potCD=1; H.heal+=Sk.potion(H.maxHp*0.45); Audio.play('pickup'); Rumble.play('pickup'); burst(H.x,1,H.z,0xff3030,1.2,0.35); if(H.hp<H.maxHp*0.2) achieve('clutch'); }
  if(act.bomb>0&&H.bombCD<=0&&H.bombs>0&&H.st!=='dodge'&&!inSafe){ act.bomb=0; aimDir(); let tx, tz; if(!padActive&&mouseWorld.ok&&clock-mouse.lastMove<4){ tx=mouseWorld.x; tz=mouseWorld.z; const dx=tx-H.x, dz=tz-H.z, d=Math.hypot(dx,dz); if(d>7){ tx=H.x+dx/d*7; tz=H.z+dz/d*7; } } else { tx=H.x+H.aimX*5.5; tz=H.z+H.aimZ*5.5; }
    H.bombs--; H.bombCD=1.2; throwBomb(tx,tz); H.rot=Math.atan2(tx-H.x,tz-H.z); }
  if(act.dodge>0&&H.dodgeCD<=0&&H.st!=='dodge'){ act.dodge=0; H.st='dodge'; H.dodgeT=0; H.dodgeCD=T.dodgeCD*Sk.rollCdMul(); H.perfect=false; Sk.onDodge(); if(mv.m>0.1){ H.dx=mv.x/mv.m; H.dz=mv.z/mv.m; } else { H.dx=Math.sin(H.rot); H.dz=Math.cos(H.rot); } Audio.play('dodge'); buzz(18); }
  if(act.attack>0&&!Sk.charging()&&(H.st==='free'||(H.st==='attack'&&H.combo<2&&H.atkT>=T.atkChain[H.combo]/atkSpd()))&&H.st!=='dodge'){ act.attack=0; const next=H.st==='attack'?H.combo+1:0; H.st='attack'; H.combo=next; H.atkT=0; H.hitDone=false; aimDir(); Audio.play('swing',next); }
  let tvx=0,tvz=0;
  if(H.st==='dodge'){ H.dodgeT+=dt; const u=H.dodgeT/T.dodgeT; const v0=T.dodgeDist*(1+T.dodgeExp)/T.dodgeT; const sp=v0*Math.pow(Math.max(0,1-u),T.dodgeExp); H.vx=H.dx*sp; H.vz=H.dz*sp; if(H.dodgeT>=T.iStart&&H.dodgeT<=T.iEnd+Sk.iExtra()) H.iframe=Math.max(H.iframe,0.0001); H.rot=faceToward(H.rot,Math.atan2(H.dx,H.dz),30,dt);
    if(u>=1){ H.st='recover'; H.dodgeT=0; } }
  else { const spd=mv.m<=0.55?T.walk*(mv.m/0.55):lerp(T.walk,T.run,(mv.m-0.55)/0.45); let scale=(slowT>0?0.55:1)*Ep.slowMul();
    if(H.st==='attack'){ scale=0.22; const dur=T.atkDur[H.combo]/atkSpd(); H.atkT+=dt; H.rot=faceToward(H.rot,Math.atan2(H.aimX,H.aimZ),T.attackTurnRate,dt);
      const hitAt=T.atkHit[H.combo]/atkSpd(); if(!H.hitDone&&H.atkT>=hitAt){ H.hitDone=true; doHit(H.combo); H.vx+=H.aimX*2.6; H.vz+=H.aimZ*2.6; }
      if(H.atkT>=dur){ H.st='free'; } }
    if(H.st==='recover'){ scale=0.5; H.dodgeT+=dt; if(H.dodgeT>=T.dodgeRecover) H.st='free'; }
    const m=mv.m>0.001?1/mv.m:0; tvx=mv.x*m*spd*scale; tvz=mv.z*m*spd*scale;
    { const wn=Math.hypot(H.wnx||0,H.wnz||0); if(wn>0.01){ const nx=H.wnx/wn, nz=H.wnz/wn, dn=tvx*nx+tvz*nz; if(dn<0){ const full=Math.hypot(tvx,tvz); let gx=tvx-dn*nx, gz=tvz-dn*nz; const gm=Math.hypot(gx,gz); if(gm>0.05){ const want=lerp(gm,full,T.glide); gx*=want/gm; gz*=want/gm; } tvx=gx; tvz=gz; } } }
    const tau=(tvx*tvx+tvz*tvz)>(H.vx*H.vx+H.vz*H.vz)?T.accelTau:T.decelTau; const k=damp(tau,dt); H.vx+=(tvx-H.vx)*k; H.vz+=(tvz-H.vz)*k;
    if(H.st==='free'&&mv.m>0.05){ const prev=H.rot; H.rot=faceToward(H.rot,Math.atan2(mv.x,mv.z),T.turnRate,dt); H.angV=lerp(H.angV,wrapA(H.rot-prev)/dt,damp(0.08,dt)); } else H.angV=lerp(H.angV,0,damp(0.08,dt)); }
  H.x+=H.vx*dt; H.z+=H.vz*dt; collide(H,0.38); H.speed=Math.hypot(H.vx,H.vz);
  // trail for Wick
  const lt=trail[trail.length-1]; if(!lt||Math.hypot(lt[0]-H.x,lt[1]-H.z)>0.3){ trail.push([H.x,H.z]); if(trail.length>80) trail.shift(); }
  // flow field refresh
  flowT-=dt; if(flowT<=0){ flowT=0.2; computeFlow(); }
  // --- enemies ---
  for(const e of enemies){ if(e.dead){ e.dieT+=dt; continue; } const ox=e.x, oz=e.z; simEnemy(e,dt); const sm=Sk.enemySlow(e); if(sm<1&&!e.dead){ e.x=ox+(e.x-ox)*sm; e.z=oz+(e.z-oz)*sm; } } Ep.tick(dt); Rn.tick(dt); Sk.sim(dt,attackHeld(),H.st!=='dodge'&&!inSafe&&state==='play');
  // separation
  for(let a=0;a<enemies.length;a++){ const A=enemies[a]; if(A.dead||!A.awake) continue; for(let b=a+1;b<enemies.length;b++){ const B=enemies[b]; if(B.dead) continue; const dx=B.x-A.x, dz=B.z-A.z, rr=A.r+B.r, d2=dx*dx+dz*dz; if(d2<rr*rr&&d2>1e-6){ const d=Math.sqrt(d2), p=(rr-d)*0.5; A.x-=dx/d*p; A.z-=dz/d*p; B.x+=dx/d*p; B.z+=dz/d*p; } } 
    const dx=H.x-A.x, dz=H.z-A.z, rr=A.r+0.38, d2=dx*dx+dz*dz; if(d2<rr*rr&&d2>1e-6&&H.st!=='dodge'){ const d=Math.sqrt(d2), p=(rr-d); H.x+=dx/d*p*0.6; H.z+=dz/d*p*0.6; A.x-=dx/d*p*0.4; A.z-=dz/d*p*0.4; } }
  if(boss) simBoss(dt); if(W&&W.traps&&(W.traps.length||W.themeId==='storm')) updateTraps(dt); updateSmokes(dt); updateBolts(dt); if(hazards.length) updateHazards(dt);
  // --- projectiles ---
  for(const p of projs){ if(p.dead) continue; p.x+=p.vx*dt; p.z+=p.vz*dt; p.life-=dt; if(p.life<=0||solid(Math.floor(p.x),Math.floor(p.z))){ p.dead=true; p.m.visible=false; if(p.smoke){ p.smoke=false; addSmoke(p.x,p.z,p.sdmg); } continue; }
    const dx=H.x-p.x, dz=H.z-p.z; if(dx*dx+dz*dz<0.55*0.55+0.3){ if(H.iframe>0&&H.st==='dodge') perfectDodge(); else if(hurtHero(p.dmg,p.x,p.z,3)||p.smoke){ p.dead=true; p.m.visible=false; if(p.smoke){ p.smoke=false; addSmoke(p.x,p.z,p.sdmg); } } } }
  for(const r of rings){ if(r.done) continue; r.R+=r.speed*dt; const d=Math.hypot(H.x-r.x,H.z-r.z); if(!r.hit&&Math.abs(d-r.R)<0.45&&!(r.gaps&&r.gaps.some(a=>angD(Math.atan2(-(H.z-r.z),H.x-r.x),a)<r.gw))){ if(H.iframe>0&&H.st==='dodge'){ perfectDodge(); r.hit=true; } else if(hurtHero(r.dmg,r.x,r.z,7)) r.hit=true; } if(r.R>r.max){ r.done=true; r.m.visible=false; } }
  // --- bombs ---
  for(const b of bombs){ if(b.dead) continue; b.t+=dt; if(b.t>=b.dur){ b.dead=true; b.m.visible=false; explode(b.tx,b.tz); } }
  // --- loot pickup + crates ---
  for(const it of loot){ if(it.dead) continue; it.t+=dt; const dx=it.x-H.x, dz=it.z-H.z; if(it.t>0.5&&dx*dx+dz*dz<1.1*1.1) pickup(it); }
  for(const c of crates){ if(c.dead) continue; const dx=c.x-H.x, dz=c.z-H.z; const d=Math.hypot(dx,dz); if(d<0.45+0.38){ H.x-=dx/d*(0.83-d); H.z-=dz/d*(0.83-d); } }
  simMeta(dt);
  // --- companion ---
  simPet(dt); Wk.update(dt); Ev.update(dt);
  // --- stairs / triggers ---
  const P2=L.pit; const nearX=clamp(H.x,P2.x0,P2.x1), nearZ=clamp(H.z,P2.z0,P2.z1), sd=Math.hypot(H.x-nearX,H.z-nearZ);
  if(sd<9&&!nearStairsSaid&&!inSafe){ nearStairsSaid=true; host('nearStairs',true); }
  if(boss&&!boss.active&&!boss.dead&&inRoom(L.stairs,H.x,H.z,-1)) activateBoss();
  if(sd<0.75){ if(stairsOpen) descend(); else if(clock-sealT>4){ sealT=clock; host('stairsSealed',true); toast('SEALED — DEFEAT '+($('boss-name').textContent||'THE BOSS'),2); } }
  // --- audience ---
  audIdle+=dt; if(audIdle>4) audV=Math.max(0,audV-dt*0.08); if(sponsorReady){ sponsorReady=false; audV=3; achieve('sponsor'); host('sponsor',true); Voice.sayAny(['sponsor_1','sponsor_2'],'ambient'); Audio.play('cheer'); const a=H.rot+PI*0.6; let sx=H.x+Math.sin(a)*1.8, sz=H.z+Math.cos(a)*1.8; if(!cellFree(sx,sz)){ sx=H.x; sz=H.z+0.01; } spawnCrate(sx,sz,Math.random()<0.4?'legendary':'epic').sponsor=true; }
  if(clock-lastInput>20&&!idleSaid&&!inSafe){ idleSaid=true; host('idle',true); achieve('idle'); } if(clock-lastInput<1) idleSaid=false;
}
let nearStairsSaid=false, sealT=-9, idleSaid=false;
const atkSpd=()=>(1+H.dex*0.03)*Sk.atkSpdMul();
function doHit(c){ const reach=T.atkReach[c]*Sk.reachMul()+((H.weapon.lvl||1)>=5&&c===2?1.3:0), arc=T.atkArc[c]; if((H.weapon.lvl||1)>=5&&c===2) burst(H.x,0.4,H.z,0xfff0c0,reach,0.22); let hits=0; const base=effDmg(H.weapon)*(1+H.str*0.06)*T.atkMul[c]*(H.buffsActive.courage?1.2:1)*Sk.meleeMul(); const wl=H.weapon.lvl||1; let chained=false; const emp=empowered;
  const tryHit=(e)=>{ const dx=e.x-H.x, dz=e.z-H.z, d=Math.hypot(dx,dz); if(d>reach+e.r) return; const ang=Math.acos(clamp((dx*H.aimX+dz*H.aimZ)/(d||1),-1,1)); if(ang>arc&&d>e.r+0.3) return;
    const crit=emp||Sk.forceCrit(e,c)||Math.random()<critCh(); const amt=base*(crit?1.8:1)*(emp?1.6:1)*rmul*(0.9+Math.random()*0.2); lastHit={amt,emp}; if(emp){ empowered=false; burst(e.x,1,e.z,0x9ff6ff,0.6,0.2); } damageEnemy(e,amt,dx/(d||1),dz/(d||1),T.atkKB[c],crit,c===2?'combo2':'hit'); Rn.onHit(e,amt,c,base); Sk.onHit(e,amt,c,base); hits++; if(SWING2) burst(e.x-dx/(d||1)*e.r*0.6,1.0,e.z-dz/(d||1)*e.r*0.6,0xfff4d8,c===2?0.75:0.5,0.09); weaponFx(e,base,wl,chained); if(wl>=10) chained=true; };
  const inArc=(e)=>{ const dx=e.x-H.x, dz=e.z-H.z, d=Math.hypot(dx,dz); if(d>reach+e.r) return false; const ang=Math.acos(clamp((dx*H.aimX+dz*H.aimZ)/(d||1),-1,1)); return !(ang>arc&&d>e.r+0.3); };
  let nT=0; for(const e of enemies) if(!e.dead&&!e.ghost&&inArc(e)) nT++; if(boss&&!boss.dead&&boss.active&&inArc(boss)) nT++; const rmul=nT?Rn.swingMul(c,nT):1;
  for(const e of enemies) if(!e.dead) tryHit(e); if(boss&&!boss.dead&&boss.active) tryHit(boss); Sk.onSwing(c,base);
  for(const cr of crates){ if(cr.dead) continue; const dx=cr.x-H.x, dz=cr.z-H.z, d=Math.hypot(dx,dz); if(d<reach+0.5) openCrate(cr); }
  for(const pr of props){ if(pr.dead) continue; const dx=pr.x-H.x, dz=pr.z-H.z, d=Math.hypot(dx,dz); if(d<reach+pr.r) breakProp(pr); }
  if(hits){ hitstop=Math.max(hitstop,T.atkStop[c]+(hits>2?0.02:0)); addShake(T.atkShake[c]); Audio.play(c===2?'heavy':'hit',1); Rumble.play(c===2?'finisher':'hit'); aud(0.12*hits+(c===2?0.3:0)); H.lastHitT=clock; } }
function openCrate(cr){ cr.dead=true; scene.remove(cr.g); stats.crates++; Audio.play('crate'); achieve('crate'); if(Math.random()<0.5||cr.sponsor) host('crate'); burst(cr.x,0.6,cr.z,RARITY[cr.rarity],1.2,0.3);
  const n={common:1,rare:2,epic:3,legendary:4}[cr.rarity]; const bias={common:0,rare:0.15,epic:0.3,legendary:0.45}[cr.rarity]; for(let i=0;i<n;i++) dropLoot(cr.x,cr.z,bias,i===0&&cr.rarity!=='common'?(Math.random()<0.5?'weapon':'armor'):undefined); }
function explode(x,z,mul=1,echo=false){ const BR=Sk.bombRad(); Audio.play('bomb'); Rumble.play('bomb'); addShake(0.5); hitstop=Math.max(hitstop,0.05); burst(x,0.6,z,0xffa040,2.8*BR,0.4); flashL.position.set(x,1.5,z); flashL.intensity=40; let kills=0;
  const dmg=45*(1+H.str*0.06)*(1+0.15*(depth-1))*mul*Sk.bombMul(); if(echo){ burst(x,1.4,z,0xffd890,2.2,0.3); Audio.play('levelup'); } const hitE=e=>{ const dx=e.x-x, dz=e.z-z, d=Math.hypot(dx,dz); if(d<2.8*BR+e.r){ const was=e.dead; damageEnemy(e,dmg*(1-d/(4*BR)),dx/(d||1),dz/(d||1),8,false,'bomb'); if(!was&&e.dead) kills++; } };
  for(const e of enemies) if(!e.dead) hitE(e); if(boss&&!boss.dead) hitE(boss); for(const cr of crates) if(!cr.dead&&Math.hypot(cr.x-x,cr.z-z)<2.8*BR) openCrate(cr); for(const pr of props) if(!pr.dead&&Math.hypot(pr.x-x,pr.z-z)<2.8*BR) breakProp(pr);
  if(kills>=2){ achieve('bomb2'); aud(0.3*kills); } Rn.onExplode(x,z,echo); Sk.onExplode(x,z,echo,mul); }
// Perfect dodge: rolling through an attack within the first ~0.22 s of the roll (i.e. a late roll) = brief slow-mo + an empowered next hit.
let slowMo=0, empowered=false, perfectN=0, lastHit=null;
function perfectDodge(){ if(H.perfect) return; H.perfect=true; aud(0.8); achieve('dodge'); if(Math.random()<0.3) host('dodge');
  if(H.st==='dodge'&&H.dodgeT<=0.22+Sk.pdExtra()){ perfectN++; slowMo=0.55; empowered=true; Rn.onPerfect(); Sk.onPerfect(); dmgNum(H.x,2.5,H.z,'PERFECT!','crit'); burst(H.x,1,H.z,0x9ff6ff,0.7,0.25); addShake(0.2); Audio.play('levelup'); Rumble.play('perfect'); toast('PERFECT DODGE — next hit empowered',1.6); document.body.classList.add('slowmo'); setTimeout(()=>document.body.classList.remove('slowmo'),550); }
  else dmgNum(H.x,2.3,H.z,'DODGE!','style'); }
function simEnemy(e,dt){ if(e.fearT>0){ e.fearT-=dt; if(e.tele&&e.tele.g) e.tele.g.visible=false; const fx=e.x-H.x, fz=e.z-H.z, fd2=Math.hypot(fx,fz)||1; const spd=(e.S?e.S.spd:3)*1.15; e.vx=fx/fd2*spd; e.vz=fz/fd2*spd; e.x+=e.vx*dt; e.z+=e.vz*dt; collide(e,e.r*0.8); e.rot=faceToward(e.rot,Math.atan2(e.vx,e.vz),10,dt); e.flash=Math.max(0,e.flash-dt*6); return; } if(e.pw&&e.awake&&Ep.sim(e,dt)) return; if(NEWMIN.has(e.variant)&&e.st!=='hurt'){ if(simMinion(e,dt)) return; } const S=e.S; const dx=H.x-e.x, dz=H.z-e.z, d=Math.hypot(dx,dz); const pd=flow[Math.floor(e.z)*N+Math.floor(e.x)];
  if(!e.awake){ if(pd<11&&d<12) { e.awake=true; e.st='chase'; } }
  e.t-=dt; e.cd-=dt; let tvx=0,tvz=0, face=null;
  switch(e.st){
    case 'idle': // patrol around home
      if(e.t<=0){ e.t=2+Math.random()*3; const a=Math.random()*TAU; e.tx=e.hx+Math.cos(a)*2; e.tz=e.hz+Math.sin(a)*2; if(!cellFree(e.tx,e.tz)){ e.tx=e.hx; e.tz=e.hz; } }
      if(e.tx!==undefined){ const ex=e.tx-e.x, ez=e.tz-e.z, ed=Math.hypot(ex,ez); if(ed>0.3){ tvx=ex/ed*S.spd*0.35; tvz=ez/ed*S.spd*0.35; } }
      if(e.awake) e.st='chase'; break;
    case 'chase': {
      if(pd>22){ e.st='idle'; e.awake=false; break; }
      flowDir(e,fd); let mx=fd[0], mz=fd[1];
      if(e.type==='skitter'&&d>2.4&&d<9){ const a=Math.atan2(dx,dz)+e.flank*clamp((d-2)/5,0,1); const tx=H.x-Math.sin(a)*1.8, tz=H.z-Math.cos(a)*1.8; const ex=tx-e.x, ez=tz-e.z, ed=Math.hypot(ex,ez)||1; if(cellFree(tx,tz)&&pd<d*1.6){ mx=ex/ed; mz=ez/ed; } }
      tvx=mx*S.spd; tvz=mz*S.spd; face=Math.atan2(mx,mz);
      if(d<S.reach&&e.cd<=0&&pd<S.reach+2){ e.st='wind'; e.t=e.wind; e.ldx=dx/(d||1); e.ldz=dz/(d||1); e.hitOnce=false; if(e.type==='brute') Audio.play('telegraph'); e.tele.g.visible=true; }
      break; }
    case 'wind': { const u=1-e.t/e.wind; if(e.type!=='brute'||u<0.6){ e.ldx=lerp(e.ldx,dx/(d||1),damp(0.1,dt)); e.ldz=lerp(e.ldz,dz/(d||1),damp(0.1,dt)); } face=Math.atan2(e.ldx,e.ldz);
      const tg=e.tele; if(e.type==='brute'){ tg.g.position.set(e.x+e.ldx*1.4,0.05,e.z+e.ldz*1.4); tg.g.scale.setScalar(2.4); tg.disk.scale.setScalar(u); }
      else { const reach=e.type==='ghoul'?2.6:1.2; tg.g.position.set(e.x+e.ldx*reach,0.05,e.z+e.ldz*reach); tg.g.scale.setScalar(e.type==='ghoul'?0.9:0.6); tg.disk.scale.setScalar(u); }
      if(e.t<=0){ e.st='strike'; e.t=e.type==='ghoul'?0.26:e.type==='skitter'?0.14:0.12; if(e.type==='brute') bruteSlam(e); } break; }
    case 'strike': { face=Math.atan2(e.ldx,e.ldz); if(e.type!=='brute'){ const sp=e.type==='ghoul'?10:8.5; e.vx=e.ldx*sp; e.vz=e.ldz*sp; tvx=e.vx; tvz=e.vz;
        if(!e.hitOnce&&d<e.r+0.38+0.35){ e.hitOnce=true; if(H.iframe>0&&H.st==='dodge') perfectDodge(); else hurtHero(e.dmg,e.x,e.z,e.type==='ghoul'?6:3); } }
      if(e.t<=0){ e.st='recover'; e.t=e.type==='brute'?1.0:e.type==='ghoul'?0.55:0.4; e.tele.g.visible=false; } break; }
    case 'recover': if(e.t<=0){ e.st='chase'; e.cd=S.cd*e.atk*(0.8+Math.random()*0.4); } break;
    case 'hurt': if(e.t<=0) e.st='chase'; break; }
  const k=damp(e.st==='hurt'?0.14:0.09,dt); if(e.st!=='strike'||e.type==='brute'){ e.vx+=(tvx-e.vx)*k; e.vz+=(tvz-e.vz)*k; }
  e.x+=e.vx*dt; e.z+=e.vz*dt; collide(e,e.r*0.8);
  if(face!==null) e.rot=faceToward(e.rot,face,e.st==='wind'?14:9,dt); else if(Math.hypot(e.vx,e.vz)>0.3) e.rot=faceToward(e.rot,Math.atan2(e.vx,e.vz),6,dt);
  e.flash=Math.max(0,e.flash-dt*6); }
// ---- new minion behaviours ----
function minionMove(e,tvx,tvz,dt,face){ const k=damp(0.09,dt); e.vx+=(tvx-e.vx)*k; e.vz+=(tvz-e.vz)*k; e.x+=e.vx*dt; e.z+=e.vz*dt; collide(e,e.r*0.8); if(face!==null&&face!==undefined) e.rot=faceToward(e.rot,face,9,dt); }
function hitHeroOrPerfect(dmg,x,z,kb){ if(H.iframe>0&&H.st==='dodge'){ perfectDodge(); return; } hurtHero(dmg,x,z,kb); }
function simMinion(e,dt){ const S=e.S, v=e.variant; const dx=H.x-e.x, dz=H.z-e.z, d=Math.hypot(dx,dz)||0.001; const pd=flow[Math.floor(e.z)*N+Math.floor(e.x)];
  e.t-=dt; e.cd-=dt; const ux=dx/d, uz=dz/d, faceH=Math.atan2(dx,dz);
  if(!e.awake){ if(pd<11&&d<12){ e.awake=true; if(e.st!=='buried') e.st='chase'; } }
  if(v==='ossuarytick'&&e.st==='buried'){ e.root.visible=false; e.tele.g.visible=false; if(e.awake&&d<6.5&&e.cd<=0){ e.st='emerge'; e.t=0.8; e.ex=H.x; e.ez=H.z; e.dustT=0; } return true; }
  if(v==='ossuarytick'&&e.st==='emerge'){ e.ex=lerp(e.ex,H.x,damp(0.05,dt)); e.ez=lerp(e.ez,H.z,damp(0.05,dt)); const tg=e.tele; tg.g.visible=true; tg.g.position.set(e.ex,0.05,e.ez); tg.g.scale.setScalar(1.3); tg.disk.scale.setScalar(1-e.t/0.8);
    if(e.t<=0){ e.st='chase'; e.root.visible=true; e.x=e.ex; e.z=e.ez; e.px=e.x; e.pz=e.z; tg.g.visible=false; burst(e.x,0.3,e.z,0xc8a878,1.4,0.3); Audio.play('telegraph'); if(Math.hypot(H.x-e.x,H.z-e.z)<1.1) hitHeroOrPerfect(e.dmg,e.x,e.z,6); e.cd=4; e.hop=0.35; }
    return true; }
  if(!e.awake){ minionMove(e,0,0,dt); return true; }
  let tvx=0,tvz=0,face=faceH;
  if(v==='gloammoth'){
    if(e.st==='wind'){ const tg=e.tele; tg.g.visible=true; tg.g.position.set(e.x+e.ldx*3,0.05,e.z+e.ldz*3); tg.g.rotation.y=-Math.atan2(e.ldz,e.ldx)+PI/2; tg.g.scale.set(0.5,1,6); face=Math.atan2(e.ldx,e.ldz);
      if(e.t<=0){ e.st='swoop'; e.t=0.42; e.hitOnce=false; tg.g.visible=false; tg.g.scale.set(1,1,1); tg.g.rotation.y=0; } minionMove(e,0,0,dt,face); return true; }
    if(e.st==='swoop'){ e.vx=e.ldx*13; e.vz=e.ldz*13; e.x+=e.vx*dt; e.z+=e.vz*dt; collide(e,e.r*0.8); if(!e.hitOnce&&d<e.r+0.75){ e.hitOnce=true; hitHeroOrPerfect(e.dmg,e.x,e.z,4); }
      if(e.t<=0){ e.st='chase'; e.cd=S.cd*(0.8+Math.random()*0.4); } return true; }
    // hover out of reach, circling
    const want=4.6, a=Math.atan2(e.x-H.x,e.z-H.z)+e.flank*0.35; const tx=H.x+Math.sin(a)*want, tz=H.z+Math.cos(a)*want; const ex=tx-e.x, ez=tz-e.z, ed=Math.hypot(ex,ez);
    if(ed>0.3&&cellFree(tx,tz)){ tvx=ex/ed*S.spd*0.8; tvz=ez/ed*S.spd*0.8; }
    if(e.cd<=0&&d<7.5&&d>1.5){ e.st='wind'; e.t=0.6; e.ldx=ux; e.ldz=uz; Audio.play('telegraph'); }
    minionMove(e,tvx,tvz,dt,face); return true; }
  if(v==='thurible'){
    if(e.st==='wind'){ if(e.t<=0){ e.st='chase'; e.cd=S.cd*(0.8+Math.random()*0.5); const sp=6.5, tt=Math.min(1.2,d/sp); fireOrb(e.x,e.z,(H.x+H.vx*tt*0.5-e.x)/d,(H.z+H.vz*tt*0.5-e.z)/d,sp,e.dmg); const p=projs.find(q=>!q.dead&&Math.abs(q.x-e.x)<0.01&&Math.abs(q.z-e.z)<0.01)||projs[projs.length-1]; p.smoke=true; p.sdmg=e.dmg*0.35; p.life=1.6; } minionMove(e,0,0,dt,face); return true; }
    if(d<4.2){ tvx=-ux*S.spd; tvz=-uz*S.spd; } else if(d>6.2){ flowDir(e,fd); tvx=fd[0]*S.spd; tvz=fd[1]*S.spd; } else { tvx=-uz*S.spd*0.45*e.flank; tvz=ux*S.spd*0.45*e.flank; }
    if(!cellFree(e.x+tvx*0.4,e.z+tvz*0.4)){ tvx*=-0.5; tvz*=-0.5; }
    if(e.cd<=0&&d<8&&d>2&&pd<14){ e.st='wind'; e.t=e.wind; }
    minionMove(e,tvx,tvz,dt,face); return true; }
  if(v==='shacklehound'){
    if(e.st==='wind'){ e.ldx=lerp(e.ldx,ux,damp(0.08,dt)); e.ldz=lerp(e.ldz,uz,damp(0.08,dt)); face=Math.atan2(e.ldx,e.ldz); const tg=e.tele; tg.g.visible=true; tg.g.position.set(e.x+e.ldx*1.3,0.05,e.z+e.ldz*1.3); tg.g.scale.setScalar(0.9); tg.disk.scale.setScalar(1-e.t/e.wind);
      if(e.t<=0){ e.st='strike'; e.t=0.22; e.hitOnce=false; } minionMove(e,0,0,dt,face); return true; }
    if(e.st==='strike'){ e.vx=e.ldx*11; e.vz=e.ldz*11; e.x+=e.vx*dt; e.z+=e.vz*dt; collide(e,e.r*0.8); if(!e.hitOnce&&d<e.r+0.75){ e.hitOnce=true; hitHeroOrPerfect(e.dmg,e.x,e.z,5); } if(e.t<=0){ e.st='chase'; e.cd=S.cd*(0.8+Math.random()*0.4); e.tele.g.visible=false; } return true; }
    // circle at the edge of reach; lunge the moment the hero swings at something else
    const R0=3.4, a=Math.atan2(e.x-H.x,e.z-H.z)+e.flank*0.5; const tx=H.x+Math.sin(a)*R0, tz=H.z+Math.cos(a)*R0; const ex=tx-e.x, ez=tz-e.z, ed=Math.hypot(ex,ez);
    if(d>6.5){ flowDir(e,fd); tvx=fd[0]*S.spd; tvz=fd[1]*S.spd; } else if(ed>0.25&&cellFree(tx,tz)){ tvx=ex/ed*S.spd*0.75; tvz=ez/ed*S.spd*0.75; }
    const swung=H.st==='attack'&&Math.hypot(H.x-e.x,H.z-e.z)>1.6;
    if(e.cd<=0&&d<4.6&&(swung||e.cd<-2.5)){ e.st='wind'; e.t=swung?WIND_MIN:e.wind; e.ldx=ux; e.ldz=uz; }
    minionMove(e,tvx,tvz,dt,face); return true; }
  if(v==='mirrorling'){
    if(e.st==='wind'){ face=Math.atan2(e.ldx,e.ldz); const tg=e.tele; tg.g.visible=true; tg.g.position.set(e.x+e.ldx*1.2,0.05,e.z+e.ldz*1.2); tg.g.scale.setScalar(0.85); tg.disk.scale.setScalar(1-e.t/Math.max(0.01,e.wt)); if(e.t<=0){ e.st='strike'; e.t=0.2; e.hitOnce=false; } minionMove(e,0,0,dt,face); return true; }
    if(e.st==='strike'){ e.vx=e.ldx*9; e.vz=e.ldz*9; e.x+=e.vx*dt; e.z+=e.vz*dt; collide(e,e.r*0.8); if(!e.hitOnce&&d<e.r+0.8){ e.hitOnce=true; hitHeroOrPerfect(e.dmg,e.x,e.z,4); } if(e.t<=0){ e.st='chase'; e.cd=S.cd*(0.8+Math.random()*0.4); e.tele.g.visible=false; } return true; }
    // mirror the hero: move with the reflected velocity (you step in, it steps in), stay at mid range
    tvx=-H.vx*0.95; tvz=-H.vz*0.95; if(d>5.5){ flowDir(e,fd); tvx=fd[0]*S.spd; tvz=fd[1]*S.spd; } else if(d<2.0){ tvx+=-ux*S.spd*0.6; tvz+=-uz*S.spd*0.6; }
    const l=Math.hypot(tvx,tvz); if(l>S.spd*1.3){ tvx*=S.spd*1.3/l; tvz*=S.spd*1.3/l; } if(!cellFree(e.x+tvx*0.4,e.z+tvz*0.4)){ tvx*=-0.4; tvz*=-0.4; }
    if(H.st==='dodge'&&!e.rolled&&d<6){ e.rolled=true; e.vx=-H.vx; e.vz=-H.vz; e.mirrored=(e.mirrored||0)+1; } if(H.st!=='dodge') e.rolled=false;
    const sw=H.st==='attack'&&d<3.6; if(e.cd<=0&&(sw||(d<3&&e.cd<-1.5))){ e.st='wind'; e.wt=sw?WIND_MIN:e.wind; e.t=e.wt; e.ldx=ux; e.ldz=uz; if(sw) e.mirrored=(e.mirrored||0)+1; }
    minionMove(e,tvx,tvz,dt,face); return true; }
  if(v==='conduit'){
    if(e.st==='wind'){ const tg=e.tele; if(e.t>0.35){ e.tx=H.x; e.tz=H.z; } tg.g.visible=true; tg.g.position.set(e.tx,0.05,e.tz); tg.g.scale.setScalar(1.25); tg.disk.scale.setScalar(1-e.t/0.9);
      if(e.t<=0){ e.st='chase'; e.cd=S.cd*(0.9+Math.random()*0.4); tg.g.visible=false; boltFx(e.tx,e.tz); if(Math.hypot(H.x-e.tx,H.z-e.tz)<1.25) hitHeroOrPerfect(e.dmg,e.tx,e.tz,3); } minionMove(e,0,0,dt,face); return true; }
    if(d>5){ flowDir(e,fd); tvx=fd[0]*S.spd; tvz=fd[1]*S.spd; } else if(d<3){ tvx=-ux*S.spd*0.7; tvz=-uz*S.spd*0.7; } else { tvx=-uz*S.spd*0.4*e.flank; tvz=ux*S.spd*0.4*e.flank; }
    if(!cellFree(e.x+tvx*0.4,e.z+tvz*0.4)){ tvx*=-0.5; tvz*=-0.5; }
    if(e.cd<=0&&d<6.5&&pd<14){ e.st='wind'; e.t=0.9; e.tx=H.x; e.tz=H.z; Audio.play('telegraph'); }
    minionMove(e,tvx,tvz,dt,face); return true; }
  if(v==='reflection'){
    if(e.st==='wind'){ if(e.t<=0){ e.st='chase'; e.cd=S.cd*(0.8+Math.random()*0.5); const a0=Math.atan2(dz,dx); for(const o of [-0.28,0,0.28]) fireOrb(e.x,e.z,Math.cos(a0+o),Math.sin(a0+o),7,e.dmg); } minionMove(e,0,0,dt,face); return true; }
    if(d<3.5){ tvx=-ux*S.spd; tvz=-uz*S.spd; } else if(d>6.5){ flowDir(e,fd); tvx=fd[0]*S.spd; tvz=fd[1]*S.spd; } else { tvx=-uz*S.spd*0.5*e.flank; tvz=ux*S.spd*0.5*e.flank; }
    if(!cellFree(e.x+tvx*0.4,e.z+tvz*0.4)){ tvx*=-0.5; tvz*=-0.5; }
    if(e.cd<=0&&d<9){ e.st='wind'; e.t=0.6; Audio.play('telegraph'); }
    minionMove(e,tvx,tvz,dt,face); return true; }
  // tick / mite on the surface: fast skitter-like chase
  return false; }
function boltFx(x,z){ let b=bolts.find(q=>q.t<=0); if(!b){ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.32,14,6,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xcfe8ff).multiplyScalar(2.2),transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); scene.add(m); b={m,t:0}; bolts.push(b); } b.t=0.28; b.m.position.set(x,7,z); b.m.visible=true; b.m.rotation.y=Math.random()*3; burst(x,0.4,z,0xbfe0ff,1.8,0.35); addShake(0.16); Audio.play('bomb'); }
function updateBolts(dt){ for(const b of bolts){ if(b.t<=0) continue; b.t-=dt; b.m.material.opacity=Math.max(0,b.t/0.28); const j=1+Math.random()*0.6; b.m.scale.set(j,1,j); if(b.t<=0) b.m.visible=false; } }
function updateSmokes(dt){ for(const s of smokes){ if(s.dead) continue; s.t-=dt; if(s.t<=0){ s.dead=true; s.g.visible=false; continue; } s.g.rotation.y+=dt*0.6; const dh=Math.hypot(H.x-s.x,H.z-s.z); if(dh<s.r){ slowT=Math.max(slowT,0.3); s.tick-=dt; if(s.tick<=0){ s.tick=0.5; if(H.iframe<=0) hurtHero(s.dmg,s.x,s.z,0); } } } }
function addSmoke(x,z,dmg){ let s=smokes.find(q=>q.dead); if(!s){ const g=new THREE.Group(); const m=new THREE.MeshBasicMaterial({color:0x8ad890,transparent:true,opacity:0.38,depthWrite:false}); for(let k=0;k<5;k++){ const p=new THREE.Mesh(new THREE.SphereGeometry(0.55+Math.random()*0.3,10,8),m); p.position.set((Math.random()-0.5)*1.6,0.4+Math.random()*0.5,(Math.random()-0.5)*1.6); g.add(p); } scene.add(g); s={g}; smokes.push(s); }
  s.dead=false; s.g.visible=true; s.g.position.set(x,0,z); s.x=x; s.z=z; s.r=1.7; s.t=4.5; s.tick=0; s.dmg=dmg; }
function bruteSlam(e){ const cx=e.x+e.ldx*1.4, cz=e.z+e.ldz*1.4; addShake(0.45); Audio.play('heavy'); burst(cx,0.2,cz,0xff6a30,2.4,0.3); e.tele.g.visible=false; const d=Math.hypot(H.x-cx,H.z-cz); if(d<2.4+0.3){ if(H.iframe>0&&H.st==='dodge') perfectDodge(); else hurtHero(e.dmg,cx,cz,9); } }
// ---------------- floor 3-5 traps (preview build; only exist on themed floors) ----------------
let chMark=null;
let slowT=0;
function updateStill(dt){ const S_=W.still||(W.still={ax:H.x,az:H.z,t:0,st:0,x:0,z:0,tt:0,n:0}); if(!W.stillMark){ const m=new THREE.Mesh(new THREE.RingGeometry(0.75,1.2,40),new THREE.MeshBasicMaterial({color:new THREE.Color(0x9ac8ff).multiplyScalar(2),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); m.rotation.x=-PI/2; m.visible=false; scene.add(m); W.stillMark=m; } const mk=W.stillMark;
  if(S_.st===0){ if(Math.hypot(H.x-S_.ax,H.z-S_.az)>0.7){ S_.ax=H.x; S_.az=H.z; S_.t=0; } else { S_.t+=dt; if(S_.t>1.5){ S_.st=1; S_.tt=0.9; S_.x=H.x; S_.z=H.z; mk.visible=true; mk.position.set(S_.x,0.06,S_.z); Audio.play('telegraph'); } } }
  else { S_.tt-=dt; const u=1-S_.tt/0.9; mk.scale.setScalar(1.3-u*0.4); mk.material.opacity=0.35+0.55*Math.abs(Math.sin(u*14)); if(S_.tt<=0){ mk.visible=false; boltFx(S_.x,S_.z); S_.n++; if(Math.hypot(H.x-S_.x,H.z-S_.z)<1.2&&H.st!=='dodge'){ S_.hits=(S_.hits||0)+1; hurtHero(16*(FR.dmg||1),S_.x,S_.z,4); } S_.st=0; S_.t=0; S_.ax=H.x; S_.az=H.z; } } }
function updateTraps(dt){ slowT=Math.max(0,slowT-dt); if(W.themeId==='storm'&&!inSafe) updateStill(dt); for(const t of W.traps){ const dh=Math.hypot(H.x-t.x,H.z-t.z);
  if(t.kind==='flood'){ t.tt=(t.tt||0)+dt; const p=(t.tt+t.off)%6, on=p>2&&p<5, tele=p>=1&&p<=2; t.pool.material.opacity=on?0.75:0; t.m.material.opacity=on?0.2:tele?0.5+0.5*Math.abs(Math.sin(p*10)):0.5; t.m.scale.setScalar(on?1:0.85+0.15*Math.sin(t.tt*3)); if(on&&dh<t.r*1.05) slowT=0.35; }
  else if(t.kind==='rafter'){ t.tt=(t.tt||0)+dt; const p=(t.tt+t.off)%7; t.strip.material.opacity=p<1.4?0.25+0.4*Math.abs(Math.sin(p*10)):0; t.beam.position.y=p<1.4?6:p<1.6?6-(p-1.4)*5*5.6:0.2; if(p<1.4&&t.hit){ t.hit=false; if(dh<14) Audio.play('telegraph'); } if(p>=1.6&&p<2.1&&!t.hit){ t.hit=true; addShake(0.25); burst(t.x+(Math.random()-0.5)*t.hw*2,0.4,t.z,0xff7a1c,1.2,0.3); Audio.play('bomb'); if(Math.abs(H.z-t.z)<t.r+0.45&&Math.abs(H.x-t.x)<t.hw&&H.st!=='dodge'){ t.hits=(t.hits||0)+1; hurtHero(17*FR.dmg,H.x,t.z,6); } } }
  else if(t.kind==='bell'){ t.cd-=dt; if(t.t<0){ if(dh<t.r&&t.cd<=0&&H.st!=='dodge'){ t.t=0.8; Audio.play('telegraph'); } t.m.material.color.setRGB(1.3,1.1,0.8); } else { t.t-=dt; const f=0.5+0.5*Math.sin(t.t*30); t.m.material.color.setRGB(1.3+f*1.5,1.1+f*1.0,0.8+f*0.3); if(t.t<=0){ t.t=-1; t.cd=3.5; shockRing(t.x,t.z,9*FR.dmg,6.5,6.5); burst(t.x,0.5,t.z,0xffb640,1.3,0.4); addShake(0.2); } } }
  else if(t.kind==='vent'){ t.t+=dt; const p=t.t%4.2; const tele=p<1.3, on=p>=1.3&&p<2.5; if(t.bloom){ const f=tele?Math.abs(Math.sin(p*9)):0; t.m.material.color.setRGB(0.7+f*1.4,1.4,0.35+f*0.2); t.bloom.scale.setScalar(1+0.18*(tele?f:on?1:0)); } else t.m.material.color.setRGB(0.9+(tele?0.8*Math.abs(Math.sin(p*9)):0),0.6,0.35); const k=on?Math.min(1,(p-1.3)*6):p>=2.5&&p<2.9?Math.max(0,1-(p-2.5)*2.5):0; t.jet.scale.set(1,Math.max(0.01,k),1); t.jet.material.opacity=0.4*k; t.jet.position.y=1.6*Math.max(0.01,k); if(on&&dh<t.r) hurtHero((t.bloom?9:7)*FR.dmg,t.x,t.z,3); }
  else if(t.kind==='roots'){ const p=(clock+t.x)%6; if(p<4.6) t.hit=false; else if(p<5.6&&!t.hit&&dh<t.r+0.25&&H.st!=='dodge'){ t.hit=true; t.hits=(t.hits||0)+1; hurtHero(10*(FR.dmg||1),t.x,t.z,0); slowT=Math.max(slowT,1.1); burst(H.x,0.5,H.z,0xff5a6a,0.6,0.25); toast('ROOTED!',1); } }
  else if(t.kind==='crusher'){ const p=(clock+t.off)%3.0; if(p<1.6){ t.hit=false; if(p>1.0&&!t.warn){ t.warn=true; if(dh<9) Audio.play('telegraph'); } } else if(p>=1.75&&p<2.0&&!t.hit){ t.hit=true; t.warn=false; if(dh<12) addShake(0.12); if(dh<t.r+0.3&&H.st!=='dodge'){ t.hits=(t.hits||0)+1; hurtHero(18*(FR.dmg||1),t.x,t.z,5); } } }
  else if(t.kind==='shatter'){ t.cd-=dt; if(t.t<0){ t.sh.position.y=Math.max(-0.9,t.sh.position.y-dt*3); if(dh<t.r&&t.cd<=0){ t.t=0.85; Audio.play('telegraph'); } t.m.material.color.setRGB(1,1,1.1); } else { t.t-=dt; const f=0.5+0.5*Math.sin(t.t*40); t.m.material.color.setRGB(1+f*1.2,1+f*1.2,1.3+f*1.5); if(t.t<=0){ t.t=-1; t.cd=3.2; t.sh.position.y=0; burst(t.x,0.6,t.z,0xcfe8ff,1.6,0.35); addShake(0.15); if(dh<t.r+0.3&&H.st!=='dodge'){ t.hits=(t.hits||0)+1; hurtHero(14*(FR.dmg||1),t.x,t.z,3); slowT=Math.max(slowT,0.6); } } } }
  else if(t.kind==='rod'){ const p=(clock+t.off)%5; const tele=p>=3.8&&p<4.6; t.tip.scale.setScalar(tele?1+0.6*Math.abs(Math.sin(p*18)):1); if(p<3.8){ t.hit=false; t.ring.material.opacity=Math.max(0,t.ring.material.opacity-dt*3); } else if(tele){ t.ring.material.opacity=0.25+0.3*Math.abs(Math.sin(p*14)); if(!t.warn&&dh<10){ t.warn=true; Audio.play('telegraph'); } } else if(!t.hit){ t.hit=true; t.warn=false; t.ring.material.opacity=0.95; boltFx(t.x,t.z); if(dh<t.r&&H.st!=='dodge'){ t.hits=(t.hits||0)+1; hurtHero(15*(FR.dmg||1),t.x,t.z,5); } } else t.ring.material.opacity=Math.max(0,t.ring.material.opacity-dt*2); }
  else if(t.kind==='sigil'){ const p=(clock+t.off)%6; const tele=p>=3.6&&p<4.8, on=p>=4.8&&p<5.5; t.m.rotation.z+=dt*(tele?3:0.3); t.m.material.color.setRGB(tele?1.4+Math.abs(Math.sin(p*12)):1,tele?1.1:1,1); t.pil.visible=on; if(on){ t.pil.material.opacity=0.85*(1-(p-4.8)/0.7); t.pil.scale.set(1,0.6+(p-4.8)*1.5,1); if(!t.hit){ t.hit=true; burst(t.x,0.8,t.z,0xff8a3a,1.8,0.4); addShake(0.12); if(dh<t.r+0.25&&H.st!=='dodge'){ t.hits=(t.hits||0)+1; hurtHero(15*(FR.dmg||1),t.x,t.z,3); } } } else t.hit=false; }
  else if(t.kind==='chandelier'){ const r=t.room; const inside=H.x>r.x&&H.x<r.x+r.w&&H.z>r.z&&H.z<r.z+r.h;
    if(!chMark){ chMark=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2a46).multiplyScalar(2.2),transparent:true,opacity:0.8,depthWrite:false,side:THREE.DoubleSide})); chMark.rotation.x=-PI/2; chMark.visible=false; scene.add(chMark); }
    if(!t.mesh){ const g=new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(1.1,0.1,6,24),M.std(0xb8922e,{metalness:0.85,roughness:0.3}))); g.children[0].rotation.x=PI/2; for(let i=0;i<8;i++){ const a=i/8*PI*2; const c=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.3,6),M.std(0xe8dcc0)); c.position.set(Math.cos(a)*1.1,0.2,Math.sin(a)*1.1); g.add(c); const f=new THREE.Mesh(new THREE.SphereGeometry(0.06,6,5),M.glow(0xcfe0ff,3)); f.position.set(Math.cos(a)*1.1,0.42,Math.sin(a)*1.1); g.add(f); } const sp=new THREE.Mesh(new THREE.ConeGeometry(0.25,0.8,6),M.std(0xb8922e,{metalness:0.8,roughness:0.3})); sp.position.y=-0.3; sp.rotation.x=PI; g.add(sp); g.visible=false; scene.add(g); t.mesh=g; }
    t.t-=dt; if(t.state===0){ if(inside&&t.t<=0){ t.state=1; t.t=1.3; t.tx=H.x; t.tz=H.z; chMark.visible=true; Audio.play('telegraph'); } }
    else if(t.state===1){ const u=1-t.t/1.3; chMark.position.set(t.tx,0.06,t.tz); chMark.scale.setScalar(0.4+u*1.2); chMark.material.opacity=0.35+0.5*u; t.mesh.visible=true; const drop=Math.max(0,t.t/0.3); t.mesh.position.set(t.tx,0.35+Math.min(1,drop)*(t.t>0.3?9:9*(t.t/0.3)),t.tz); if(t.t<=0){ t.state=2; t.t=2.0; chMark.visible=false; t.mesh.position.set(t.tx,0.35,t.tz); if(Math.hypot(H.x-t.tx,H.z-t.tz)<t.r) hurtHero(18*FR.dmg,t.tx,t.tz,7); shockRing(t.tx,t.tz,5*FR.dmg,7,4); burst(t.tx,0.5,t.tz,0xcfe0ff,1.6,0.45); addShake(0.5); } }
    else if(t.state===2){ if(t.t<=0){ t.state=0; t.t=4.5; t.mesh.visible=false; } } } } }
// ---------------- floor 3-5 boss AI: Cantor (hymn rings + bell slam), Smelter (slag lobs/pools + charge + stomp), Hollow King (sweeps + shard volleys + phase 2) ----------------
const circGeo=new THREE.CircleGeometry(1,32); circGeo.userData.keep=true;
const teleCache=new Map();
function teleMat(c,o){ const k=c+'|'+o; let m=teleCache.get(k); if(!m){ m=new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.6),transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false}); m.userData.keep=true; teleCache.set(k,m); } return m; }
const sectorCache=new Map();
function sectorMesh(theta){ let g=sectorCache.get(theta); if(!g){ g=new THREE.RingGeometry(0.2,1,40,1,-theta/2,theta); g.userData.keep=true; sectorCache.set(theta,g); } const m=new THREE.Mesh(g,teleMat(0xff3020,0.32).clone()); m.material.userData.keep=true; m.rotation.x=-PI/2; m.position.y=0.06; m.visible=false; scene.add(m); return m; }
const lineGeo=(()=>{ const g=new THREE.PlaneGeometry(1,1); g.translate(0.5,0,0); g.userData.keep=true; return g; })();
function lineMesh(){ const m=new THREE.Mesh(lineGeo,teleMat(0xff5a18,0.3).clone()); m.material.userData.keep=true; m.rotation.x=-PI/2; m.position.y=0.06; m.visible=false; scene.add(m); return m; }
function angD(a,b){ let d=(a-b)%TAU; if(d>PI) d-=TAU; if(d<-PI) d+=TAU; return Math.abs(d); }
function bossHit(dmg,x,z,kb){ if(H.iframe>0&&H.st==='dodge'){ perfectDodge(); return false; } return hurtHero(dmg,x,z,kb); }
function gapRing(x,z,dmg,speed,max,gaps,w){ const r=shockRing(x,z,dmg,speed,max); r.gaps=gaps; r.gw=w; setRingGaps(r.m.material,gaps,w); return r; }
const hzPool=[];
function hzSpawn(x,z,o){ let h=hzPool.find(q=>q.done&&q.m); if(!h){ h={m:new THREE.Mesh(circGeo,teleMat(0xff6a14,0.25).clone()),ring:new THREE.Mesh(ringGeo,teleMat(0xff3a10,0.9).clone())}; h.m.material.userData.keep=true; h.ring.material.userData.keep=true; h.m.rotation.x=-PI/2; h.ring.rotation.x=-PI/2; hzPool.push(h); }
  Object.assign(h,{x,z,t:0,tele:1,life:4,r:1.2,dmg:14,tick:5,cd:0,done:false,landed:false},o);
  h.m.material.color.set(o&&o.c||0xff6a14).multiplyScalar(1.6); h.m.material.opacity=0.25; h.ring.material.color.set(o&&o.c2||0xff3a10).multiplyScalar(1.6); h.ring.material.opacity=0.9;
  h.m.position.set(x,0.05,z); h.m.scale.setScalar(1); h.m.visible=true; h.ring.position.set(x,0.06,z); h.ring.scale.setScalar(h.r); h.ring.visible=true; if(h.m.parent!==scene) scene.add(h.m,h.ring); hazards.push(h); }
function updateHazards(dt){ for(const h of hazards){ if(h.done) continue; h.t+=dt; const dh=Math.hypot(H.x-h.x,H.z-h.z);
  if(h.t<h.tele){ const u=h.t/h.tele; h.m.scale.setScalar(h.r*u); h.m.material.opacity=0.18+0.3*u; h.ring.material.opacity=0.5+0.4*Math.abs(Math.sin(h.t*10)); }
  else { if(!h.landed){ h.landed=true; burst(h.x,0.4,h.z,0xff7a1c,1.4,0.35); addShake(0.15); Audio.play('bomb'); if(dh<h.r+0.3) bossHit(h.dmg,h.x,h.z,4); h.m.scale.setScalar(h.r); if(h.c) h.m.material.color.set(h.c).multiplyScalar(1.8); else h.m.material.color.setRGB(1,0.42,0.08).multiplyScalar(1.8); h.m.material.opacity=0.85; h.ring.visible=false; }
    const life=h.t-h.tele; h.cd-=dt; if(dh<h.r*0.85&&h.cd<=0&&H.st!=='dodge'){ h.cd=0.6; hurtHero(h.tick,h.x,h.z,1); }
    if(life>h.life-0.8) h.m.material.opacity=0.85*Math.max(0,(h.life-life)/0.8); if(life>h.life){ h.done=true; h.m.visible=false; h.ring.visible=false; } } }
  if(hazards.length>24) hazards=hazards.filter(h=>!h.done); }
// GD-8: boss attacks always out-hit the floor's trash. Target big hit (26 x dm) = 1.35 x the strongest regular attack on the biome (TOPB base dmg x floor dmg multiplier); never below the old value, so F1-F4 are unchanged.
const TOPB=[0,26,26,15,15,22,22,25,25,25,25,25,26,26,26,30];
function bossMul(dm0){ const raw=1.35*TOPB[Math.max(1,Math.min(15,bioN))]*(FR.dmg||1)/(26*dm0), ph=descent?1:Math.max(0,Math.min(1,(bioN-3)/3)); return Math.max(1,1+(raw-1)*ph); } // campaign phases in over F4-F6 (F1-F4 unchanged), The Remainder uses the full target
function bossX(b,dt,d,dx,dz,face,spd){ let tvx=0,tvz=0; const P2=b.phase2, dm0=(bioN>=5?1.2:bioN===4?1.1:1)*(FR.boss||1), dm=dm0*bossMul(dm0); const phi=Math.atan2(-dz,dx); const K=b.kind;
  if(!b.arc){ b.arc=sectorMesh(2.6); b.line=lineMesh(); }
  const tele=(x,z,s,u)=>{ b.tele.g.visible=true; b.tele.g.position.set(x,0.05,z); b.tele.g.scale.setScalar(s); b.tele.disk.scale.setScalar(u); };
  const recover=(t)=>{ b.st='recover'; b.t=t; b.tele.g.visible=false; b.arc.visible=false; b.line.visible=false; b.dashing=false; };
  switch(b.st){
  case 'intro': if(b.t<=0){ b.st='walk'; b.t=1.2; } break;
  case 'walk': { const want=K==='cantor'?5:K==='smelter'?2.6:3.0; if(d>want){ flowDir(b,fd); tvx=fd[0]*spd; tvz=fd[1]*spd; } b.rot=faceToward(b.rot,face,4,dt);
    if(b.t<=0||(K!=='cantor'&&d<2.8)){ b.pattern++; Audio.play('telegraph');
      if(K==='cantor'){ if(b.pattern%2){ b.st='hymnWind'; b.t=P2?0.7:0.95; b.windT=b.t; } else { b.st='bellWind'; b.tx=H.x; b.tz=H.z; b.t=P2?0.8:1.05; b.windT=b.t; b.bells=P2?2:1; } }
      else if(K==='smelter'){ const q=b.pattern%3; if(q===0&&d<3.2){ b.st='stompWind'; b.t=P2?0.8:1.0; b.windT=b.t; } else if(q!==1){ b.st='lobWind'; b.t=0.6; } else { b.st='chargeWind'; b.t=P2?0.85:1.1; b.windT=b.t; b.aim=phi; } }
      else { if(d>8){ b.st='lungeWind'; b.t=0.55; b.windT=b.t; b.aim=phi; } else if(b.pattern%3===2){ b.st='shardWind'; b.t=0.7; } else { b.st='sweepWind'; b.t=P2?0.62:0.82; b.windT=b.t; b.aim=phi; b.sweeps=P2?2:1; } } }
    break; }
  // ---- Cantor ----
  case 'hymnWind': b.rot=faceToward(b.rot,face,5,dt); tele(b.x,b.z,1.8,1-b.t/b.windT); if(b.t<=0){ b.tele.g.visible=false; b.st='hymn'; b.waves=P2?4:3; b.t=0; b.gap=Math.random()*TAU; } break;
  case 'hymn': if(b.t<=0){ const w=P2?0.36:0.44; gapRing(b.x,b.z,14*dm,P2?5.2:4.6,13,[b.gap,b.gap+PI],w); b.gap+=0.95+Math.random()*0.5; Audio.play('roar'); addShake(0.12); b.waves--; b.t=P2?0.62:0.78; if(b.waves<=0) recover(1.1); } break;
  case 'bellWind': { const u=1-b.t/b.windT; tele(b.tx,b.tz,2.4,u); b.rot=faceToward(b.rot,Math.atan2(b.tx-b.x,b.tz-b.z),5,dt);
    if(b.t<=0){ const dh=Math.hypot(H.x-b.tx,H.z-b.tz); burst(b.tx,0.5,b.tz,0xffb640,2.4,0.4); addShake(0.5); Audio.play('bomb'); if(dh<2.4+0.3) bossHit(22*dm,b.tx,b.tz,8); shockRing(b.tx,b.tz,8*dm,6,4.5); b.bells--; if(b.bells>0){ b.tx=H.x; b.tz=H.z; b.t=0.75; b.windT=0.75; } else recover(1.0); } break; }
  // ---- Smelter ----
  case 'stompWind': tele(b.x,b.z,2.6,1-b.t/b.windT); if(b.t<=0){ addShake(0.7); Audio.play('bomb'); Rumble.play('boss'); burst(b.x,0.3,b.z,0xff6a20,3.0,0.35); if(d<3.0) bossHit(26*dm,b.x,b.z,10); shockRing(b.x,b.z,16*dm,7,9); recover(P2?0.9:1.2); } break;
  case 'lobWind': b.rot=faceToward(b.rot,face,6,dt); if(b.t<=0){ const n=P2?5:3; for(let i=0;i<n;i++){ let x=H.x, z=H.z; if(i){ const a=Math.random()*TAU, r=1.2+Math.random()*1.6; x+=Math.cos(a)*r; z+=Math.sin(a)*r; } if(!cellFree(x,z)) continue; hzSpawn(x,z,{tele:1.05+i*0.12,life:P2?4.5:3.8,r:1.25,dmg:16*dm,tick:5*dm}); } Audio.play('throw'); recover(1.0); } break;
  case 'chargeWind': { if(b.t>0.35) b.aim=phi; const u=1-b.t/b.windT; b.line.visible=true; b.line.position.set(b.x,0.06,b.z); b.line.rotation.z=b.aim; b.line.scale.set(10*Math.min(1,u*1.6),2.2,1); b.line.material.opacity=0.2+0.3*u; b.rot=faceToward(b.rot,Math.atan2(Math.cos(b.aim),-Math.sin(b.aim)),6,dt);
    if(b.t<=0){ b.line.visible=false; b.st='dash'; b.t=0.75; b.dashing=true; b.hitOnce=false; b.lx=b.x; b.lz=b.z; Audio.play('roar'); } break; }
  case 'dash': { tvx=Math.cos(b.aim)*13; tvz=-Math.sin(b.aim)*13; if(!b.hitOnce&&d<b.r+0.8){ b.hitOnce=true; bossHit(24*dm,b.x,b.z,12); }
    const moved=Math.hypot(b.x-b.lx,b.z-b.lz); b.lx=b.x; b.lz=b.z; if(b.t<0.65&&moved<13*dt*0.35){ addShake(0.6); burst(b.x,1,b.z,0xff7a1c,2,0.3); recover(1.8); break; } if(b.t<=0) recover(1.3); break; }
  // ---- Hollow King ----
  case 'lungeWind': { b.aim=phi; const u=1-b.t/b.windT; b.line.visible=true; b.line.position.set(b.x,0.06,b.z); b.line.rotation.z=b.aim; b.line.scale.set(7*Math.min(1,u*1.6),1.8,1); b.rot=faceToward(b.rot,face,8,dt); if(b.t<=0){ b.line.visible=false; b.st='lunge'; b.t=0.42; b.dashing=true; b.hitOnce=false; } break; }
  case 'lunge': tvx=Math.cos(b.aim)*14; tvz=-Math.sin(b.aim)*14; if(!b.hitOnce&&d<b.r+0.7){ b.hitOnce=true; bossHit(18*dm,b.x,b.z,8); } if(b.t<=0){ b.dashing=false; b.st='sweepWind'; b.t=0.6; b.windT=0.6; b.aim=phi; b.sweeps=P2?2:1; } break;
  case 'sweepWind': { if(b.t>0.25) b.aim=phi; const u=1-b.t/b.windT; b.arc.visible=true; b.arc.position.set(b.x,0.06,b.z); b.arc.rotation.z=b.aim; b.arc.scale.setScalar(4.4); b.arc.material.opacity=0.15+0.35*u; b.rot=faceToward(b.rot,Math.atan2(Math.cos(b.aim),-Math.sin(b.aim)),7,dt);
    if(b.t<=0){ b.arc.visible=false; Audio.play('swing'); addShake(0.35); for(let i=-2;i<=2;i++){ const a=b.aim+i*0.3; burst(b.x+Math.cos(a)*3,0.6,b.z-Math.sin(a)*3,0xff2a46,0.9,0.25); } if(d<4.4+0.4&&angD(phi,b.aim)<1.3) bossHit(24*dm,b.x,b.z,10); b.sweeps--; if(b.sweeps>0){ b.t=0.5; b.windT=0.5; b.aim=phi; } else recover(P2?0.8:1.1); } break; }
  case 'shardWind': b.rot=faceToward(b.rot,face,6,dt); tele(b.x,b.z,1.4,1-b.t/0.7); if(b.t<=0){ b.tele.g.visible=false; b.st='shards'; b.waves=P2?4:3; b.t=0; } break;
  case 'shards': b.rot=faceToward(b.rot,face,6,dt); if(b.t<=0){ const n=P2?7:5, spread=1.0; for(let i=0;i<n;i++){ const a=face+(i/(n-1)-0.5)*spread; fireOrb(b.x+Math.sin(a)*1.4,b.z+Math.cos(a)*1.4,Math.sin(a),Math.cos(a),7.5,13*dm); } Audio.play('throw'); b.waves--; b.t=0.45;
      if(b.waves<=0){ if(P2){ for(let i=0;i<12;i++){ const a=i/12*TAU+0.13; fireOrb(b.x+Math.sin(a)*1.4,b.z+Math.cos(a)*1.4,Math.sin(a),Math.cos(a),5.5,11*dm); } } recover(1.1); } } break;
  case 'recover': if(b.t<=0){ b.st='walk'; b.t=(P2?0.7:1.0)+Math.random()*0.8; } break;
  }
  return [tvx,tvz]; }
// ---------------- floor 6-8 boss AI: Briar Matron (roots, spore rings, seed fans), Rimefang (frost lunge, icicle rain, breath), The Astronomer (meteors, star novas, gravity pull, blink) ----------------
function bossY(b,dt,d,dx,dz,face,spd){ let tvx=0,tvz=0; const P2=b.phase2, dm0=(1.3+0.05*(bioN-6))*(FR.boss||1), dm=dm0*bossMul(dm0); const phi=Math.atan2(-dz,dx); const K=b.kind;
  if(!b.arc){ b.arc=sectorMesh(2.6); b.line=lineMesh(); } if((b.kind==='remnant'||b.kind==='colophon')&&!b.arcR){ b.arcR=true; b.arc.geometry.dispose(); b.arc.geometry=new THREE.RingGeometry(0.36,1,40,1,-1.3,2.6); }  /* finale: sweep warning leaves the Sovereign himself uncovered */
  const tele=(x,z,s,u)=>{ b.tele.g.visible=true; b.tele.g.position.set(x,0.05,z); b.tele.g.scale.setScalar(s); b.tele.disk.scale.setScalar(u); };
  const recover=(t)=>{ b.st='recover'; b.t=t; b.tele.g.visible=false; b.arc.visible=false; b.line.visible=false; b.dashing=false; };
  const showLine=(len,u,w)=>{ b.line.visible=true; b.line.position.set(b.x,0.06,b.z); b.line.rotation.z=b.aim; b.line.scale.set(len*Math.min(1,u*1.6),w,1); b.line.material.opacity=0.2+0.3*u; };
  const turn=(k)=>{ b.rot=faceToward(b.rot,face,k,dt); };
  switch(b.st){
  case 'intro': if(b.t<=0){ b.st='walk'; b.t=1.2; } break;
  case 'walk': { const want=K==='astro'?6.5:K==='rime'?3.4:K==='archivist'?5.5:K==='prelate'?3.6:K==='gardener'?4.0:K==='horologist'?4.6:K==='vanity'?5.0:K==='conductor'?5.2:K==='remnant'||K==='colophon'?3.8:K==='cartographer'||K==='quietus'||K==='lamplighter'?5.4:K==='palinodist'||K==='keelwright'?3.5:4.4; if(d>want){ flowDir(b,fd); tvx=fd[0]*spd; tvz=fd[1]*spd; } else if((K==='astro'||K==='archivist')&&d<4.2){ flowDir(b,fd); tvx=-fd[0]*spd*0.7; tvz=-fd[1]*spd*0.7; } turn(4);
    if(b.t<=0||(K==='rime'&&d<3)){ b.pattern++; Audio.play('telegraph'); b.aim=phi;
      if(K==='briar'){ const q=b.pattern%3; b.st=q===0?'rootWind':q===1?'sporeWind':'seedWind'; b.t=q===0?(P2?0.7:0.9):q===1?0.9:0.65; b.windT=b.t; }
      else if(K==='rime'){ const q=b.pattern%3; if(q===0&&d>5){ b.st='lungeWindR'; b.t=P2?0.75:0.95; b.windT=b.t; } else if(q===1){ b.st='rainWind'; b.t=0.6; b.windT=0.6; } else { b.st='breathWind'; b.t=P2?0.72:0.92; b.windT=b.t; } }
      else if(K==='archivist'){ const q=b.pattern%3; b.st=q===0?'pageWind':q===1?'tomeWind':'floodWind'; b.t=q===0?0.8:q===1?0.9:1.0; b.windT=b.t; if(q===1){ b.tx=H.x; b.tz=H.z; } }
      else if(K==='vanity'){ const spawnNear=(type,n,col)=>{ for(let k=0;k<n;k++){ const a=Math.random()*TAU; for(let q=0;q<12;q++){ const r=3+Math.random()*2.5, x=b.x+Math.cos(a+q)*r, z=b.z+Math.sin(a+q)*r; if(cellFree(x,z)&&cellFree(x+0.6,z)&&cellFree(x-0.6,z)){ spawnEnemy(type,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp*0.4,atk:FR.atk}); const e=enemies[enemies.length-1]; e.awake=true; burst(x,1.2,z,col,1.8,0.35); break; } } } }; if(!b.split1&&b.hp<b.max*0.66){ b.split1=true; spawnNear('reflection',2,0x9ad8ff); toast('THE VANITY SPLITS INTO REFLECTIONS!',2.2); Audio.play('roar'); addShake(0.3); } if(!b.split2&&b.hp<b.max*0.33){ b.split2=true; spawnNear('reflection',3,0x9ad8ff); toast('MORE REFLECTIONS! FIND THE REAL ONE!',2.2); Audio.play('roar'); addShake(0.3); }
        const q=b.pattern%4; if(q===0){ b.st='meteorWind'; b.t=0.8; b.windT=b.t; } else if(q===1){ b.st='emberSweepWind'; b.t=P2?0.65:0.85; b.windT=b.t; b.sweeps=P2?3:2; } else if(q===2){ let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } if(ok){ b.st='blinkWind'; b.t=0.75; b.windT=b.t; } else { b.st='novaWind'; b.t=0.8; b.windT=b.t; } } else { b.st='novaWind'; b.t=0.8; b.windT=b.t; } }  // The Vanity: shard rain, light sweep, steps through a mirror, shard nova; splits into glass reflections at 66% / 33%
            else if(K==='psalmist'){ const q=b.pattern%3; if(q===0){ b.st='sporeWind'; b.t=P2?0.68:0.85; } else if(q===1){ b.st='novaWind'; b.t=0.78; } else { b.st='meteorWind'; b.t=0.78; } b.windT=b.t; }
      else if(K==='cartographer'){ const q=b.pattern%3; if(q===0){ b.st='rootWind'; b.t=P2?0.62:0.82; b.windT=b.t; } else if(q===1){ let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } if(ok){ b.st='blinkWind'; b.t=0.7; b.windT=b.t; } else { b.st='meteorWind'; b.t=0.75; b.windT=b.t; } } else { b.st='meteorWind'; b.t=0.75; b.windT=b.t; } }
      else if(K==='almoner'){ const q=b.pattern%3; if(q===0){ b.st='pullWind'; b.t=0.95; } else if(q===1){ b.st='coalWind'; b.t=0.65; } else { b.st='novaWind'; b.t=0.78; } b.windT=b.t; }
      else if(K==='quietus'){ const q=b.pattern%3; if(q===0){ b.st='novaWind'; b.t=0.8; slowT=Math.max(slowT,1.3); lamp.distance=Math.max(5.5,lamp.distance*0.72); setTimeout(()=>{ if(!boss||boss.dead||boss.kind!=='quietus') return; applyUpgrades(); },2600); } else if(q===1){ b.st='sporeWind'; b.t=P2?0.68:0.85; } else { let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=4.8+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } b.st=ok?'blinkWind':'novaWind'; b.t=0.72; } b.windT=b.t; }
      else if(K==='palinodist'){ const q=b.pattern%3; if(q===0){ b.st='emberSweepWind'; b.t=P2?0.6:0.78; b.windT=b.t; b.sweeps=P2?3:2; } else if(q===1){ b.aim=Math.atan2(-Math.cos(H.rot),Math.sin(H.rot)); b.st='rootWind'; b.t=P2?0.62:0.8; b.windT=b.t; } else { b.st='wingWind'; b.t=0.78; b.windT=b.t; } }
      else if(K==='regent'){ const spawnNear=(type,n,col)=>{ for(let k=0;k<n;k++){ const a=Math.random()*TAU; for(let q=0;q<12;q++){ const r=3+Math.random()*2.5, x=b.x+Math.cos(a+q)*r, z=b.z+Math.sin(a+q)*r; if(cellFree(x,z)&&cellFree(x+0.6,z)&&cellFree(x-0.6,z)){ spawnEnemy(type,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp*0.4,atk:FR.atk}); const e=enemies[enemies.length-1]; e.awake=true; burst(x,1.2,z,col,1.8,0.35); break; } } } }; if(!b.grd1&&b.hp<b.max*0.66){ b.grd1=true; spawnNear('oathbound',2,0xd88e58); toast('THE REGENT CALLS THE OATHBOUND!',2.2); Audio.play('roar'); addShake(0.35); } if(!b.grd2&&b.hp<b.max*0.33){ b.grd2=true; spawnNear('oathbound',2,0xd88e58); toast('OATHBOUND REINFORCEMENTS!',2.2); Audio.play('roar'); addShake(0.35); }
        const q=b.pattern%3; if(q===0){ b.st='meteorWind'; b.t=0.75; b.windT=b.t; } else if(q===1){ b.st='emberSweepWind'; b.t=P2?0.62:0.8; b.windT=b.t; b.sweeps=P2?3:2; } else { b.st='novaWind'; b.t=0.76; b.windT=b.t; } }
      else if(K==='keening'){ const q=b.pattern%4; if(q===0){ b.st='rootWind'; b.t=P2?0.62:0.8; } else if(q===1){ b.st='sporeWind'; b.t=0.78; } else if(q===2){ b.st='novaWind'; b.t=0.76; } else { let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } b.st=ok?'blinkWind':'novaWind'; b.t=0.72; } b.windT=b.t; }
      else if(K==='keelwright'){ const q=b.pattern%3; if(q===0){ b.st='emberSweepWind'; b.t=P2?0.65:0.82; b.windT=b.t; b.sweeps=P2?3:2; } else if(q===1){ b.st='floodWind'; b.t=0.92; b.windT=b.t; } else { b.st='wingWind'; b.t=0.8; b.windT=b.t; } }
      else if(K==='lamplighter'){ const q=b.pattern%3; if(q===0){ lamp.distance=Math.max(4.8,lamp.distance*0.62); setTimeout(()=>{ if(!boss||boss.dead||boss.kind!=='lamplighter') return; applyUpgrades(); },3200); let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=4.5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } b.st=ok?'blinkWind':'novaWind'; b.t=0.7; b.windT=b.t; } else if(q===1){ b.st='emberSweepWind'; b.t=P2?0.6:0.78; b.windT=b.t; b.sweeps=P2?3:2; } else { b.st='meteorWind'; b.t=0.74; b.windT=b.t; } }
      else if(K==='colophon'){ const spawnNear=(type,n,col)=>{ for(let k=0;k<n;k++){ const a=Math.random()*TAU; for(let q=0;q<12;q++){ const r=3+Math.random()*2.5, x=b.x+Math.cos(a+q)*r, z=b.z+Math.sin(a+q)*r; if(cellFree(x,z)&&cellFree(x+0.6,z)&&cellFree(x-0.6,z)){ spawnEnemy(type,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp*0.4,atk:FR.atk}); const e=enemies[enemies.length-1]; e.awake=true; burst(x,1.2,z,col,1.8,0.35); break; } } } }; const ph=b.hp<b.max*0.33?2:b.hp<b.max*0.66?1:0; if(ph>(b.rph||0)){ b.rph=ph; if(b.o.setPhase) b.o.setPhase(ph); toast(ph===1?'SEALED PAGE TURNS — UNBINDING':'THE LAST WORD — FINAL PHASE',2.8); Audio.play('roar'); addShake(0.65); burst(b.x,2.5,b.z,0xffd058,3.4,0.55); if(ph===2) spawnNear('oathbound',2,0xffd468); }
        if(ph===0){ const q=b.pattern%3; if(q===0){ b.st='emberSweepWind'; b.t=0.82; b.windT=b.t; b.sweeps=2; } else if(q===1){ b.st='coalWind'; b.t=0.65; b.windT=0.65; } else { b.st='rootWind'; b.t=0.82; b.windT=b.t; } }
        else if(ph===1){ const q=b.pattern%3; if(q===0){ b.st='meteorWind'; b.t=0.75; b.windT=b.t; } else if(q===1){ b.st='pullWind'; b.t=0.9; b.windT=b.t; } else { b.st='novaWind'; b.t=0.75; b.windT=b.t; } }
        else { const q=b.pattern%4; if(q===0){ b.st='sporeWind'; b.t=0.75; b.windT=b.t; } else if(q===1){ let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } b.st=ok?'blinkWind':'novaWind'; b.t=0.7; b.windT=b.t; } else if(q===2){ b.st='meteorWind'; b.t=0.68; b.windT=b.t; } else { b.st='emberSweepWind'; b.t=0.58; b.windT=b.t; b.sweeps=3; } } }
      else if(K==='conductor'){ const q=b.pattern%4; if(q===0){ b.st='meteorWind'; b.t=0.8; } else if(q===1){ b.st='rootWind'; b.t=P2?0.65:0.85; } else if(q===2){ b.st='pullWind'; b.t=1.0; } else { b.st='novaWind'; b.t=0.8; } b.windT=b.t; }  // The Conductor: called bolts, lightning lines, magnetic pull, thunderclap nova (the whole floor punishes standing still)
      else if(K==='remnant'){ const spawnNear=(type,n,col)=>{ for(let k=0;k<n;k++){ const a=Math.random()*TAU; for(let q=0;q<12;q++){ const r=3+Math.random()*2.5, x=b.x+Math.cos(a+q)*r, z=b.z+Math.sin(a+q)*r; if(cellFree(x,z)&&cellFree(x+0.6,z)&&cellFree(x-0.6,z)){ spawnEnemy(type,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp*0.4,atk:FR.atk}); const e=enemies[enemies.length-1]; e.awake=true; burst(x,1.2,z,col,1.8,0.35); break; } } } }; const ph=b.hp<b.max*0.33?2:b.hp<b.max*0.66?1:0; if(ph>(b.rph||0)){ b.rph=ph; if(b.o.setPhase) b.o.setPhase(ph); toast(ph===1?'THE CROWN SHATTERS — PHASE 2':'THE PLATE FALLS AWAY — FINAL PHASE',2.6); Audio.play('roar'); addShake(0.6); burst(b.x,2.5,b.z,0xffa040,3.2,0.5); if(ph===2) spawnNear('oathbound',2,0xffb060); }
        if(ph===0){ const q=b.pattern%3; if(q===0){ b.st='emberSweepWind'; b.t=0.85; b.windT=b.t; b.sweeps=2; } else if(q===1){ b.st='coalWind'; b.t=0.65; b.windT=0.65; } else { b.st='rootWind'; b.t=0.85; b.windT=b.t; } }
        else if(ph===1){ const q=b.pattern%3; if(q===0){ b.st='meteorWind'; b.t=0.8; b.windT=b.t; } else if(q===1&&d>3){ b.st='wingWind'; b.t=0.8; b.windT=b.t; } else if(q===1){ b.st='novaWind'; b.t=0.8; b.windT=b.t; } else { b.st='emberSweepWind'; b.t=0.7; b.windT=b.t; b.sweeps=3; } }
        else { const q=b.pattern%4; if(q===0){ b.st='sporeWind'; b.t=0.8; b.windT=b.t; } else if(q===1){ let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } if(ok){ b.st='blinkWind'; b.t=0.75; b.windT=b.t; } else { b.st='novaWind'; b.t=0.8; b.windT=b.t; } } else if(q===2){ b.st='meteorWind'; b.t=0.7; b.windT=b.t; } else { b.st='emberSweepWind'; b.t=0.6; b.windT=b.t; b.sweeps=3; } } }  // The Sovereign Remnant: 3 phases (crowned sovereign / ash wings / molten heart)
      else if(K==='gardener'){ const q=b.pattern%4; if(q===0){ b.st='rootWind'; b.t=P2?0.7:0.9; } else if(q===1){ b.st='sporeWind'; b.t=0.9; } else if(q===2){ b.st='meteorWind'; b.t=0.8; } else { b.st='pullWind'; b.t=1.0; } b.windT=b.t; }  // Pale Gardener: root lines, spore rings, seed-pod drops, vine pull
      else if(K==='horologist'){ const q=b.pattern%4; if(q===0||(q===2&&!P2)){ b.st='emberSweepWind'; b.t=P2?0.65:0.85; b.windT=b.t; b.sweeps=P2?3:2; } else if(q===1){ b.st='novaWind'; b.t=0.8; b.windT=b.t; } else if(q===2){ let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } if(ok){ b.st='blinkWind'; b.t=0.75; b.windT=b.t; } else { b.st='novaWind'; b.t=0.8; b.windT=b.t; } } else { b.st='meteorWind'; b.t=0.8; b.windT=b.t; } }  // Horologist: clock-hand sweeps, chime nova, time-skip blink (phase 2), falling gears
      else if(K==='prelate'){ const q=b.pattern%3; if(q===2&&P2&&d>3){ b.st='wingWind'; b.t=0.8; b.windT=b.t; } else if(q===0||q===2){ b.st='emberSweepWind'; b.t=P2?0.65:0.85; b.windT=b.t; b.sweeps=P2?3:2; } else { b.st='coalWind'; b.t=0.65; b.windT=0.65; } }
      else { const q=b.pattern%4; b.st=q===0?'meteorWind':q===1?'novaWind':q===2?'pullWind':'blinkWind'; b.t=q===2?1.0:q===3?0.75:0.8; b.windT=b.t; if(q===3){ let ok=false; for(let k=0;k<12&&!ok;k++){ const a=Math.random()*TAU, r=5+Math.random()*2.5; const x=H.x+Math.cos(a)*r, z=H.z+Math.sin(a)*r; if(cellFree(x,z)&&cellFree(x+0.8,z)&&cellFree(x-0.8,z)&&cellFree(x,z+0.8)&&cellFree(x,z-0.8)){ b.tx=x; b.tz=z; ok=true; } } if(!ok){ b.tx=b.x; b.tz=b.z; } } } }
    break; }
  // ---- Briar Matron ----
  case 'rootWind': { if(b.t>0.3) b.aim=phi; showLine(9.5,1-b.t/b.windT,P2?3.6:2.2); turn(6);
    if(b.t<=0){ b.line.visible=false; Audio.play('roar'); addShake(0.2); const lines=P2?[-0.42,0.42]:[0]; for(const o of lines){ const a=b.aim+o; for(let i=0;i<5;i++){ const rr=2.4+i*1.65, x=b.x+Math.cos(a)*rr, z=b.z-Math.sin(a)*rr; if(!cellFree(x,z)) break; hzSpawn(x,z,{tele:0.3+i*0.16,life:1.7,r:1.15,dmg:15*dm,tick:6*dm,c:0x6aff4a,c2:0xc8ff7a}); } } recover(P2?1.0:1.3); } break; }
  case 'sporeWind': tele(b.x,b.z,1.7,1-b.t/b.windT); turn(5); if(b.t<=0){ b.tele.g.visible=false; b.st='spores'; b.waves=P2?4:3; b.t=0; b.gap=Math.random()*TAU; } break;
  case 'spores': if(b.t<=0){ const w=P2?0.38:0.46; gapRing(b.x,b.z,13*dm,P2?5.0:4.4,12.5,[b.gap,b.gap+PI*2/3,b.gap+PI*4/3],w); b.gap+=1.0+Math.random()*0.4; Audio.play('roar'); addShake(0.12); b.waves--; b.t=P2?0.66:0.8; if(b.waves<=0) recover(1.2); } break;
  case 'seedWind': turn(6); tele(b.x,b.z,1.3,1-b.t/b.windT); if(b.t<=0){ b.tele.g.visible=false; b.st='seeds'; b.waves=P2?4:3; b.t=0; } break;
  case 'seeds': turn(6); if(b.t<=0){ const n=P2?9:7, spread=1.5; for(let i=0;i<n;i++){ const a=face+(i/(n-1)-0.5)*spread; fireOrb(b.x+Math.sin(a)*1.5,b.z+Math.cos(a)*1.5,Math.sin(a),Math.cos(a),6.6,12*dm); } Audio.play('throw'); b.waves--; b.t=0.5; if(b.waves<=0) recover(1.2); } break;
  // ---- Rimefang ----
  case 'lungeWindR': { if(b.t>0.3) b.aim=phi; showLine(10,1-b.t/b.windT,2.0); b.rot=faceToward(b.rot,Math.atan2(Math.cos(b.aim),-Math.sin(b.aim)),8,dt);
    if(b.t<=0){ b.line.visible=false; b.st='lungeR'; b.t=0.55; b.dashing=true; b.hitOnce=false; b.lx=b.x; b.lz=b.z; b.trail=0; Audio.play('roar'); } break; }
  case 'lungeR': { tvx=Math.cos(b.aim)*15; tvz=-Math.sin(b.aim)*15; if(!b.hitOnce&&d<b.r+0.8){ b.hitOnce=true; bossHit(22*dm,b.x,b.z,10); }
    b.trail+=Math.hypot(b.x-b.lx,b.z-b.lz); b.lx=b.x; b.lz=b.z; if(b.trail>2.3){ b.trail=0; hzSpawn(b.x,b.z,{tele:0.45,life:2.6,r:1.0,dmg:9*dm,tick:4*dm,c:0x7ad8ff,c2:0xcff4ff}); }
    if(b.t<=0){ b.dashing=false; b.st='breathWind'; b.t=0.6; b.windT=0.6; b.aim=phi; } break; }
  case 'rainWind': turn(6); tele(b.x,b.z,1.2,1-b.t/b.windT); if(b.t<=0){ b.tele.g.visible=false; const n=P2?10:7; for(let i=0;i<n;i++){ let x=H.x, z=H.z; if(i){ const a=Math.random()*TAU, r=1.0+Math.random()*3.2; x+=Math.cos(a)*r; z+=Math.sin(a)*r; } if(!cellFree(x,z)) continue; hzSpawn(x,z,{tele:0.95+i*0.1,life:0.5,r:1.05,dmg:18*dm,tick:6*dm,c:0x9ae8ff,c2:0xe8fbff}); } Audio.play('throw'); recover(1.1); } break;
  case 'breathWind': { if(b.t>0.3) b.aim=phi; const u=1-b.t/b.windT; b.arc.visible=true; b.arc.position.set(b.x,0.06,b.z); b.arc.rotation.z=b.aim; b.arc.scale.setScalar(6.5); b.arc.material.opacity=0.15+0.35*u; b.rot=faceToward(b.rot,Math.atan2(Math.cos(b.aim),-Math.sin(b.aim)),7,dt);
    if(b.t<=0){ b.arc.visible=false; Audio.play('roar'); addShake(0.3); const n=P2?13:9; for(let i=0;i<n;i++){ const a=b.aim+(i/(n-1)-0.5)*1.5; fireOrb(b.x+Math.cos(a)*1.8,b.z-Math.sin(a)*1.8,Math.cos(a),-Math.sin(a),8.2,12*dm); } if(d<4.2&&angD(phi,b.aim)<0.9) bossHit(20*dm,b.x,b.z,9); b.waves=(b.waves||0); b.t=0.5; b.st=P2&&!b.second?'breathTwo':'recoverR'; b.second=true; } break; }
  case 'breathTwo': if(b.t<=0){ b.second=false; b.aim=phi; b.st='breathWind'; b.t=0.55; b.windT=0.55; b.second=true; } break;
  case 'recoverR': b.second=false; recover(1.1); break;
  // ---- Drowned Archivist ----
  case 'pageWind': turn(6); tele(b.x,b.z,1.5,1-b.t/b.windT); if(b.t<=0){ b.tele.g.visible=false; b.st='pages'; b.waves=P2?5:4; b.t=0; b.off=Math.random()*TAU; } break;
  case 'pages': turn(6); if(b.t<=0){ const n=P2?14:11; b.off+=0.31; for(let i=0;i<n;i++){ const a=b.off+i/n*TAU; fireOrb(b.x+Math.sin(a)*1.6,b.z+Math.cos(a)*1.6,Math.sin(a),Math.cos(a),5.0+(P2?1:0),12*dm); } Audio.play('throw'); b.waves--; b.t=0.5; if(b.waves<=0) recover(1.2); } break;
  case 'tomeWind': { const u=1-b.t/b.windT; if(b.t>0.35){ b.tx=H.x; b.tz=H.z; } tele(b.tx,b.tz,2.6,u); b.rot=faceToward(b.rot,Math.atan2(b.tx-b.x,b.tz-b.z),5,dt);
    if(b.t<=0){ burst(b.tx,0.5,b.tz,0x6af0d8,2.6,0.4); addShake(0.55); Audio.play('bomb'); if(Math.hypot(H.x-b.tx,H.z-b.tz)<2.6+0.3) bossHit(24*dm,b.tx,b.tz,9); shockRing(b.tx,b.tz,9*dm,6.5,5); b.slams=(b.slams||0)+1; if(P2&&b.slams<2){ b.t=0.7; b.windT=0.7; } else { b.slams=0; b.tele.g.visible=false; recover(1.1); } } break; }
  case 'floodWind': { if(b.t>0.3) b.aim=phi; showLine(13,1-b.t/b.windT,3.2); turn(6);
    if(b.t<=0){ b.line.visible=false; Audio.play('roar'); addShake(0.3); for(let i=0;i<8;i++){ const rr=2.2+i*1.5, x=b.x+Math.cos(b.aim)*rr, z=b.z-Math.sin(b.aim)*rr; if(!cellFree(x,z)) break; for(const o of (P2?[-1.2,0,1.2]:[-0.6,0.6])){ const px=x+Math.sin(b.aim)*o, pz=z+Math.cos(b.aim)*o; if(cellFree(px,pz)) hzSpawn(px,pz,{tele:0.25+i*0.1,life:0.9,r:1.0,dmg:15*dm,tick:6*dm,c:0x6af0d8,c2:0xc8fff4}); } } recover(1.3); } break; }
  // ---- Ember Prelate ----
  case 'emberSweepWind': { if(b.t>0.25) b.aim=phi; const u=1-b.t/b.windT; b.arc.visible=true; b.arc.position.set(b.x,0.06,b.z); b.arc.rotation.z=b.aim; b.arc.scale.setScalar(5.2); b.arc.material.opacity=(0.15+0.35*u)*(b.kind==='remnant'?0.6:1); b.rot=faceToward(b.rot,Math.atan2(Math.cos(b.aim),-Math.sin(b.aim)),7,dt);
    if(b.t<=0){ b.arc.visible=false; Audio.play('swing'); addShake(0.35); for(let i=-3;i<=3;i++){ const a=b.aim+i*0.26; burst(b.x+Math.cos(a)*3.4,0.6,b.z-Math.sin(a)*3.4,0xff7a1c,1.0,0.25); } if(d<5.2+0.4&&angD(phi,b.aim)<1.4) bossHit(24*dm,b.x,b.z,10); b.sweeps--; if(b.sweeps>0){ b.t=0.5; b.windT=0.5; b.aim=phi; } else recover(P2?0.8:1.1); } break; }
  case 'coalWind': turn(6); tele(b.x,b.z,1.4,1-b.t/b.windT); if(b.t<=0){ b.tele.g.visible=false; const n=P2?9:6; for(let i=0;i<n;i++){ let x=H.x, z=H.z; if(i){ const a=Math.random()*TAU, r=0.8+Math.random()*3.8; x+=Math.cos(a)*r; z+=Math.sin(a)*r; } if(!cellFree(x,z)) continue; hzSpawn(x,z,{tele:0.9+i*0.11,life:P2?1.9:1.4,r:1.1,dmg:17*dm,tick:6*dm,c:0xff8a1c,c2:0xffe08a}); } Audio.play('throw'); recover(1.1); } break;
  case 'wingWind': { if(b.t>0.3) b.aim=phi; showLine(12,1-b.t/b.windT,2.4); b.rot=faceToward(b.rot,Math.atan2(Math.cos(b.aim),-Math.sin(b.aim)),8,dt); if(b.t<=0){ b.line.visible=false; b.st='wingDash'; b.t=0.6; b.dashing=true; b.hitOnce=false; b.lx=b.x; b.lz=b.z; b.trail=0; Audio.play('roar'); } break; }
  case 'wingDash': { tvx=Math.cos(b.aim)*16; tvz=-Math.sin(b.aim)*16; if(!b.hitOnce&&d<b.r+0.9){ b.hitOnce=true; bossHit(24*dm,b.x,b.z,12); } b.trail+=Math.hypot(b.x-b.lx,b.z-b.lz); b.lx=b.x; b.lz=b.z; if(b.trail>2.8){ b.trail=0; hzSpawn(b.x,b.z,{tele:0.4,life:1.8,r:1.0,dmg:9*dm,tick:5*dm,c:0xff8a1c,c2:0xffe08a}); }
    if(b.t<=0){ b.dashing=false; b.st='emberSweepWind'; b.t=0.55; b.windT=0.55; b.aim=phi; b.sweeps=1; } break; }
  // ---- The Astronomer ----
  case 'meteorWind': turn(5); tele(b.x,b.z,1.4,1-b.t/b.windT); if(b.t<=0){ b.tele.g.visible=false; const n=P2?7:5; for(let i=0;i<n;i++){ let x=H.x+H.vx*0.5*(i?0:1), z=H.z+H.vz*0.5*(i?0:1); if(i){ const a=Math.random()*TAU, r=1.2+Math.random()*3.2; x=H.x+Math.cos(a)*r; z=H.z+Math.sin(a)*r; } if(!cellFree(x,z)){ x=H.x; z=H.z; } hzSpawn(x,z,{tele:1.1+i*0.22,life:2.4,r:1.3,dmg:17*dm,tick:5*dm,c:0xffc050,c2:0xfff0b0}); } Audio.play('throw'); recover(1.2); } break;
  case 'novaWind': tele(b.x,b.z,2.0,1-b.t/b.windT); turn(5); if(b.t<=0){ b.tele.g.visible=false; b.st='nova'; b.waves=P2?4:3; b.t=0; b.gap=Math.random()*TAU; } break;
  case 'nova': if(b.t<=0){ const w=0.34; gapRing(b.x,b.z,14*dm,P2?5.4:4.8,13,[b.gap,b.gap+PI*2/3,b.gap+PI*4/3],w); b.gap+=0.7; Audio.play('roar'); addShake(0.12); b.waves--; b.t=P2?0.6:0.72; if(b.waves<=0) recover(1.2); } break;
  case 'pullWind': tele(b.x,b.z,7.5,1-b.t/b.windT); turn(5); if(b.t<=0){ b.st='pull'; b.t=1.3; b.windT=1.3; Audio.play('roar'); } break;
  case 'pull': { const u=b.t/b.windT; tele(b.x,b.z,7.5*(0.35+0.65*u),1-u); if(d>2.2&&d<9){ const k=(5.2*dt)/d, nx=H.x-dx*k, nz=H.z-dz*k; if(cellFree(nx,H.z)) H.x=nx; if(cellFree(H.x,nz)) H.z=nz; }
    if(b.t<=0){ b.tele.g.visible=false; addShake(0.6); Audio.play('bomb'); burst(b.x,0.8,b.z,0xfff0b0,3,0.35); if(d<2.8) bossHit(24*dm,b.x,b.z,10); shockRing(b.x,b.z,20*dm,7.5,9); recover(1.3); } break; }
  case 'blinkWind': { tele(b.tx,b.tz,1.6,1-b.t/b.windT); turn(5); if(b.t<=0){ burst(b.x,1,b.z,0xffe08a,1.8,0.3); b.x=b.tx; b.z=b.tz; b.vx=0; b.vz=0; b.tele.g.visible=false; burst(b.x,1,b.z,0xffe08a,2.4,0.4); Audio.play('swing'); b.st='blinkFire'; b.t=0.3; } break; }
  case 'blinkFire': turn(8); if(b.t<=0){ const n=P2?9:6; const fa=Math.atan2(H.x-b.x,H.z-b.z); for(let i=0;i<n;i++){ const a=fa+(i/(n-1)-0.5)*(P2?1.5:1.0); fireOrb(b.x+Math.sin(a)*1.4,b.z+Math.cos(a)*1.4,Math.sin(a),Math.cos(a),8.0,12*dm); } Audio.play('throw'); recover(1.0); } break;
  case 'recover': if(b.t<=0){ b.st='walk'; b.t=(P2?0.7:1.0)+Math.random()*0.8; } break;
  }
  return [tvx,tvz]; }

function simBoss(dt){ const b=boss; if(b.dead){ b.dieT+=dt; return; } b.flash=Math.max(0,b.flash-dt*5); if(!b.active) return; const dx=H.x-b.x, dz=H.z-b.z, d=Math.hypot(dx,dz); b.t-=dt*((b.st==='recover'||b.st==='walk')?1/(FR.bossCd||1):1); const BK0=FR.boss||1, BK=BK0*bossMul(BK0);
  if(!b.phase2&&b.hp<b.max*0.5){ b.phase2=true; if(b.o.setPhase&&b.kind!=='remnant'&&b.kind!=='colophon') b.o.setPhase(1); host('bossPhase',true); Audio.play('roar'); addShake(0.4); Voice.sayAny(['phase_01','phase_02'],'ambient'); }
  const spd=1.1*(b.phase2?1.9:1.4)*(b.variant?1.25:1)*(b.kind==='king'&&b.phase2?1.2:1); let tvx=0,tvz=0; const face=Math.atan2(dx,dz);
  if(b.kind!=='warden'){ const v=(b.kind==='briar'||b.kind==='rime'||b.kind==='astro'||b.kind==='archivist'||b.kind==='prelate'||b.kind==='gardener'||b.kind==='horologist'||b.kind==='vanity'||b.kind==='conductor'||b.kind==='remnant'||b.kind==='psalmist'||b.kind==='cartographer'||b.kind==='almoner'||b.kind==='quietus'||b.kind==='palinodist'||b.kind==='regent'||b.kind==='keening'||b.kind==='keelwright'||b.kind==='lamplighter'||b.kind==='colophon')?bossY(b,dt,d,dx,dz,face,spd):bossX(b,dt,d,dx,dz,face,spd); tvx=v[0]; tvz=v[1]; } else switch(b.st){
    case 'intro': if(b.t<=0){ b.st='walk'; b.t=1.5; } break;
    case 'walk': if(d>3.2){ flowDir(b,fd); tvx=fd[0]*spd; tvz=fd[1]*spd; } b.rot=faceToward(b.rot,face,4,dt);
      if(b.t<=0||d<3.4){ b.pattern=(b.pattern+1)%2; if(d<3.6) b.pattern=0; if(b.pattern===0){ b.st='slamWind'; b.t=(b.phase2?0.85:1.1)*(b.variant?0.85:1); b.windT=b.t; Audio.play('telegraph'); b.tele.g.visible=true; } else { b.st='volleyWind'; b.t=0.75; b.waves=b.phase2?4:3; Audio.play('telegraph'); } } break;
    case 'slamWind': { const u=1-b.t/b.windT; b.tele.g.position.set(b.x,0.05,b.z); b.tele.g.scale.setScalar(2.6); b.tele.disk.scale.setScalar(u); b.rot=faceToward(b.rot,face,6,dt);
      if(b.t<=0){ b.tele.g.visible=false; addShake(0.7); Audio.play('bomb'); Rumble.play('boss'); burst(b.x,0.3,b.z,0xff4020,3.2,0.35); if(d<2.6+0.4) hurtHero((b.variant?32:26)*BK,b.x,b.z,10); shockRing(b.x,b.z,20*BK); if(b.phase2) b.extraRing=0.45; b.st='recover'; b.t=b.phase2?0.9:1.25; } break; }
    case 'volleyWind': b.rot=faceToward(b.rot,face,6,dt); if(b.t<=0){ const n=(b.phase2?14:11)+(b.variant?4:0), off=b.waves*0.27; for(let i=0;i<n;i++){ const a=off+i/n*TAU; fireOrb(b.x+Math.sin(a)*1.4,b.z+Math.cos(a)*1.4,Math.sin(a),Math.cos(a),(b.phase2?7:6)+(b.variant?1:0),(b.variant?16:13)*BK); } Audio.play('throw'); b.waves--; b.t=0.45; if(b.waves<=0){ b.st='recover'; b.t=1.1; } } break;
    case 'recover': if(b.t<=0){ b.st='walk'; b.t=1.4+Math.random(); } break; }
  if(b.extraRing!==undefined){ b.extraRing-=dt; if(b.extraRing<=0){ shockRing(b.x,b.z,18*(FR.boss||1),8.5,12); b.extraRing=undefined; } }
  const k=b.dashing?1:damp(0.15,dt); b.vx+=(tvx-b.vx)*k; b.vz+=(tvz-b.vz)*k; b.x+=b.vx*dt; b.z+=b.vz*dt; collide(b,1.0);
  const rr=b.r+0.38; if(d<rr&&d>1e-4&&H.st!=='dodge'){ H.x+=dx/d*(rr-d); H.z+=dz/d*(rr-d); } }
function simPet(dt){ P.cd-=dt; P.t-=dt; let tx,tz;
  if(P.st==='bite'&&P.target&&!P.target.dead){ tx=P.target.x; tz=P.target.z; const d=Math.hypot(tx-P.x,tz-P.z); if(d<P.target.r+0.5||P.t<=0){ if(d<P.target.r+0.7){ damageEnemy(P.target,(6+H.lvl*1.5)*(1+0.5*(H.upg.kennel||0))*Wk.biteMul()*Sk.petMul(),(tx-P.x)/(d||1),(tz-P.z)/(d||1),2,false,'pet'); Audio.play('bite'); } P.st='follow'; P.target=null; P.cd=3+Math.random()*1.5; } }
  else if(P.st==='fetch'&&P.fetch&&!P.fetch.ref.dead){ tx=P.fetch.ref.x; tz=P.fetch.ref.z; const d=Math.hypot(tx-P.x,tz-P.z); if(d<0.65||P.t<=0){ if(d<0.85){ if(P.fetch.kind==='mat') collectMat(P.fetch.ref); else pickup(P.fetch.ref); } P.st='follow'; P.fetch=null; } }
  else { P.st='follow';
    // walk back along the hero's trail ~1.6m so Wick rounds corners the way the hero did
    let acc2=0, px=H.x, pz=H.z; tx=H.x; tz=H.z; for(let i=trail.length-1;i>=0;i--){ const q=trail[i]; acc2+=Math.hypot(q[0]-px,q[1]-pz); px=q[0]; pz=q[1]; tx=px; tz=pz; if(acc2>1.6) break; }
    if(H.speed<0.5&&Math.hypot(tx-H.x,tz-H.z)<0.9){ const a=H.rot+PI*0.8; const ox=H.x+Math.sin(a)*1.3, oz=H.z+Math.cos(a)*1.3; if(cellFree(ox,oz)){ tx=ox; tz=oz; } }
    if(P.cd<=0){ let best=null,bd=3.2; for(const e of enemies){ if(e.dead||!e.awake) continue; const d=Math.hypot(e.x-P.x,e.z-P.z); if(d<bd){ bd=d; best=e; } } if(best&&Math.hypot(best.x-H.x,best.z-H.z)<6){ P.st='bite'; P.target=best; P.t=0.6; } } if(P.st==='follow'){ const ft=Wk.pickFetchTarget(); if(ft){ P.st='fetch'; P.fetch=ft; P.t=1.8; } } }
  const ex=tx-P.x, ez=tz-P.z, d=Math.hypot(ex,ez); if(d>14){ P.x=H.x; P.z=H.z; P.px=P.x; P.pz=P.z; }
  const maxS=P.st==='bite'?10:(P.st==='fetch'?9.2:7.5); const want=d>0.25?Math.min(maxS,d*4.2):0; const tvx=d>0?ex/d*want:0, tvz=d>0?ez/d*want:0; const k=damp(0.11,dt); P.vx+=(tvx-P.vx)*k; P.vz+=(tvz-P.vz)*k;
  P.x+=P.vx*dt; P.z+=P.vz*dt; collide(P,0.28); P.speed=Math.hypot(P.vx,P.vz);
  if(P.speed>0.4) P.rot=faceToward(P.rot,Math.atan2(P.vx,P.vz),10,dt); else P.rot=faceToward(P.rot,Math.atan2(H.x-P.x,H.z-P.z),3,dt); }

// ---------------- states: death, descend, level panel ----------------
function die(reason){ if(state==='dead'||state==='cutscene') return; if(CUT_OK&&Cutscene.enabled&&!reason.cs){ const dT0=performance.now(); playCut('death',(why)=>{ die({cs:1,r:reason,vid:why!=='skip'||performance.now()-dT0>=2500}); }); return; } const vidPlayed=!!(reason&&reason.vid); if(reason&&reason.cs) reason=reason.r; state='dead'; Audio.play('death'); Audio.sting('death'); achieve('death');
  if(!vidPlayed) Voice.sayAny(reason==='sealed'?['sealed_1','sealed_2']:['death_1','death_2'],'high');
  if(descent){ descentOver(reason); return; }
  const pool=HOST[reason==='sealed'?'sealed':'death']; el.deadTxt.textContent='“'+pool[(Math.random()*pool.length)|0]+'”';
  flushMeta(); if(hardcore){ storeRemove(SAVE_KEY); }
  el.deadStats.textContent=(hardcore?'☠ HARDCORE RUN OVER — the save is gone. ':'')+'Floor '+floorN+' · Level '+H.lvl+' · '+stats.kills+' kills · '+Math.round(stats.dmg)+' damage · '+H.gold+' gold'; el.dead.classList.add('show'); refreshTitle(); }
ACH.death={name:'Participation Trophy',desc:'Died on live television. The replay is already trending.',rew:'Respect (none)'};
let fadeT=0, fadeCb=null;
function fadeTo(cb){ fadeT=0.0001; fadeCb=cb; el.fade.style.opacity=1; }
let wonSceneDone=false;
function finishWin(){ if(CUT_OK&&Cutscene.enabled&&!wonSceneDone){ wonSceneDone=true; const vT0=performance.now(); playCut('victory',(why)=>{ if(why==='skip'&&performance.now()-vT0<2500) Voice.say('victory_1','high'); finishWin(); }); return; } state='won'; Audio.sting('clear'); if(!wonSceneDone||!CUT_OK||!Cutscene.enabled) Voice.say('victory_1','high'); el.winTxt.textContent='“'+HOST.seasonDone[0]+'”';
  { const m=META; m.wins++; m.dsc=1; if(hardcore) m.hcWins++; m.ng=Math.min(9,Math.max(m.ng,ngLvl+1)); m.carry={weapon:cleanItem(H.weapon),armor:cleanItem(H.armor),trinket:cleanItem(H.trinket),lvl:H.lvl,str:H.str,dex:H.dex,con:H.con,pts:H.pts,runes:cleanRunes(H.runes),sk:{...(H.sk||{})},sp:H.sp|0,wick:cleanWick(H.wick)}; saveMeta(m); el.winTxt.textContent+='  NEW GAME+'+m.ng+' UNLOCKED — your gear and level carry over. THE REMAINDER (ENDLESS DESCENT) UNLOCKED.'+(hardcore?' Hardcore clear!':''); } el.win.classList.add('show'); }
function descend(){ if(fadeCb) return; Audio.play('stairs');
  if(inSafe){ if(stairScenePending) return; if(!stairSceneShown&&CUT_OK&&Cutscene.enabled){ stairSceneShown=true; stairScenePending=true; playCut('stairwell',()=>{ stairScenePending=false; descend(); }); return; } const d=depth; if(descent) dsTicketRetry(); fadeTo(()=>{ buildLevel(d); nearStairsSaid=false; }); return; }
  stats.floorsCleared++; if(descent) dsClear();
  if(descent||floorN<LAST_FLOOR){ const nx=floorN+1; fadeTo(()=>{ if(nx===2) achieve('floor2'); if(SKIPSAFE) buildLevel(nx); else buildSafe(nx,true); nearStairsSaid=false; }); }
  else finishWin(); }
const LAST_FLOOR=25; // Full 25-floor season, victory after The Colophon
function newRun(opt){ opt=opt||{}; if(opt.hero) setHeroSel(opt.hero.id,opt.hero.name,opt.hero.pal); else if(!opt.keepHero){ if(TEST&&(Q.get('hero')==='f'||Q.get('hero')==='m')) setHeroSel(Q.get('hero'),Q.get('hname')||'',+(Q.get('hpal')||0)); else setHeroSel('m','',0); } descent=!!opt.descent; hardcore=descent?false:(opt.hc!==undefined?!!opt.hc:pendingHC); ngLvl=descent?0:Math.max(0,opt.ng|0); DS=descent?dsNew():null; runSeed=TEST&&Q.get('seed')?+Q.get('seed'):(Math.random()*1e6)|0; Object.assign(H,{hp:100,trophies:{},maxHp:100,en:100,lvl:1,xp:0,pts:0,str:0,dex:0,con:0,potions:3,gold:0,bag:[],trinket:null,weapon:{name:'Trusty Saw-Pipe',kind:'weapon',rarity:'common',val:12,lvl:1},armor:{name:'Hazard Vest',kind:'armor',rarity:'common',val:6},heal:0,iframe:0,hurtT:0,
    mats:{scrap:0,bone:0,cloth:0,gear:0,core:0},shards:0,runes:cleanRunes(null),sk:{},sp:0,bombs:3,bombMax:3,potMax:3,turrets:0,upg:{},wick:cleanWick(null),stash:[],buffs:{},buffsActive:{},st:'free'});
  Object.assign(stats,{kills:0,dmg:0,time:0,crates:0,floorsCleared:0}); got.clear(); audV=3; nearStairsSaid=false; if(ngLvl){ const c=META.carry, item=it=>it&&it.kind&&it.name?{kind:it.kind,rarity:RMUL[it.rarity]?it.rarity:'common',name:String(it.name),val:isFinite(it.val)?+it.val:1,lvl:1,aff:Array.isArray(it.aff)?it.aff.filter(a=>a&&AFFIX[a.k]&&isFinite(a.v)).map(a=>({k:a.k,v:+a.v})):[],...(it.unique?{unique:String(it.unique)}:{})}:null;
    if(c){ for(const k of ['weapon','armor','trinket']){ const it=item(c[k]); if(it) H[k]=it; } for(const k of ['lvl','str','dex','con','pts']) if(isFinite(c[k])) H[k]=Math.max(k==='lvl'?1:0,c[k]|0); if(c.runes){ H.runes=cleanRunes(c.runes); H.runes.boss={}; } if(c.wick) H.wick=cleanWick(c.wick); if(c.sk){ const all=Object.entries(c.sk).reduce((a,[k,v])=>a+(NODE[k]&&isFinite(v)?(v|0)*PTS[NODE[k].tier]:0),0); H.sk=cleanSk(c.sk,heroSel.id); H.sp=Math.max(0,(c.sp|0)+all-spentAll(heroSel.id==='f'?'f':'m',H.sk)); } } H.gold=150*ngLvl; }
  applyUpgrades(); recalc(); H.hp=H.maxHp;
  stairSceneShown=false; bossSceneShown={}; wonSceneDone=false;
  Minimap.init(); if(descent) dsRunStart(); if(SKIPSAFE) buildLevel(1); else buildSafe(1,true); goPlay(); if(hardcore||ngLvl) setTimeout(()=>toast((hardcore?'☠ HARDCORE — ONE LIFE. DEATH ERASES THE RUN. ':'')+(ngLvl?'NEW GAME+'+ngLvl+' — THE DARK REMEMBERS YOU':''),3),900); host(SKIPSAFE?'floorStart':'safeEnter',true); if(!TEST||Q.has('cutscenes')) maybeIntro(()=>{}); }
function goPlay(){ state='play'; for(const id of ['dres','rem','lb']) $(id).classList.remove('show'); for(const s of [el.dead,el.win,el.title]) s.classList.remove('show'); Audio.start(); lastInput=clock; }
// GD-8: an unreadable save never freezes the title: keep a copy under <key>.bad, drop it, flush the edge queue and start fresh
function badSave(key,err){ console.error('Remnant: unreadable save',err); try{ const raw=storeGet(key); if(raw) storeSet(key+'.bad',raw); storeRemove(key); }catch(e){} edge.length=0; }
function continueRun(){ const s=loadSave(); if(!s){ newRun(); return; } try{ applySave(s); Minimap.init(); buildSafe(depth,false); goPlay(); host('safeEnter',true); toast('WELCOME BACK · FLOOR '+depth+' AHEAD',2); }catch(err){ badSave(SAVE_KEY,err); newRun(); toast('SAVE COULD NOT BE READ · STARTING FRESH',3); } }
// GD-5 character select: shown before real new runs and NG+ (not in TEST unless ?charsel). Continue keeps the saved hero.
let charSel=null, selPending=null;
const SEL_ON=()=>!TEST||Q.has('charsel');
function openSelect(mode,opt){ if(!charSel){ charSel=createCharSelect({ onStart:(r,m)=>{ const p=loadHeroPref(); p.hero=r.hero; p.names=r.names; p.pals=r.pals; saveHeroPref(p);
      setHeroSel(r.hero,r.name,r.pal); const o=selPending||{}; selPending=null; state='title'; newRun({...o,hero:{id:r.hero,name:r.name,pal:r.pal}}); },
    onBack:()=>{ state='title'; descent=false; DS=null; el.title.classList.add('show'); refreshTitle(); } }); }
  selPending=opt||{}; state='charsel'; for(const sc of [el.title,el.dead,el.win,el.pause,$('rem'),$('dres')]) sc.classList.remove('show');
  const p=loadHeroPref(); if(opt&&opt.ng&&heroSel) p.hero=heroSel.id; charSel.show(mode,{hero:p.hero,names:p.names,pals:p.pals}); }
function maybeSelect(mode,opt){ if(SEL_ON()) openSelect(mode,opt); else newRun(opt); }
let lvlSel=0;
function openLevel(){ state='levelup'; el.lvl.classList.add('show'); refreshLevel(); }
function refreshLevel(){ el.lvlPts.textContent=H.pts; el.lvlRows.forEach((r,i)=>{ r.classList.toggle('sel',i===lvlSel); r.querySelector('b').textContent=[H.str,H.dex,H.con][i]; }); }
function spend(i){ if(H.pts<=0) return; H.pts--; if(i===0)H.str++; else if(i===1)H.dex++; else H.con++; recalc(); Audio.play('ui'); refreshLevel(); if(H.pts<=0) setTimeout(()=>{ if(state==='levelup') closeLevel(); },250); }
function closeLevel(){ el.lvl.classList.remove('show'); state='play'; }
el.lvlRows.forEach((r,i)=>r.addEventListener('click',()=>{ lvlSel=i; spend(i); }));
function openInv(){ state='inv'; el.inv.classList.add('show'); const row=(s,it)=>'<div class="ir '+(it?it.rarity:'')+'"><span>'+s+'</span>'+(it?itemLabel(it)+' <i>'+statTxt(it)+'</i>':'—')+'</div>';
  el.invList.innerHTML=row('WEAPON',H.weapon)+row('ARMOR',H.armor)+row('TRINKET',H.trinket)+'<div class="ir"><span>POTIONS</span>'+H.potions+' / '+H.potMax+' &nbsp; <span>BOMBS</span>'+H.bombs+' / '+H.bombMax+'</div><div class="ir"><span>GOLD</span>'+H.gold+'</div><div class="ir"><span>MATERIALS</span>'+MAT_IDS.map(m=>'<b class="mchip" style="color:'+MATS[m].css+'">'+MATS[m].name+' '+H.mats[m]+'</b>').join(' ')+'</div>'+(H.turrets>0?'<div class="ir"><span>TURRETS</span>'+H.turrets+' <button class="ub sm" data-key="Deploy">DEPLOY [T]</button></div>':'')+'<div class="ih">BAG ('+H.bag.length+'/'+BAG_MAX+')</div>'+H.bag.slice().reverse().map(it=>'<div class="ir '+it.rarity+'"><span>'+it.kind.toUpperCase()+'</span>'+itemLabel(it)+' <i>'+statTxt(it)+'</i></div>').join(''); }
// ---------------- UI input dispatch (per render frame) ----------------
function openCustom(){ const prev=state; state='custom'; el.title.classList.remove('show'); el.pause.classList.remove('show'); tc.openEditor(()=>{ state=prev; (prev==='title'?el.title:el.pause).classList.add('show'); }); }
let csPadGuardUntil=0;

// ---------------- GD-6 pause menu: RESUME / RESTART FLOOR / QUIT TO TITLE ----------------
let floorSnap=null, pConf=null, pSel=0, pNoteT=0;
const SNAP_NUM=['hp','en','lvl','xp','pts','str','dex','con','potions','gold','bombs','bombMax','potMax','turrets'];
const SNAP_DEEP=['mats','weapon','armor','trinket','bag','stash','upg','wick','buffs','trophies'];
const jclone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
// hero state as they ENTER a floor (HP, gear, gold, XP, potions, bombs, mats...), so Restart can't be used to farm or dodge costs
function takeFloorSnap(n){ const s={n,H:{},stats:{...stats},got:[...got],dl:(descent&&DS)?jclone(DS.log):null}; for(const k of SNAP_NUM) s.H[k]=H[k]; for(const k of SNAP_DEEP) s.H[k]=jclone(H[k]); floorSnap=s; }
function restoreFloorSnap(s){ if(descent&&DS&&s.dl) DS.log=jclone(s.dl); for(const k of SNAP_NUM) H[k]=s.H[k]; for(const k of SNAP_DEEP) H[k]=jclone(s.H[k]); H.trophies=H.trophies||{};
  for(const k in stats) if(!(k in s.stats)) stats[k]=0; Object.assign(stats,s.stats); got.clear(); for(const g of s.got) got.add(g);
  Object.assign(H,{heal:0,iframe:0,hurtT:0,st:'free',combo:0,atkT:0,hitDone:false,dodgeT:0,dodgeCD:0,bombCD:0,potCD:0,comboCount:0,perfect:false,vx:0,vz:0});
  applyUpgrades(); recalc(); H.hp=Math.min(H.maxHp,s.H.hp); H.en=Math.min(H.maxEn,s.H.en); }
function clearTransient(){ pendPause=false; fadeCb=null; fadeT=0; el.fade.style.opacity=0; pendingLevel=false; slowMo=0; empowered=false; hitstop=0; trauma=0; acc=0; touchHold.attack=false; act.attack=act.bomb=act.dodge=act.potion=0; keys.clear(); streak=0; streakShown=-1; if(el.streak) el.streak.classList.remove('show'); toastT=0; el.toast.style.opacity=0; el.toast.textContent=''; }
function pauseGate(){ const ab=$('pa-aband'); if(ab) ab.style.display=descent?'':'none'; const rs=$('pa-rst'), small=rs.querySelector('small'); rs.style.display=(inSafe||descent)?'none':''; const dis=!inSafe&&hardcore; rs.classList.toggle('dis',dis); rs.setAttribute('aria-disabled',dis?'true':'false'); small.textContent=dis?'DISABLED IN HARDCORE':''; small.style.display=dis?'block':'none'; }
function pauseItems(){ return pConf?['pc-yes','pc-no']:['pa-res','pa-rst','pa-aband','pa-quit'].concat(PC?['pa-exit']:[]).filter(id=>$(id)&&$(id).style.display!=='none'); }
function pauseRender(){ pauseGate(); const it=pauseItems(); pSel=Math.max(0,Math.min(it.length-1,pSel)); $('p-acts').classList.toggle('off',!!pConf); $('p-conf').classList.toggle('on',!!pConf);
  if(pConf) $('pc-msg').innerHTML=pConf==='aband'?(PC?'ABANDON THIS DESCENT?<small>The run ends here.</small>':'ABANDON THIS DESCENT?<small>The run ends here and your score so far is submitted.</small>'):pConf==='restart'?'RESTART THIS FLOOR?<small>You start it again exactly as you first entered.</small>':pConf==='exit'?'QUIT REMNANT?<small>Progress is saved.</small>':'QUIT TO TITLE?<small>'+(inSafe?'Progress is saved.':'Progress is saved at the start of this floor.')+'</small>';
  for(const id of ['pa-res','pa-rst','pa-aband','pa-quit','pa-exit','pc-yes','pc-no']) if($(id)) $(id).classList.toggle('psel',id===it[pSel]); }
function pauseOpen(){ resetTouchState(); state='pause'; pConf=null; pSel=0; pauseRender(); el.pause.classList.add('show'); holdNarrator(); try{ if(document.activeElement&&document.activeElement.blur) document.activeElement.blur(); }catch(e){} }
function resumeGame(){ pConf=null; state='play'; el.pause.classList.remove('show'); toggleBestiary(false); releaseNarrator(); }
function pauseAsk(kind){ if(kind==='restart'&&descent) return; if(kind==='restart'){ if(inSafe) return; if(hardcore){ Audio.play('ui'); toast('RESTART IS DISABLED IN HARDCORE — ONE LIFE',2.2); return; } } pConf=kind; pSel=1; pauseRender(); }  // default focus on NO
function pauseKey(c){ if($('best').classList.contains('show')) return false;
  const it=pauseItems();
  if(c==='PRestart'){ pauseAsk('restart'); return true; } if(c==='PQuit'){ pauseAsk('quit'); return true; } if(c==='PAband'){ pauseAsk('aband'); return true; } if(c==='QuitApp'&&PC){ pauseAsk('exit'); return true; }
  if(c==='PYes'){ pauseDo(); return true; }
  if(c==='PNo'){ pConf=null; pSel=0; pauseRender(); return true; }
  if(pConf&&(c==='Escape'||c==='Pad1'||c==='Pad9')){ const k=pConf; pConf=null; pSel=k==='quit'?2:1; pauseRender(); return true; }
  if(c==='ArrowLeft'||c==='ArrowUp'||c==='KeyA'||c==='KeyW'||c==='Pad14'||c==='Pad12'){ pSel=(pSel+it.length-1)%it.length; pauseRender(); Audio.play('ui'); return true; }
  if(c==='ArrowRight'||c==='ArrowDown'||c==='KeyD'||c==='KeyS'||c==='Pad15'||c==='Pad13'){ pSel=(pSel+1)%it.length; pauseRender(); Audio.play('ui'); return true; }
  if(c==='Enter'||c==='Space'||c==='Pad0'){ const id=it[pSel]; Audio.play('ui'); if(id==='pa-res') resumeGame(); else if(id==='pa-rst') pauseAsk('restart'); else if(id==='pa-quit') pauseAsk('quit'); else if(id==='pa-aband') pauseAsk('aband'); else if(id==='pa-exit') pauseAsk('exit'); else if(id==='pc-yes') pauseDo(); else if(id==='pc-no'){ pConf=null; pSel=0; pauseRender(); } return true; }
  return false; }
function pauseDo(){ const k=pConf; pConf=null; if(k==='restart') restartFloor(); else if(k==='quit') quitToTitle(); else if(k==='aband') abandonRun(); else if(k==='exit'){ quitToTitle(); pcQuit(); } }
let titleSel=-1, titleQuitT=-99;
function titleItems(){ const ids=['t-intro','t-rem']; if($('t-cont')&&$('t-cont').style.display!=='none') ids.push('t-cont'); ids.push('t-new'); if($('t-ng')&&$('t-ng').style.display!=='none') ids.push('t-ng'); ids.push('t-mode'); if(PC){ ids.push('t-settings'); ids.push('t-quit'); } return ids.filter(id=>$(id)); }
function titleDefaultSel(){ const it=titleItems(); const want=loadSave()?'t-cont':'t-new'; const i=it.indexOf(want); return i>=0?i:0; }
function titleRender(){ const it=titleItems(); if(!it.length) return; if(titleSel<0||titleSel>=it.length) titleSel=titleDefaultSel(); for(const id of ['t-intro','t-rem','t-cont','t-new','t-ng','t-mode','t-settings','t-quit']) if($(id)) $(id).classList.toggle('tsel',id===it[titleSel]); }
function titleActivate(id){ if(id==='t-intro'){ Audio.start(); playCut('intro',()=>{},true); } else if(id==='t-rem') openRem(); else if(id==='t-cont') continueRun(); else if(id==='t-new'){ if(loadSave()&&clock-newConfirmT>3){ newConfirmT=clock; refreshTitle(); } else maybeSelect('new',{}); } else if(id==='t-ng'){ const m=META; if(m.ng>0) maybeSelect('ng',{ng:m.ng}); } else if(id==='t-mode'){ pendingHC=!pendingHC; refreshTitle(); } else if(id==='t-settings') toggleSettings(); else if(id==='t-quit'){ if(clock-titleQuitT>3){ titleQuitT=clock; toast('PRESS AGAIN TO QUIT',1.6); } else pcQuit(); } }
for(const b of document.querySelectorAll('#pause .pa')){ b.addEventListener('pointermove',()=>{ if(state!=='pause') return; const i=pauseItems().indexOf(b.id); if(i>=0&&i!==pSel){ pSel=i; pauseRender(); } }); b.addEventListener('click',()=>b.blur()); }
function restartFloor(){ if(!floorSnap||inSafe||hardcore||descent){ resumeGame(); return; } const n=floorSnap.n, snap=floorSnap;
  el.pause.classList.remove('show'); toggleBestiary(false); clearTransient(); restoreFloorSnap(snap); state='play';
  buildLevel(n); nearStairsSaid=false; lastInput=clock; el.fade.style.opacity=1; fadeT=0.0001; Audio.play('stairs'); toast('FLOOR '+n+' RESTARTED',2); }
function quitToTitle(){ clearTransient(); el.pause.classList.remove('show'); toggleBestiary(false); pConf=null;
  // save the way the game already does: safe house = as is; mid-floor = the state the floor was entered with (so Continue resumes in the safe house before this floor)
  if(!inSafe&&floorSnap) restoreFloorSnap(floorSnap); saveGame(); toTitleScreen(); }
function toTitleScreen(){ Audio.setMode('none'); state='title'; descent=false; DS=null; for(const id of ['dres','rem','lb']) $(id).classList.remove('show'); hardcore=false; ngLvl=0; H.upg={}; H.turrets=0; H.buffs={}; H.buffsActive={}; H.heal=0; H.st='free';
  buildSafe(1,false); for(const s of [el.dead,el.win,el.lvl,el.inv]) if(s) s.classList.remove('show'); el.title.classList.add('show'); refreshTitle(); updateHeroLabels(); cam.tx=H.x; cam.tz=H.z; window.__sceneTris=undefined; lastInput=clock; newConfirmT=-99; }
function handleEdges(){ try{ handleEdges0(); }catch(err){ console.error(err); } edge.length=0; } // GD-8: a throwing handler can no longer replay the same press every frame
function handleEdges0(){ for(const c of edge){
  // a gamepad press that skipped a cutscene must not also act on the screen that follows (e.g. retry on the win screen)
  if(c.startsWith('Pad')&&performance.now()-(window.__csEndedAt||-1e9)<2500) continue;
  if(state==='cutscene'){ if(['Escape','Enter','Space','Pad0','Pad1','Pad9'].includes(c)) Cutscene.skip(); continue; }
  if(state==='charsel'){ if(charSel) charSel.key(c); continue; }
  if(c==='Customize'){ if(tc&&(state==='title'||state==='pause')) openCustom(); continue; }
  if(c==='WatchIntro'){ if(state==='title'){ Audio.start(); playCut('intro',()=>{},true); } continue; }
  if(state==='custom') continue;
  if(c==='KeyM'){ toast(Audio.toggleMute()?'SOUND OFF':'SOUND ON',1.2); Voice.onMuteChanged(); continue; }
  if(!PC&&(c==='Backquote'||c==='F1')){ el.dbg.classList.toggle('show'); continue; }
  if(state==='rem'){ remKey(c); continue; } if(state==='lb'){ if(PC){ closeLb(); continue; } lbKey(c); continue; } if(state==='dead'&&descent){ dresKey(c); continue; }
  if(state==='title'){ if($('settings').classList.contains('show')){ if(settingsKey(c)) continue; if(c==='Escape'||c==='Pad1'){ toggleSettings(false); continue; } continue; } if(c==='Settings'&&PC){ toggleSettings(); continue; } if(c==='QuitApp'&&PC){ titleActivate('t-quit'); continue; } if(c==='Remainder'){ openRem(); continue; } if(c==='ArrowUp'||c==='KeyW'||c==='Pad12'||c==='ArrowLeft'||c==='KeyA'||c==='Pad14'){ const it=titleItems(); titleSel=(titleSel+it.length-1)%it.length; titleRender(); Audio.play('ui'); continue; } if(c==='ArrowDown'||c==='KeyS'||c==='Pad13'||c==='ArrowRight'||c==='KeyD'||c==='Pad15'){ const it=titleItems(); titleSel=(titleSel+1)%it.length; titleRender(); Audio.play('ui'); continue; } if(c==='Enter'||c==='Space'||c==='Pad0'||c==='Pad9'){ titleActivate(titleItems()[titleSel]|| (loadSave()?'t-cont':'t-new')); continue; } if(c==='Mouse0'){ if(loadSave()) continueRun(); else maybeSelect('new',{}); } else if(c==='Continue') continueRun(); else if(c==='Mode'||c==='KeyH'){ pendingHC=!pendingHC; refreshTitle(); } else if(c==='NGPlus'||c==='KeyG'){ const m=META; if(m.ng>0) maybeSelect('ng',{ng:m.ng}); } else if(c==='NewRun'||c==='KeyN'||c==='Pad2'){ if(loadSave()&&clock-newConfirmT>3){ newConfirmT=clock; refreshTitle(); } else maybeSelect('new',{}); } else if(c==='WatchIntro'){ Audio.start(); playCut('intro',()=>{},true); } continue; }
  if(state==='dead'||state==='won'){ if(c==='Retry'||((c==='Enter'||c==='Pad0'||c==='Pad9'||c==='KeyR')&&loadSave())) continueRun(); else if(c==='NewRun'||c==='KeyN'||c==='Pad2'||c==='Enter'||c==='Pad0'||c==='Pad9'||c==='KeyR') maybeSelect('new',{}); continue; }
  if(state==='station'){ stationKey(c); continue; }
  if(state==='pause'){ if(c==='Settings'){ toggleSettings(); continue; } if(c==='QuitApp'&&PC){ pauseAsk('exit'); continue; } if($('settings').classList.contains('show')){ if(settingsKey(c)) continue; if(c==='Escape'||c==='Pad1'){ toggleSettings(false); continue; } continue; } if(c==='Bestiary'||c==='KeyB'||c==='Pad3'){ toggleBestiary(); continue; } if((c==='Escape'||c==='Pad1')&&$('best').classList.contains('show')){ toggleBestiary(false); continue; } if($('best').classList.contains('show')&&bestKey(c)) continue; if(pauseKey(c)) continue; if(c==='Escape'||c==='Pad9'||c==='Pad1'||(c==='Enter'&&$('best').classList.contains('show'))) resumeGame(); continue; }
  if(state==='runes'){ const r=Rn.key(c); if(r==='close') closeRunes(); else if(r==='stats'){ closeRunes(); openLevel(); } else if(r==='skills'){ closeRunes(); openSkills(); } continue; }
  if(state==='skills'){ const r=Sk.key(c); if(r==='close') closeSkills(); else if(r==='stats'||r==='prev'){ closeSkills(); openLevel(); } else if(r==='runes'||r==='next'){ closeSkills(); openRunes(); } continue; }
  if(state==='levelup'&&(c==='Tab'||c==='Pad5'||c==='HsSkills'||c==='KeyK')){ closeLevel(); openSkills(); continue; }
  if(state==='levelup'&&(c==='Pad4'||c==='HsRunes'||c==='KeyR')){ closeLevel(); openRunes(); continue; }
  if(state==='levelup'&&c==='HsStats') continue;
  if(state==='levelup'){ if(c==='Digit1')spend(0); if(c==='Digit2')spend(1); if(c==='Digit3')spend(2); if(c==='ArrowUp'||c==='KeyW'||c==='Pad12'){ lvlSel=(lvlSel+2)%3; refreshLevel(); } if(c==='ArrowDown'||c==='KeyS'||c==='Pad13'){ lvlSel=(lvlSel+1)%3; refreshLevel(); } if(c==='Enter'||c==='Pad0') spend(lvlSel); if(c==='Escape'||c==='KeyL'||c==='Pad1'||c==='Pad8') closeLevel(); continue; }
  if(state==='inv'){ if(c==='Deploy'||c==='KeyT'){ state='play'; el.inv.classList.remove('show'); deployTurret(); } else if(c==='KeyI'||c==='Escape'||c==='Pad1'||c==='Pad8'){ state='play'; el.inv.classList.remove('show'); } continue; }
  if(state!=='play') continue;
  if(Ev.cardOpen){ if(Ev.key(c)) continue; }
  if(c==='Escape'||c==='Pad9'){ if(!(fadeCb||performance.now()-(window.__csEndedAt||-1e9)<600)) pauseOpen(); continue; } // GD-8: no pause while a fade is pending or within 600 ms of a cutscene ending
  if(c==='KeyL'||c==='Pad8'){ openLevel(); continue; } if(c==='KeyI'){ openInv(); continue; }
  if(c==='Interact'||c==='KeyF'||((c==='KeyE'||c==='Pad0')&&inSafe&&nearStation)||(c==='Pad0'&&Ev.nearHero())){ if(inSafe&&nearStation) openStation(nearStation.id); else if(Ev.nearHero()) Ev.openCard(); continue; }
  if(c==='KeyT'||c==='Pad13'){ deployTurret(); continue; }
  if(c==='Mouse0'||c==='KeyJ'||c==='Pad0'||c==='Pad7'||c==='Digit1') act.attack=T.buffer;
  if(c==='Space'||c==='Pad1'||c==='Digit3') act.dodge=T.buffer;
  if(c==='Mouse2'||c==='Digit2'||c==='KeyK'||c==='Pad2'||c==='Pad6') act.bomb=T.buffer;
  if(c==='KeyE'||c==='Digit4'||c==='Pad3'){ if(Rumble.cfg.healMode!=='hold') act.potion=T.buffer; }
  if(c==='KeyP'){ setOutline(!OUTLINE); toast(OUTLINE?'OUTLINES ON':'OUTLINES OFF',1.2); }
  if(c==='KeyG'){ postMat.uniforms.grade.value=(postMat.uniforms.grade.value+1)%3; }
  if(DEBUG||debugOn){ if(c==='F6') dbgTeleport('boss'); if(c==='F7'){ H.god=!H.god; toast('GOD '+(H.god?'ON':'OFF')); } if(c==='F8') gainXP(xpNeed(H.lvl)-H.xp); if(c==='F9') for(const e of enemies) if(!e.dead&&Math.hypot(e.x-H.x,e.z-H.z)<10) damageEnemy(e,9999,0,1,0,false,'dbg'); if(c==='F10'){ if(boss&&!boss.dead){ boss.active=true; damageEnemy(boss,9999,0,1,0,false,'dbg'); } dbgTeleport('stairs'); } }
  if(!PC&&c==='F2') { debugOn=true; toast('DEBUG KEYS ON (F6 boss · F7 god · F8 level · F9 kill · F10 stairs)',3); }
  }
  edge.length=0;
  if(state==='play'&&mouse.ldown&&clock-mouse.lastMove<99&&!Sk.charging()) { if(act.attack<=0&&H.st!=='attack') act.attack=0.05; }
  if(state==='play'&&pad.btn[0]&&!Sk.charging()&&H.st!=='attack'&&act.attack<=0&&!(inSafe&&nearStation)) act.attack=0.05;
  if(state==='play'&&touchHold.attack&&!Sk.charging()&&H.st!=='attack'&&act.attack<=0) act.attack=0.05; }
let debugOn=false;
function dbgTeleport(where){ if(where==='boss'&&boss){ H.x=Math.floor(boss.x-L.pit.dir*5)+0.5; H.z=Math.floor(boss.z)+0.5; if(boss.dead) H.z+=0.01; } else if(where==='stairs'){ H.x=L.pit.dir>0?L.pit.x0-0.5:L.pit.x1+0.5; H.z=L.pit.cz; } else if(where&&where.x!==undefined){ H.x=where.x; H.z=where.z; }
  for(let k=0;k<12&&!cellFree(H.x,H.z);k++){ H.x+=(L.stairs.cx-H.x)*0.3; H.z+=(L.stairs.cz-H.z)*0.3; } H.px=H.x; H.pz=H.z; P.x=P.px=H.x-0.8; P.z=P.pz=H.z+0.8; trail.length=0; cam.tx=H.x; cam.tz=H.z; cam.vx=cam.vz=0; computeFlow(); }
function startGame(){ if(loadSave()) continueRun(); else newRun(); }
// ---------------- camera ----------------
const cam={yaw:0.42,pitch:THREE.MathUtils.degToRad(54),dist:13.2,zoomT:13.2,zv:0,tx:0,tz:0,vx:0,vz:0,lx:0,lz:0,lvx:0,lvz:0};
function smoothDamp(cur,target,vel,st,dt,key){ const o=2/st, x=o*dt, e=1/(1+x+0.48*x*x+0.235*x*x*x); const ch=cur-target; const tmp=(vel[key]+o*ch)*dt; vel[key]=(vel[key]-o*tmp)*e; return target+(ch+tmp)*e; }
const camVel={x:0,z:0,lx:0,lz:0,d:0};
const mouseWorld={x:0,z:0,ok:false}; const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), ground=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function updateCamera(dt,hx,hz){ // runs at render rate on interpolated positions -> no stutter
  if(!Number.isFinite(hx)||!Number.isFinite(hz)){ hx=_safeX; hz=_safeZ; }
  if(!Number.isFinite(cam.tx)||!Number.isFinite(cam.tz)||!Number.isFinite(cam.dist)||!Number.isFinite(cam.lx)||!Number.isFinite(cam.lz)){ cam.tx=hx; cam.tz=hz; cam.lx=cam.lz=0; cam.dist=cam.zoomT; for(const k in camVel) camVel[k]=0; } // NaN guard
  const lt=clamp(T.lookK,0,1); let lx=H.vx*lt, lz=H.vz*lt; const lm=Math.hypot(lx,lz); if(lm>T.lookMax){ lx*=T.lookMax/lm; lz*=T.lookMax/lm; }
  cam.lx=smoothDamp(cam.lx,lx,camVel,T.lookSmooth,dt,'lx'); cam.lz=smoothDamp(cam.lz,lz,camVel,T.lookSmooth,dt,'lz');
  // boss fight framing: ease the view toward the boss and pull back a little so the whole Warden fits (more on short phone screens)
  const bf=(boss&&boss.active&&!boss.dead&&state==='play')?1:0; cam.bf=(cam.bf||0)+(bf-(cam.bf||0))*Math.min(1,dt*2.5);
  let bx=0,bz=0; if(cam.bf>0.001&&boss){ bx=boss.x-hx; bz=boss.z-hz; const bd=Math.hypot(bx,bz); const k=Math.min(1,4.5/Math.max(0.001,bd))*(boss.kind==='cantor'||boss.kind==='king'?0.62:boss.kind==='briar'||boss.kind==='astro'||boss.kind==='rime'||boss.kind==='archivist'||boss.kind==='prelate'||boss.kind==='gardener'||boss.kind==='horologist'||boss.kind==='vanity'||boss.kind==='conductor'||boss.kind==='remnant'?0.7:0.46)*cam.bf; bx*=k; bz*=k; }
  const wide=innerWidth/innerHeight>1.9, phoneCam=TOUCH&&Math.min(innerWidth,innerHeight)<520, bzoom=(phoneCam?(innerHeight>innerWidth?9.0:6.0):wide?3.4:2.0)*cam.bf*(boss&&!phoneCam&&(boss.kind==='vanity'||boss.kind==='conductor'||boss.kind==='remnant')?2.6:boss&&(boss.kind==='cantor'||boss.kind==='briar'||boss.kind==='archivist'||boss.kind==='prelate'||boss.kind==='gardener'||boss.kind==='horologist'||boss.kind==='vanity'||boss.kind==='conductor'||boss.kind==='remnant')?1.95:boss&&(boss.kind==='king'||boss.kind==='astro')?1.8:boss&&boss.kind==='rime'?1.6:boss&&boss.kind!=='warden'?1.45:1);
  cam.tx=smoothDamp(cam.tx,hx+cam.lx+bx,camVel,T.camSmooth,dt,'x'); cam.tz=smoothDamp(cam.tz,hz+cam.lz+bz,camVel,T.camSmooth,dt,'z');
  if(pad.btn[4]) cam.zoomT=Math.min(26,cam.zoomT+dt*10); if(pad.btn[5]) cam.zoomT=Math.max(9,cam.zoomT-dt*10);
  cam.dist=smoothDamp(cam.dist,cam.zoomT+bzoom,camVel,T.zoomSmooth,dt,'d');
  trauma=Math.max(0,trauma-dt*1.7); const s=trauma*trauma, tt=clock*31; const sx=s*0.35*(Math.sin(tt*1.3)+Math.sin(tt*2.9)*0.5), sz=s*0.35*(Math.sin(tt*1.7+1)+Math.sin(tt*3.3)*0.5), sy=s*0.2*Math.sin(tt*2.3);
  const cp=Math.cos(cam.pitch), sp=Math.sin(cam.pitch); const tx=cam.tx+sx, tz=cam.tz+sz;
  camera.position.set(tx+Math.sin(cam.yaw)*cp*cam.dist, 0.8+sp*cam.dist+sy, tz+Math.cos(cam.yaw)*cp*cam.dist); camera.lookAt(tx,0.8,tz);
  scene.fog.near=cam.dist*0.9; scene.fog.far=cam.dist+26;
  camera.updateMatrixWorld(); ndc.set(mouse.x/innerWidth*2-1,-(mouse.y/innerHeight)*2+1); ray.setFromCamera(ndc,camera); mouseWorld.ok=!!ray.ray.intersectPlane(ground,tmpV2); if(mouseWorld.ok){ mouseWorld.x=tmpV2.x; mouseWorld.z=tmpV2.z; } }
// ---------------- render ----------------
let _hx=0,_hz=0; const ilerpA=(a,b,t)=>a+wrapA(b-a)*t;
function animHero(dt,a){ const hx=lerp(H.px,H.x,a), hz=lerp(H.pz,H.z,a); heroRoot.position.set(hx,0,hz); heroRoot.rotation.y=ilerpA(H.prot,H.rot,a);
  // locomotion: amplitude + cadence from real speed so feet don't skate
  const sn=clamp(H.speed/T.run,0,1.3); const w=smooth(0.0,0.12,sn); const amp=w*(0.35+0.65*Math.min(1,sn)); H.anim=lerp(H.anim,amp,damp(0.06,dt));
  const rate=H.st==='dodge'?0:TAU*H.speed/(2.58*Math.max(H.anim,0.22));
  hero.update(clock,dt,H.st==='dodge'?0:H.anim,rate); if(hero.scarf) Cel.animScarf(clock);
  // lean into turns + forward lean with speed
  const lean=clamp(-H.angV*T.leanK*sn,-T.leanMax,T.leanMax); H.lean=lerp(H.lean,lean,damp(0.08,dt)); rollPivot.rotation.z=H.lean; 
  // dodge roll
  if(H.st==='dodge'){ const u=clamp(H.dodgeT/T.dodgeT,0,1); const e=u<0.5?2*u*u:1-Math.pow(-2*u+2,2)/2; rollPivot.rotation.x=e*TAU; rollPivot.position.y=0.95-Math.sin(u*PI)*0.4; rollPivot.scale.set(1,1-Math.sin(u*PI)*0.15,1); }
  else { rollPivot.rotation.x=lerp(rollPivot.rotation.x%TAU,0,damp(0.03,dt)); rollPivot.position.y=0.95; rollPivot.scale.set(1,1,1); }
  // attack pose blend on top of locomotion
  const A=hero.arms[1].A, E=hero.arms[1].E, Lf=hero.arms[0].A;
  let aw=0; if(H.st==='attack'){ const dur=T.atkDur[H.combo]/atkSpd(), hit=T.atkHit[H.combo]/atkSpd(); const cv=atkCurve(H.combo,H.atkT,dur,hit,SWING2); aw=cv.aw; H.atkW=aw; H.atkS=cv.s; H.atkC=H.combo; H.atkHitT=hit; }
  H.atkBlend=lerp(H.atkBlend||0,aw,damp(SWING2?0.02:0.03,dt)); const bw=H.atkBlend;
  if(bw>0.001) applyAtkPose(hero,rollPivot,{c:H.atkC||0,s:H.atkS||0,bw,t:H.atkT,hit:H.atkHitT||0.11,v2:SWING2,attacking:H.st==='attack'});
  if(H.st!=='attack') rollPivot.rotation.y=0;
  // hurt flash / iframe flicker
  hero.group.visible=!(H.iframe>0&&H.st!=='dodge'&&((clock*20)|0)%2===0&&H.hurtT>0);
  _hx=hx; _hz=hz; }
function animEnemy(e,dt,a){ const x=lerp(e.px,e.x,a), z=lerp(e.pz,e.z,a); e.root.position.set(x,0,z); e.root.rotation.y=ilerpA(e.prot,e.rot,a);
  const dx=x-camera.position.x, dz=z-camera.position.z; const vis=dx*dx+dz*dz<900; e.root.visible=vis&&!(e.dead&&e.dieT>1.6)&&e.st!=='buried'&&e.st!=='emerge'&&!e.ghost; if(!e.root.visible) return;
  const g=e.o.group; const sp=Math.hypot(e.vx,e.vz), sn=clamp(sp/e.S.spd,0,1.5); e.animSpd=lerp(e.animSpd,sn,damp(0.1,dt)); e.ph+=dt*TAU*sp/(e.type==='skitter'?0.9:e.type==='brute'?2.2:1.5);
  e.animT=(e.animT||Math.random()*9)+dt*(e.type==='skitter'?0.15+1.1*e.animSpd:1); e.o.update(e.animT,dt);
  const lg=e.o.legs; if(lg&&e.type!=='skitter'){ const amp=clamp(e.animSpd,0,1.2); for(let i=0;i<lg.length;i++){ const s=Math.sin(e.ph+i*PI); if(e.type==='ghoul') lg[i].rotation.x=-0.5+s*0.6*amp; else if(lg[i].L){ lg[i].L.rotation.x=s*0.42*amp; lg[i].K.rotation.x=Math.max(0,-Math.sin(e.ph+i*PI+0.6))*0.8*amp; } } }
  let lx=0; if(e.st==='wind') lx=-0.28*(1-e.t/e.wind); else if(e.st==='strike') lx=0.35; else if(e.st==='hurt') lx=-0.2;
  e.lean=lerp(e.lean,lx,damp(0.05,dt)); g.rotation.x=e.lean; g.rotation.z=Math.sin(e.ph)*0.07*e.animSpd; g.position.y=Math.abs(Math.sin(e.ph))*0.07*e.animSpd;
  const f=1+e.flash*0.12; g.scale.set(f,1+e.flash*0.05,f);
  if(e.dead){ const u=clamp(e.dieT/0.6,0,1); g.rotation.x=-u*1.45; g.position.y=-Math.max(0,e.dieT-0.8)*0.8; } }
function animBoss(dt,a){ const b=boss; const x=lerp(b.px,b.x,a), z=lerp(b.pz,b.z,a); b.root.position.set(x,0,z); b.root.rotation.y=ilerpA(b.prot,b.rot,a); b.o.update(clock,dt);
  const g=b.o.group; let lx=0; if(b.st==='slamWind') lx=-0.18; else if(b.st==='recover'&&b.t>0.8) lx=0.2; b.lean=lerp(b.lean,lx,damp(0.08,dt)); g.rotation.x=b.lean; const sp=Math.hypot(b.vx,b.vz); b.ph+=dt*TAU*sp/3.2; const ba=clamp(sp/1.4,0,1); g.position.y=Math.abs(Math.sin(b.ph))*0.12*ba; if(b.o.legs) b.o.legs.forEach((l,i)=>{ const s=Math.sin(b.ph+i*PI); l.L.rotation.x=s*0.32*ba; l.K.rotation.x=Math.max(0,-Math.sin(b.ph+i*PI+0.6))*0.5*ba; });
  const s=b.sc*(1+b.flash*0.04); g.scale.setScalar(s);
  if(b.dead){ const u=clamp(b.dieT/1.4,0,1); g.rotation.z=u*1.3; g.position.y=-Math.max(0,b.dieT-1.2)*1.2; if(b.dieT>3) b.root.visible=false; }
  if(bossFill.parent!==b.root){ b.root.add(bossFill); } bossFill.position.set(0,3,-2); bossFill.intensity=(b.variant?1.4:1)*(b.dead?Math.max(0,12-b.dieT*6):(b.active?12:7)*(1+(b.st==='slamWind'?0.6:0))); }
const _fireList=[];
function updateLights(dt){ // keep a fixed pool of 5 torch lights on the nearest torches (constant light count = no shader recompiles)
  _fireList.length=0; for(const f of W.torches){ const dx=f.pos.x-cam.tx, dz=f.pos.z-cam.tz; f.d=dx*dx+dz*dz; if(f.d<500) _fireList.push(f); } _fireList.sort((a,b)=>a.d-b.d);
  for(let i=0;i<torchLights.length;i++){ const s=torchLights[i]; const want=_fireList[i]||null; if(s.src!==want){ s.k-=dt*4; if(s.k<=0){ s.src=want; s.k=0; } } else s.k=Math.min(1,s.k+dt*3);
    if(s.src){ s.l.position.copy(s.src.pos); s.l.position.y+=0.2; const n=Math.sin(clock*13+s.src.seed)*0.5+Math.sin(clock*7.3+s.src.seed*2)*0.3; s.l.intensity=10*s.k*(0.82+0.18*n); } else s.l.intensity=0; }
  flashL.intensity=Math.max(0,flashL.intensity-dt*160);
  if(mothLights.length){ const near=[]; for(const e of enemies){ if(e.dead||e.variant!=='gloammoth') continue; const dx=e.x-cam.tx, dz=e.z-cam.tz; near.push({e,d:dx*dx+dz*dz}); } near.sort((a,b)=>a.d-b.d);
    for(let i=0;i<mothLights.length;i++){ const Lgt=mothLights[i], hit=near[i]; if(hit){ Lgt.position.set(hit.e.x,1.15,hit.e.z-0.4); Lgt.intensity=1.2; } else Lgt.intensity=0; } }
  moon.position.set(cam.tx-6,22,cam.tz+8); moon.target.position.set(cam.tx,0,cam.tz); }
// GD-5 weapon trail: sampled from the weapon after posing, only around the strike
function updateSwingTrail(dt){ if(!SWING2) return; if(swingTrail.mesh.parent!==scene) scene.add(swingTrail.mesh); _trailAcc+=dt; if(_trailAcc<1/90) return; const st=_trailAcc; _trailAcc=0;
  const h=H.atkHitT||0.11, on=H.st==='attack'&&H.atkT>h-0.04&&H.atkT<h+(H.atkC===2?0.16:0.11);
  if(on){ heroRoot.updateMatrixWorld(true); const w=hero.weapon; _tA.set(0,0,hero.trailPts[0]); _tB.set(0,0,hero.trailPts[1]); w.localToWorld(_tA); w.localToWorld(_tB); swingTrail.add(_tA,_tB,H.atkC===2?1.15:1); }
  swingTrail.update(hitstop>0?st*0.25:st); }
function warmScene(){ if(!scene||scene.userData.cel===1) return; scene.userData.cel=1; Cel.envToon(scene,[heroRoot,pet.group,drone.group]);
  scene.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map===TEX.glow&&o.geometry.type==='PlaneGeometry'){ o.position.y=0.06; o.material.polygonOffset=true; o.material.polygonOffsetFactor=-2; o.material.polygonOffsetUnits=-4; } });
  scene.traverse(o=>{ if(o.isPointLight&&Math.abs(o.intensity-7)<0.01) o.intensity=3.5; });
}
function floorWarmTypes(){ const set=new Set(['ghoul','skitter','brute']); if(curTH){ const id=curTH.id; const v=id==='reliquary'||id==='salt'?'acolyte':id==='foundry'?'slagger':id==='bramble'?'wretch':id==='frost'||id==='keelgrave'?'sentinel':id==='observatory'||id==='quietude'?'wisp':id==='archive'||id==='lacuna'?'scribe':id==='tithe'?'penitent':id==='orchard'||id==='wake'?'revenant':id==='clock'?'automaton':id==='mirror'||id==='palinode'?'mirrorling':id==='storm'||id==='unlit'?'conduit':id==='throne'||id==='interregnum'||id==='afterword'?'oathbound':id==='almonry'?'guard':'guard'; set.add(v); }
  for(const t of MINION_PLAN(bioN)) set.add(t); if(set.has('ossuarytick')) set.add('mite'); return [...set]; }
function warmHiddenEnemy(type){ const S=SPEC[type]; if(!S||!scene) return; const o=S.make(); if(type==='gloammoth') stripModelLights(o); Cel.upgrade(type==='skitter'?'skit':type,o); const root=new THREE.Group(); root.add(o.group); o.group.scale.multiplyScalar(1.1); Cel.finish(type==='skitter'?'skit':type,o.group,(t)=>o.update(t,1/60)); o._rm=rigidMerge(o.group,o); root.visible=false; root.position.set(H.x, -40, H.z); scene.add(root); }
function warmLootBits(){ if(!scene) return; for(const kind of ['sword','gauntlet','ring','potion']){ const g=M.lootItem(kind); g.visible=false; g.position.set(H.x,-40,H.z); scene.add(g); }
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.14,4,8,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd24a).multiplyScalar(0.34),map:TEX.beam,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); beam.visible=false; scene.add(beam); }
function snapCamForWarm(){ cam.tx=H.x; cam.tz=H.z; cam.lx=cam.lz=0; updateCamera(0,H.x,H.z); updateLights(0); }
function uploadSceneTextures(sc){ sc.traverse(o=>{ const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]; for(const m of mats){ if(!m) continue; for(const k in m){ const t=m[k]; if(t&&t.isTexture) try{ renderer.initTexture(t); }catch(e){} } } }); }
function finishWarm(sc,gen){ if(gen!==compileGen||scene!==sc){ if(compileScene===sc) compileScene=null; flushHeldScenes(); return; }
  try{ uploadSceneTextures(sc); if(rt){ renderer.setRenderTarget(rt); renderer.render(sc,camera); renderer.setRenderTarget(null); renderer.render(postScene,postCam); } }catch(e){}
  if(compileScene===sc) compileScene=null; shaderReady=true; flushHeldScenes(); }
function prewarmCombat(){ if(!scene||!PC) return; warmScene();
  const hx=H.x, hz=H.z;
  for(const c of [0xffd080,0x9ff6ff,0xbfe0ff,0xff6a20,0xffe0a0,0xffffff,0xff3a10,0xc8a878,0xff6a30,0xff7a1c]) burst(hx,-30,hz,c,0.2,0.01);
  for(const f of fxList){ f.dead=true; f.t=9; f.m.visible=false; }
  const ring=shockRing(hx,hz,0,7,0.2); if(ring){ ring.done=true; ring.m.visible=false; }
  const gap=gapRing(hx,hz,0,7,0.2,[0,PI],0.4); if(gap){ gap.done=true; gap.m.visible=false; }
  if(!inSafe){ for(const t of floorWarmTypes()) try{ warmHiddenEnemy(t); }catch(e){} warmLootBits();
    if(boss&&!boss.arc){ boss.arc=sectorMesh(2.6); boss.line=lineMesh(); }
    hzSpawn(hx,-40,{tele:9,life:9}); const hz=hazards[hazards.length-1]; if(hz){ hz.done=true; hz.m.visible=false; hz.ring.visible=false; }
    throwBomb(hx,H.z,true); const bm=bombs[bombs.length-1]; if(bm){ bm.dead=true; bm.m.visible=false; }
    fireOrb(hx,-40,1,0,0,0); const ob=projs[projs.length-1]; if(ob){ ob.dead=true; ob.m.visible=false; }
  }
  snapCamForWarm();
  shaderReady=false; const gen=++compileGen; const sc=scene; compileScene=sc;
  const start=()=>{ try{ if(rt) renderer.setRenderTarget(rt); const p=renderer.compileAsync?renderer.compileAsync(sc,camera):Promise.resolve(renderer.compile(sc,camera)); renderer.setRenderTarget(null); try{ renderer.compile(postScene,postCam); }catch(e3){} Promise.resolve(p).then(()=>finishWarm(sc,gen)).catch(()=>finishWarm(sc,gen)); }catch(e){ try{ renderer.setRenderTarget(null); renderer.compile(sc,camera); }catch(e2){} finishWarm(sc,gen); } };
  start();
}
function render(dt,a){ const t0=performance.now();
  warmScene();
  animHero(state==='play'&&hitstop<=0?dt:dt*0.15,a);
  const hx=_hx, hz=_hz; const px=lerp(P.px,P.x,a), pz=lerp(P.pz,P.z,a); pet.group.position.set(px,0,pz); pet.group.rotation.y=ilerpA(P.prot,P.rot,a); pet.update(clock,dt,clamp(P.speed/6,0,1));
  { const crx=Math.cos(cam.yaw), crz=-Math.sin(cam.yaw), ctx=Math.sin(cam.yaw), ctz=Math.cos(cam.yaw); const o=Math.sin(clock*0.5)*0.35; drone.group.position.set(hx+crx*(1.9+o)+ctx*0.5,2.5+Math.sin(clock*1.3)*0.12,hz+crz*(1.9+o)+ctz*0.5); } drone.group.lookAt(hx,1.4,hz); drone.update(clock);
  const adt=hitstop>0?0:dt; for(const e of enemies) animEnemy(e,adt,a); if(boss) animBoss(adt,a);
  for(const p of projs) if(!p.dead){ p.m.position.set(lerp(p.px,p.x,a),1.0,lerp(p.pz,p.z,a)); p.m.rotation.y+=dt*6; }
  for(const r of rings) if(!r.done){ r.m.scale.setScalar(r.R); r.m.material.opacity=1-r.R/r.max; }
  for(const b of bombs) if(!b.dead){ const u=b.t/b.dur; b.m.position.set(lerp(b.sx,b.tx,u),0.6+Math.sin(u*PI)*2.2,lerp(b.sz,b.tz,u)); b.m.rotation.x+=dt*12; }
  for(const f of fxList) if(!f.dead){ f.t+=dt; const u=f.t/f.life; f.m.scale.setScalar(f.size*(0.3+0.7*Math.sqrt(u))); f.m.material.opacity=1-u; if(u>=1){ f.dead=true; f.m.visible=false; } }
  for(const it of loot) if(!it.dead){ it.g.rotation.y+=dt*1.2; it.g.position.y=0.15+Math.sin(clock*2+it.x)*0.08; }
  for(const c of crates) if(!c.dead){ if(c.sponsor){ c.g.rotation.y+=dt*0.6; c.g.position.y=0.55+Math.sin(clock*1.6)*0.08; } }
  for(const e of enemies) if(!e.dead&&e.tele.g.visible) e.tele.ring.material.opacity=0.6+0.4*Math.sin(clock*30);
  for(const u of W.updaters) u(clock,dt);
  updateCamera(dt,hx,hz); updateLights(dt); CUT.uHero.value.set(hx,1.0,hz); updateSwingTrail(dt);
  renderer.setRenderTarget(rt); renderer.render(scene,camera); perf.calls=renderer.info.render.calls; perf.tris=renderer.info.render.triangles; renderer.setRenderTarget(null); renderer.render(postScene,postCam);
  updateLabels(dt); Ep.render(dt,clock); Rn.render(); Sk.render(); updateHud(dt); updateHost(dt); updateAch(dt); perf.render=performance.now()-t0; }
// ---------------- main loop ----------------
// which music/ambience should be playing right now (menus, pause, death and the title stay silent)
// ---------------- cutscenes ----------------
const CUT_OK=(!TEST||Q.has('cutscenes')) && !Q.has('nocut');
let csPadTimer=0, csPadPrev={}; let stairScenePending=false; let csPrev=null, stairSceneShown=false, bossSceneShown={}, bossScenePending=false;
function csVolume(){ return Audio.muted?0:Audio.musicVol; }
function playCut(name,after,fromTitle,extra){ if(PC) adaptIgnore(2500); if(!CUT_OK||!Cutscene.enabled){ if(!(extra&&extra.card)) voiceCutFallback(name); after&&after(); return; }
  csPrev=state; state='cutscene'; Audio.setMode('none'); keys.clear(); edge.length=0;
  // gamepad skip (A / B / Start): polled on a timer so it works even if rendering is slow
  try{ const pads=navigator.getGamepads?navigator.getGamepads():[]; for(const q of pads) if(q&&q.connected) for(const i of [0,1,9]) csPadPrev[i]=!!(q.buttons[i]&&q.buttons[i].pressed); }catch(e){}
  clearInterval(csPadTimer); csPadTimer=setInterval(()=>{ if(state!=='cutscene'){ clearInterval(csPadTimer); return; } try{ const pads=navigator.getGamepads?navigator.getGamepads():[]; for(const q of pads) if(q&&q.connected) for(const i of [0,1,9]){ const d=!!(q.buttons[i]&&q.buttons[i].pressed); if(d&&!csPadPrev[i]){ csPadPrev[i]=true; Cutscene.skip(); } else if(!d) csPadPrev[i]=false; } }catch(e){} },60);
  const csT0=performance.now();
  const ok=Cutscene.play(name,(why)=>{ if(!(extra&&extra.card)&&why==='skip'&&performance.now()-csT0<2500) voiceCutFallback(name); const back=csPrev; csPrev=null; if(fromTitle){ state='title'; } else if(state==='cutscene'){ state=back==='cutscene'?'play':back; } after&&after(); edge.length=0; },{volume:csVolume(),muted:Audio.muted,...(extra||{})});
  if(!ok){ state=csPrev; csPrev=null; after&&after(); } }
function maybeIntro(after){ let seen=false; try{ seen=storeGet('remnant.intro.seen')==='1'; }catch(e){}
  if(seen){ after(); return; } storeSet('remnant.intro.seen','1'); playCut('intro',after); }
function audioMode(){ if(state==='cutscene'||state==='title'||state==='pause'||state==='dead'||state==='won'||state==='custom') return 'none'; if(inSafe) return 'safe'; if(boss&&boss.active&&!stairsOpen) return 'boss'; return bioN>=10?'floor10':bioN===9?'floor9':bioN>=8?'floor8':bioN===7?'floor7':bioN===6?'floor6':bioN>=5?'floor5':bioN===4?'floor4':bioN===3?'floor3':bioN>=2?'floor2':'floor1'; }
// Music / SFX sliders (title + pause). Saved to localStorage by Audio.
for(const inp of document.querySelectorAll('.snd input')){ const m=inp.dataset.vol==='music'; inp.value=Math.round((m?Audio.musicVol:Audio.sfxVol)*100);
  inp.addEventListener('input',()=>{ if(m) Audio.setMusicVol(inp.value/100); else Audio.setSfxVol(inp.value/100); });
  inp.addEventListener('change',()=>{ Audio.start(); Audio.play('ui'); }); inp.addEventListener('click',e=>e.stopPropagation());
  inp.addEventListener('keydown',e=>{ if(e.code==='ArrowLeft'||e.code==='ArrowRight') e.stopPropagation(); }); }
let adaptN=0, adaptAcc=0; const perf={simAcc:0,stepAcc:0,renderAcc:0,rn:0,frames:new Float32Array(1200),fi:0,fn:0,sim:0,simSteps:0,render:0,calls:0,tris:0,maxSteps:0};
let last=performance.now();
function frame(now){ requestAnimationFrame(frame); let raw=(now-last)/1000; last=now; let dt=raw; if(dt>0.1) dt=0.1; if(dt<=0) dt=1/240; clock+=dt;
  perf.frames[perf.fi]=Math.max(0,raw)*1000; perf.fi=(perf.fi+1)%perf.frames.length; perf.fn++;
  pollPad(); handleEdges(); Audio.setMode(audioMode());
  if(fadeT>0){ fadeT+=dt; if(fadeT>0.45&&fadeCb){ const cb=fadeCb; fadeCb=null; cb(); } if(fadeT>0.6){ if(PC&&!shaderReady&&fadeT<3.2){ el.fade.style.opacity=1; } else { fadeT=0; el.fade.style.opacity=0; } } if(pendPause&&!fadeCb){ pendPause=false; if(state==='play') pauseOpen(); } }
  if(state==='play'&&pendingLevel&&H.st==='free'&&hitstop<=0){ pendingLevel=false; openLevel(); }
  const ts=performance.now(); let steps=0;
  const portrait=TOUCH&&innerHeight>innerWidth; document.body.classList.toggle('portrait',portrait);
  if(state==='play'&&!window.__frz){ let sdt=dt; if(slowMo>0){ slowMo-=dt; sdt=dt*0.35; } acc+=sdt; while(acc>=STEP&&steps<12){ savePrev(); sim(STEP); acc-=STEP; steps++; } if(steps>=12) acc=0; }
  else if(state==='title'){ cam.yaw=0.42+Math.sin(clock*0.1)*0.3; }
  perf.sim=performance.now()-ts; perf.simSteps=steps; perf.simAcc+=perf.sim; perf.stepAcc+=steps; perf.renderAcc+=perf.render; perf.rn++; perf.maxSteps=Math.max(perf.maxSteps,steps);
  { const want=(state==='title'&&TOUCH&&innerWidth>innerHeight*1.6)?1:0; if(want!==vOff){ if(want) camera.setViewOffset(innerWidth,innerHeight,-innerWidth*0.27,0,innerWidth,innerHeight); else camera.clearViewOffset(); vOff=want; } } // GD-8: title hero sits right of the TAP TO PLAY block on touch landscape
  render(dt,state==='play'?acc/STEP:1);
  // adaptive quality: if frames run slow (phones), lower render resolution, then drop shadows
  adaptN++; adaptAcc+=raw; if(adaptN>=90){ const avg=adaptAcc/adaptN*1000; adaptN=0; adaptAcc=0; if((PC||!TEST||Q.has('adapt'))&&state==='play') adaptJudge(avg); }
  if(PC) adaptLow=Math.min(adaptLow,RES_SCALE);
  if(el.dbg.classList.contains('show')&&(perf.fn%10===0)){ const s=perfStats(); el.dbg.textContent='fps '+(1000/s.avg).toFixed(0)+' · avg '+s.avg.toFixed(2)+'ms · p95 '+s.p95.toFixed(2)+' · sim '+perf.sim.toFixed(2)+'ms/'+steps+' steps · render '+perf.render.toFixed(1)+'ms · calls '+perf.calls+' · tris '+perf.tris+' · enemies '+enemies.filter(e=>!e.dead).length+' · pos '+H.x.toFixed(1)+','+H.z.toFixed(1)+' · v '+H.speed.toFixed(2); } }
function perfStats(n=600){ const k=Math.min(n,perf.fn,perf.frames.length); const a=[]; for(let i=0;i<k;i++) a.push(perf.frames[(perf.fi-1-i+perf.frames.length)%perf.frames.length]); a.sort((x,y)=>x-y); const avg=a.reduce((s,v)=>s+v,0)/(k||1); return {avg,p95:a[Math.floor(k*0.95)]||0,p99:a[Math.floor(k*0.99)]||0,max:a[k-1]||0,n:k}; }

// ---------------- Phase 1: safe house, materials, shop, workbench, weapon levels, saves ----------------
const BAG_MAX=16, SAVE_KEY='remnant.save.v1';
const effDmg=it=>it?it.val*(1+WEAPON.dmgPer*((it.lvl||1)-1)):0;
const armorVal=()=>(H.armor?H.armor.val:0)+Sk.armor()+Wk.armor()+4*(H.upg.plating||0)+(H.buffsActive.wax?8:0);
const cleanItem=it=>it?{kind:it.kind,rarity:it.rarity,name:it.name,val:it.val,lvl:it.lvl||1,aff:(it.aff||[]).map(a=>({k:a.k,v:a.v})),...(it.unique?{unique:it.unique}:{})}:null;
const gearScore=it=>it?(it.kind==='weapon'?effDmg(it):it.val)*(1+0.08*((it.aff&&it.aff.length)||0)):0;
const itemLabel=it=>it.name+(it.kind==='weapon'?' · Lv'+(it.lvl||1):'');
const statTxt=it=>RAR_NAME[it.rarity]+' · '+(it.kind==='weapon'?Math.round(effDmg(it))+' dmg':it.kind==='armor'?it.val+' armor':it.val+'% crit')+affTxt(it);
const sellValue=it=>Math.round(it.val*0.15*(1+0.3*((it.lvl||1)-1))); // GD-8: val already contains the rarity multiplier (was val*RMUL*2)
const buyValue=it=>Math.round((it.kind==='weapon'?it.val*3:it.kind==='armor'?it.val*3.6:it.val*13)*RMUL[it.rarity]*1.25);
function stow(it){ if(H.bag.length>=BAG_MAX) return false; H.bag.push(cleanItem(it)); return true; }
// Gear rarity tiers: common / rare / epic / relic (saved as 'legendary' so old saves load). Rare+ items roll random affixes.
const AFFIX={fury:{name:'Fury',fmt:v=>'+'+v+'% dmg',lo:4,hi:9},crit:{name:'Keen',fmt:v=>'+'+v+'% crit',lo:2,hi:5},leech:{name:'Leech',fmt:v=>v+'% lifesteal',lo:1,hi:3},vigor:{name:'Vigor',fmt:v=>'+'+v+' max HP',lo:8,hi:20},ward:{name:'Ward',fmt:v=>'-'+v+'% dmg taken',lo:3,hi:7},greed:{name:'Greed',fmt:v=>'+'+v+'% gold',lo:6,hi:15}};
const AFF_N={common:0,rare:1,epic:2,legendary:3}, RAR_NAME={common:'COMMON',rare:'RARE',epic:'EPIC',legendary:'RELIC'};
function rollAffixes(rar,R=Math.random){ const keys=Object.keys(AFFIX), out=[]; const tier=1+0.5*(['common','rare','epic','legendary'].indexOf(rar)-1); for(let i=0;i<AFF_N[rar];i++){ let k; do{ k=keys[(R()*keys.length)|0]; }while(out.some(a=>a.k===k)); const A=AFFIX[k]; out.push({k,v:Math.round((A.lo+R()*(A.hi-A.lo))*Math.max(1,tier))}); } return out; }
const affTxt=it=>(it&&it.aff&&it.aff.length)?' · '+it.aff.map(a=>AFFIX[a.k]?AFFIX[a.k].fmt(a.v):'').join(' · '):'';
function affSum(k){ let s=0; for(const it of [H.weapon,H.armor,H.trinket]) if(it&&it.aff) for(const a of it.aff) if(a.k===k) s+=a.v; return s; }
let wpnRerolls=0;
// Run modes: Hardcore (one life, save wiped on death, +25% gold/xp) and New Game+ (carry gear/level, tougher dungeon)
const META_KEY='remnant.meta.v1';
function loadMeta(){ try{ const m=JSON.parse(storeGet(META_KEY)||'null')||{}; return {ng:Math.max(0,Math.min(9,m.ng|0)),carry:m.carry&&typeof m.carry==='object'?m.carry:null,hcWins:m.hcWins|0,wins:m.wins|0,best:m.best||{},dsc:m.dsc?1:0,dseen:m.dseen?1:0,druns:m.druns|0,dbest:(m.dbest&&typeof m.dbest==='object')?{score:m.dbest.score|0,depth:m.dbest.depth|0,t:+m.dbest.t||0}:null}; }catch(e){ return {ng:0,carry:null,hcWins:0,wins:0,best:{},dsc:0,dseen:0,druns:0,dbest:null}; } }
function saveMeta(m){ storeSet(META_KEY,JSON.stringify(m)); }
let hardcore=false, ngLvl=0, pendingHC=false;
// GD-5 hero identity: which hero, the player's name, palette. Saved with the run (old saves -> male Flintlock).
let heroSel={id:'m',name:'Flintlock',pal:0};
const HERO_KEY='remnant.hero.v1';
function loadHeroPref(){ try{ const p=JSON.parse(storeGet(HERO_KEY)||'null'); if(p&&typeof p==='object') return {hero:p.hero==='f'?'f':'m',names:p.names||{},pals:p.pals||{}}; }catch(e){} return {hero:'m',names:{},pals:{}}; }
function saveHeroPref(p){ storeSet(HERO_KEY,JSON.stringify(p)); }
function buildHeroF(){ if(heroF) return heroF; heroF=makeHeroF({palette:'oxblood'}); const lampF=new THREE.PointLight(0xffb066,7,8,1.6); heroF.lamp.add(lampF);
  heroF.lamp.traverse(o=>{ if(o.isPointLight) o.intensity=0.2; if(o.isSprite){ o.material.opacity=0.22; o.scale.multiplyScalar(0.5); } if(o.isMesh&&o.material.isMeshBasicMaterial) o.material.color.multiplyScalar(0.45); });
  heroF.group.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); heroF.group.position.y=-0.95; heroF.group.scale.multiplyScalar(1.1); rollPivot.add(heroF.group);
  const pre=new Map(); heroF.group.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color) pre.set(o,o.material.color.getHex()); });
  Cel.finish('heroF',heroF.group,(t)=>heroF.update(t,1/60,1,1)); heroF.trailPts=[1.15,1.85]; heroF.group.visible=false;
  heroF.palBase=new Map(); for(const [o,hex] of pre){ const m=o.material; if(m&&m.color&&!heroF.palBase.has(m)) heroF.palBase.set(m,{src:hex,cel:m.color.getHex()}); } return heroF; }
// palette: recolour Vesper's coat/vest/cowl/hair/skin (ashen, ember); oxblood = as built
const PAL_KEYS=['coat','coatD','vest','pants','shirt','cowl','trim','brass','skin','hair','lip','eye','boot'];
function applyHeroLook(){ const f=heroSel.id==='f'; if(f) buildHeroF();
  heroM.group.visible=!f; if(heroF) heroF.group.visible=f; HERO_ACT=f?heroF:heroM;
  if(f){ const pk=['oxblood','ashen','ember'][heroSel.pal]||'oxblood'; const pal=HEROF_PALETTES[pk], base=HEROF_PALETTES.oxblood;
    const map={}; if(pk!=='oxblood') for(const k of PAL_KEYS) if(base[k]!==undefined&&pal[k]!==undefined&&base[k]!==pal[k]) map[base[k]]=pal[k];
    for(const [m,b] of heroF.palBase){ m.color.setHex(map[b.src]!==undefined?map[b.src]:b.cel); } }
  else maleLook();
  if(wGlowRef&&hero.saw&&wGlowRef.parent!==hero.saw) hero.saw.add(wGlowRef);
  updateHeroLabels(); }
let wGlowRef=null;
// GD-6: male hero palettes (Classic = as built, Ash = cool steel/grey, Bronze = warm brass/umber). Recolours by the source colour group, base colours captured once.
let heroMPal=null; const MP_LEATHER=new Set([0x7a4b30,0x40291c,0x7b4a45,0x2d211a,0x92512c,0x6b7249,0x56593b]);
function malePalColor(c,src,pal){ const h={}; c.getHSL(h);
  if(src===0xcc2a26){ if(pal===1) c.setHSL(0.585,0.34,0.42); else c.setHSL(0.085,0.62,0.36); }
  else if(MP_LEATHER.has(src)){ if(pal===1) c.setHSL(0.6,Math.min(0.2,h.s*0.5+0.05),Math.min(0.5,h.l*1.5+0.04)); else c.setHSL(0.075,Math.max(h.s,0.4),Math.min(0.5,h.l*1.55+0.03)); }
  else if(src===0x969ca4){ if(pal===1) c.setHSL(0.6,Math.min(0.2,h.s*0.8+0.04),h.l*1.04); else c.setHSL(0.105,0.45,Math.min(0.62,h.l*1.0)); }
  else if(src===0xd9a93a){ if(pal===1) c.setHSL(0.58,0.12,0.72); else c.setHSL(0.12,0.82,0.55); } }
function maleLook(){ if(!heroMPal){ heroMPal=new Map(); for(const [o,hex] of heroSrc){ const mt=o.material; if(mt&&mt.color&&!heroMPal.has(mt)) heroMPal.set(mt,{src:hex,cel:mt.color.clone()}); } }
  for(const [mt,b] of heroMPal){ mt.color.copy(b.cel); if(heroSel.pal>0) malePalColor(mt.color,b.src,heroSel.pal); } }
function setHeroSel(id,name,pal){ heroSel={id:id==='f'?'f':'m',name:cleanName(name,id),pal:Math.max(0,Math.min(2,pal|0))}; applyHeroLook(); }
function updateHeroLabels(){ const nm=heroSel.name.toUpperCase(); for(const id of ['p-hero','d-hero','w-hero','dr-hero']){ const e=document.getElementById(id); if(e) e.textContent=nm+(heroSel.id==='f'?' · THE LANTERN VIGIL':' · THE SCRAPPER'); } const t=document.getElementById('t-hero'); if(t){ const sv=loadSave(); t.textContent=sv&&sv.hero?'SAVED HERO: '+cleanName(sv.hero.name,sv.hero.id).toUpperCase():''; } }

// Bestiary: lifetime kill log kept across runs (meta). Studied (25) / Mastered (100) minions add damage vs that kind; each boss logged adds +3% max HP; a full log adds +10% gold/XP.
const META=loadMeta();
const BEAST=[{k:'ghoul',n:'Ghoul',d:'Shambling dead of the broadcast pits. Lunges with a 3-hit claw.'},{k:'brute',n:'Brute',d:'Slow, heavy, wind-up slam. Roll through the telegraph.'},{k:'skitter',n:'Skitter',d:'Fast little biters in packs. Sweep attacks clear them.'},{k:'elite',n:'Champion',d:'Glowing elite of any kind. More health, better loot.'},
  {k:'ossuarytick',n:'Ossuary Tick',d:'Burrows, shows a dust ring, bursts up under you. Splits into two mites.'},
  {k:'gloammoth',n:'Gloam Moth',d:'Hovers out of reach, then swoops along a marked line.'},
  {k:'thurible',n:'Thurible Imp',d:'Keeps its distance and lobs a censer; the smoke slows and burns.'},
  {k:'shacklehound',n:'Shackle Hound',d:'Hunts in pairs. Circles, then lunges when you swing at something else.'},{k:'revenant',n:'Orchard Revenant',d:'Rises from the shallow graves of the Bone Orchard. Slow, heavy swings, hard to keep down.'},{k:'automaton',n:'Ossuary Automaton',d:'Brass and bone, wound tight. Strikes on a beat: learn the rhythm.'},{k:'mirrorling',n:'Mirrorling',d:'Porcelain and glass. Moves when you move, swings when you swing.'},{k:'conduit',n:'Conduit Thrall',d:'Carries the storm on its back. Watch the ring under your feet, then move.'},{k:'oathbound',n:'Oathbound',d:'Sworn to the throne. The tower shield turns frontal blows: get behind it.'},{k:'reflection',n:'Glass Reflection',d:'A piece of the Vanity that walked out of the mirror. Fragile, but it shoots back.'},
  {k:'b:warden',n:'The Warden',boss:1},{k:'b:wardenV',n:'The Drowned Warden',boss:1},{k:'b:cantor',boss:1},{k:'b:smelter',boss:1},{k:'b:king',boss:1},{k:'b:briar',boss:1},{k:'b:rime',boss:1},{k:'b:astro',boss:1},{k:'b:archivist',boss:1},{k:'b:prelate',boss:1},{k:'b:gardener',boss:1},{k:'b:horologist',boss:1},{k:'b:vanity',boss:1},{k:'b:conductor',boss:1},{k:'b:remnant',boss:1},{k:'b:psalmist',boss:1},{k:'b:cartographer',boss:1},{k:'b:almoner',boss:1},{k:'b:quietus',boss:1},{k:'b:palinodist',boss:1},{k:'b:regent',boss:1},{k:'b:keening',boss:1},{k:'b:keelwright',boss:1},{k:'b:lamplighter',boss:1},{k:'b:colophon',boss:1}];
let metaDirty=false;
function bestN(k){ return META.best[k]|0; }
function bestDmg(e){ const n=bestN(e.elite?'elite':e.type); return 1+(n>=100?0.10:n>=25?0.05:0); }
function bossesLogged(){ return BEAST.filter(b=>b.boss&&bestN(b.k)>0).length; }
function bestComplete(){ return BEAST.every(b=>bestN(b.k)>0); }
function logKill(k,name){ META.best[k]=Math.min(1e6,bestN(k)+1); if(name) (META.names=META.names||{})[k]=name; metaDirty=true; const n=META.best[k]; if(n===1&&!k.startsWith('b:')) toast('BESTIARY: NEW ENTRY — '+(BEAST.find(b=>b.k===k)||{n:k}).n.toUpperCase(),1.6); if(n===25||n===100) toast('BESTIARY: '+(BEAST.find(b=>b.k===k)||{n:k}).n.toUpperCase()+(n===25?' STUDIED (+5% dmg)':' MASTERED (+10% dmg)'),2); if(bestComplete()&&!META.complete){ META.complete=1; toast('BESTIARY COMPLETE — +10% GOLD & XP FOREVER',3); } }
function flushMeta(){ if(metaDirty){ metaDirty=false; saveMeta(META); } }
let bestTab=0;
function renderBestPowers(box){ const seenN=EP_IDS.filter(k=>bestN('eps:'+k)>0).length, killN=EP_IDS.reduce((a,k)=>a+bestN('ep:'+k),0); $('best-sum').textContent=seenN+' / '+EP_IDS.length+' POWERS MET · '+killN+' POWERED ELITES FELLED · NO POWER ON FLOOR 1, THEN ONE NEW POWER PER FLOOR'; box.innerHTML=EP_IDS.map(k=>{ const q=EP[k], seen=bestN('eps:'+k)>0; return '<div class="brow ep'+(seen?'':' unk')+'" style="--c:'+q.col+'"><b><em>'+q.ico+'</em>'+(seen?q.n:'???')+'<u>'+(seen?q.fam:'UNSEEN')+'</u></b>'+(seen?'<span>'+bestN('ep:'+k)+' felled · first on floor '+q.fl+' · '+q.mean+'</span><i><s>DOES</s> '+q.eff+'</i><i><s>SEE</s> '+q.tele+'</i><i><s>BEAT</s> '+q.ctr+'</i>':'<span>not yet met</span>')+'</div>'; }).join(''); }
function setBestTab(t){ bestTab=t?1:0; for(let i=0;i<2;i++){ const b=$('bt'+i); if(b) b.classList.toggle('on',i===bestTab); } renderBestiary(); const l=$('best-list'); if(l) l.scrollTop=0; Audio.play('ui'); }
function bestKey(c){ if(c==='BestTab0'){ setBestTab(0); return true; } if(c==='BestTab1'){ setBestTab(1); return true; } if(c==='Pad4'||c==='Pad5'||c==='Tab'||c==='KeyQ'||c==='KeyE'||c==='ArrowLeft'||c==='ArrowRight'||c==='KeyA'||c==='KeyD'||c==='Pad14'||c==='Pad15'){ setBestTab(bestTab?0:1); return true; } const l=$('best-list'); if(c==='ArrowUp'||c==='KeyW'||c==='Pad12'){ l.scrollTop-=110; return true; } if(c==='ArrowDown'||c==='KeyS'||c==='Pad13'){ l.scrollTop+=110; return true; } return false; }
function renderBestiary(){ const box=$('best-list'); if(!box) return; if(bestTab===1){ renderBestPowers(box); return; } const rows=BEAST.map(b=>{ const n=bestN(b.k), known=n>0, nm=known?(b.n||(META.names&&META.names[b.k])||b.k.slice(2)):'???'; const tier=b.boss?(known?'LOGGED · +3% max HP':'unseen boss'):(n>=100?'MASTERED · +10% dmg':n>=25?'STUDIED · +5% dmg · '+n+'/100':known?n+'/25 to study':'not yet met'); return '<div class="brow'+(known?'':' unk')+(b.boss?' boss':'')+'"><b>'+nm+'</b><span>'+(b.boss?'':'×'+n+' · ')+tier+'</span>'+(known&&b.d?'<i>'+b.d+'</i>':'')+'</div>'; }); const done=BEAST.filter(b=>bestN(b.k)>0).length; $('best-sum').textContent=done+' / '+BEAST.length+' ENTRIES · BOSSES '+bossesLogged()+'/'+BEAST.filter(b=>b.boss).length+' (+'+bossesLogged()*3+'% max HP)'+(bestComplete()?' · COMPLETE: +10% GOLD & XP':' · complete it for +10% gold & XP'); box.innerHTML=rows.join(''); }
function toggleBestiary(on){ const p=$('best'); if(!p) return; const v=on===undefined?!p.classList.contains('show'):on; p.classList.toggle('show',v); if(v) renderBestiary(); }
function frow(d){ const r={...(descent?D.descentRow(d,floorRow):floorRow(d))}; const g=1+(hardcore?0.25:0)+ngLvl*0.25+(bestComplete()?0.10:0); if(ngLvl){ r.hp*=1+0.5*ngLvl; r.dmg*=1+0.3*ngLvl; r.boss*=1+0.5*ngLvl; } if(descent&&d>15) r.hp*=D.rosterMul(d); r.gold*=g; r.xp*=g; return r; }
function modeTag(){ return (hardcore?' · ☠ HARDCORE':'')+(ngLvl?' · NG+'+ngLvl:''); }
// Boss trophies: every boss drops one; Ossian Fell forges each into a unique Relic with signature affixes.
const TROPHY={
  warden:{name:"Warden's Keyring",forge:{kind:'weapon',name:"Jailer's Keyring Flail",mul:1.15,aff:[{k:'fury',v:12},{k:'crit',v:5}]}},
  cantor:{name:"Cantor's Hymnal",forge:{kind:'trinket',name:'Hymn of the Last Verse',mul:1.2,aff:[{k:'leech',v:4},{k:'vigor',v:25}]}},
  smelter:{name:"Smelter's Heart",forge:{kind:'armor',name:'Slagforged Cuirass',mul:1.2,aff:[{k:'ward',v:10},{k:'vigor',v:30}]}},
  king:{name:'Hollow Crown Shard',forge:{kind:'weapon',name:'Crownbreaker',mul:1.25,aff:[{k:'fury',v:16},{k:'leech',v:3},{k:'crit',v:6}]}},
  briar:{name:'Matron Thorn',forge:{kind:'trinket',name:'Thorn of the Matron',mul:1.25,aff:[{k:'crit',v:8},{k:'fury',v:10}]}},
  rime:{name:'Rimefang Fang',forge:{kind:'weapon',name:'Fang of the Frozen Nave',mul:1.3,aff:[{k:'crit',v:9},{k:'fury',v:14}]}},
  astro:{name:'Starless Lens',forge:{kind:'armor',name:'Orrery Mantle',mul:1.3,aff:[{k:'ward',v:12},{k:'greed',v:25},{k:'vigor',v:30}]}},
  archivist:{name:'Drowned Folio',forge:{kind:'trinket',name:'Folio of Tides',mul:1.35,aff:[{k:'leech',v:5},{k:'greed',v:30},{k:'crit',v:6}]}},
  prelate:{name:'Ember Reliquary',forge:{kind:'weapon',name:'Tithe of Embers',mul:1.4,aff:[{k:'fury',v:20},{k:'crit',v:8},{k:'leech',v:4}]}},
  gardener:{name:'Pale Graft',forge:{kind:'armor',name:'Rootbound Hauberk',mul:1.45,aff:[{k:'ward',v:14},{k:'leech',v:5},{k:'vigor',v:40}]}},
  horologist:{name:'Stopped Mainspring',forge:{kind:'trinket',name:'The Last Hour',mul:1.5,aff:[{k:'crit',v:10},{k:'fury',v:18},{k:'greed',v:30}]}},
  vanity:{name:'Cracked Hand Mirror',forge:{kind:'trinket',name:'Mirror of Second Looks',mul:1.55,aff:[{k:'crit',v:11},{k:'leech',v:5},{k:'vigor',v:40}]}},
  conductor:{name:'Storm Baton',forge:{kind:'weapon',name:'Thunderhead',mul:1.6,aff:[{k:'fury',v:22},{k:'crit',v:10}]}},
  remnant:{name:'Remnant Crown',forge:{kind:'armor',name:"Sovereign's Last Mantle",mul:1.7,aff:[{k:'ward',v:18},{k:'vigor',v:50},{k:'greed',v:35}]}},
  psalmist:{name:'Salt Psalter',forge:{kind:'trinket',name:'Hymn of Salt & Rose',mul:1.72,aff:[{k:'crit',v:12},{k:'leech',v:6},{k:'vigor',v:45}]}},
  cartographer:{name:'Broken Astrolabe',forge:{kind:'trinket',name:'Compass of the Lacuna',mul:1.75,aff:[{k:'crit',v:13},{k:'fury',v:22},{k:'greed',v:35}]}},
  almoner:{name:'Verdigris Alms Bowl',forge:{kind:'armor',name:'Cuirass of the Almonry',mul:1.78,aff:[{k:'ward',v:20},{k:'vigor',v:55},{k:'leech',v:6}]}},
  quietus:{name:'Hushed Shroud',forge:{kind:'armor',name:'Mantle of Quietude',mul:1.82,aff:[{k:'ward',v:22},{k:'vigor',v:60},{k:'crit',v:10}]}},
  palinodist:{name:'Twin-Faced Glaive',forge:{kind:'weapon',name:'Palinode Twinblade',mul:1.85,aff:[{k:'fury',v:25},{k:'crit',v:13},{k:'leech',v:6}]}},
  regent:{name:'Copper Signet',forge:{kind:'armor',name:"Regent's Oathplate",mul:1.88,aff:[{k:'ward',v:24},{k:'vigor',v:65},{k:'fury',v:20}]}},
  keening:{name:'Vigil Tear',forge:{kind:'trinket',name:'Locket of the Long Wake',mul:1.92,aff:[{k:'leech',v:7},{k:'crit',v:14},{k:'vigor',v:60}]}},
  keelwright:{name:'Barnacled Keelbolt',forge:{kind:'weapon',name:'Keelbreaker',mul:1.96,aff:[{k:'fury',v:28},{k:'crit',v:14},{k:'ward',v:18}]}},
  lamplighter:{name:'Snuffed Wick',forge:{kind:'trinket',name:"Lamplighter's Lantern",mul:2.0,aff:[{k:'crit',v:15},{k:'fury',v:26},{k:'greed',v:40}]}},
  colophon:{name:'The Final Seal',forge:{kind:'trinket',name:'Codex of the Last Word',mul:2.1,aff:[{k:'fury',v:30},{k:'crit',v:16},{k:'ward',v:25},{k:'vigor',v:75}]}},
};
function forgeUnique(k){ const F=TROPHY[k].forge, base=F.kind==='weapon'?(10+depth*4):F.kind==='armor'?(6+depth*4):4; return {kind:F.kind,rarity:'legendary',name:F.name,val:Math.round(base*RMUL.legendary*F.mul),lvl:1,aff:F.aff.map(a=>({...a})),unique:k}; }
function temperWeapon(w,nx){ w.val=Math.round(w.val*RMUL[nx]/RMUL[w.rarity]); w.rarity=nx; if(!w.aff) w.aff=[]; const extra=rollAffixes(nx).find(a=>!w.aff.some(b=>b.k===a.k)); if(extra) w.aff.push(extra); recalc(); }
function makeGear(kind,rar){ const base=kind==='weapon'?(10+depth*4):kind==='armor'?(6+depth*4):4; return {kind,rarity:rar,name:itemName(kind,rar,Math.random),val:Math.round(base*RMUL[rar]*(0.9+Math.random()*0.25)),lvl:1,aff:rollAffixes(rar)}; }
function applyUpgrades(){ const U=H.upg; H.potMax=[3,5,7][U.pouch||0]; H.bombMax=[3,5,7][U.bombs||0]; H.potions=Math.min(H.potions,H.potMax); lamp.distance=LAMP0.d*(1+0.25*(U.lantern||0))*Sk.lightMul()*Wk.lightMul(); Wk.syncVisuals(); lamp.intensity=LAMP0.i*(1+0.18*(U.lantern||0)); }
// ---- safe house scene ----
function buildSafe(d,doSave){ if(PC) adaptIgnore(2200); Ep.reset(); Rn.reset(); Sk.reset(); Ev.reset(); Wk.resetFloor(); floorSnap=null; if(scene) releaseScene(scene,sceneKey!==null&&thKeyOf(d)!==sceneKey); sceneKey=null; inSafe=true; depth=d; floorN=d; bioN=descent?D.bio(d):d; FR=frow(d); L=safeLayout(); scene=new THREE.Scene(); scene.background=new THREE.Color(0x050405); scene.fog=new THREE.Fog(0x0a0807,18,46);
  W=buildSafehouse(scene,L); hazards=[]; enemies=[]; smokes=[]; bolts=[]; loot=[]; projs=[]; bombs=[]; rings=[]; crates=[]; fxList=[]; matDrops=[]; props=[]; caches=[]; turretsOn=[]; zaps=[]; boss=null; stairsOpen=true; nearStation=null;
  scene.add(new THREE.HemisphereLight(0x6a5a52,0x1a100c,0.9));
  moon=new THREE.DirectionalLight(0xd8c8b8,0.45); moon.castShadow=true; moon.shadow.mapSize.set(TOUCH?512:SHADOW_SIZE,TOUCH?512:SHADOW_SIZE); const sc=moon.shadow.camera; sc.left=-13; sc.right=13; sc.top=13; sc.bottom=-13; sc.near=1; sc.far=60; moon.shadow.bias=-0.00025; moon.shadow.normalBias=0.045; moon.shadow.radius=3; scene.add(moon,moon.target);
  torchLights=[]; for(let i=0;i<(TOUCH?3:5);i++){ const l=new THREE.PointLight(0xffd6a8,0,12,1.6); scene.add(l); torchLights.push({l,src:null,k:0}); }
  stairL=new THREE.PointLight(0x5fe8d0,2.2,4.5,2); stairL.position.set(L.pit.cx,-0.6,L.pit.cz); scene.add(stairL); flashL=new THREE.PointLight(0xffa040,0,9,1.5); scene.add(flashL); bossFill=new THREE.PointLight(0xff4a1a,0,12,1.4); scene.add(bossFill);
  mothLights=[]; if(PC) for(let i=0;i<4;i++){ const l=new THREE.PointLight(0xffa040,0,4,2); scene.add(l); mothLights.push(l); }
  scene.add(heroRoot,pet.group,drone.group);
  H.x=H.px=L.start.cx; H.z=H.pz=L.start.cz; H.vx=H.vz=0; H.rot=H.prot=PI*0.75; H.st='free'; P.x=P.px=H.x-1; P.z=P.pz=H.z+1; P.vx=P.vz=0; trail.length=0;
  H.buffsActive={}; shopStock=null; shopRerolls=0; wpnRerolls=0; floorTimer=0; flowT=0; computeFlow(); applyUpgrades(); applySafeUpgrades(W,H.upg,H.turrets);
  setT(el.floorN,'fn','SAFE HOUSE'); setT(el.floorSub,'fs','Rest · trade · build — the stairwell leads to '+(descent?'Depth ':'Floor ')+d);
  if(doSave&&saveGame()) toast('PROGRESS SAVED',1.8); warmScene(); prewarmCombat(); window.__sceneTris=undefined; }
// ---- materials ----
const MAT_GEO={scrap:new THREE.DodecahedronGeometry(0.13,0),bone:new THREE.CylinderGeometry(0.035,0.035,0.34,5),cloth:new THREE.BoxGeometry(0.26,0.05,0.2),gear:new THREE.TorusGeometry(0.1,0.04,4,8),core:new THREE.IcosahedronGeometry(0.12,0)}; MAT_GEO.shard=new THREE.OctahedronGeometry(0.16,0); for(const k in MAT_GEO) MAT_GEO[k].userData.keep=true;
const MAT_MAT={scrap:M.std(0x9aa3ad,{metalness:0.7,roughness:0.4}),bone:M.std(0xe0d4b0),cloth:M.std(0xa8634a),gear:M.std(0xd9a93a,{metalness:0.8,roughness:0.3}),core:new THREE.MeshBasicMaterial({color:new THREE.Color(0x5ff0e0).multiplyScalar(2.6)}),shard:new THREE.MeshBasicMaterial({color:new THREE.Color(0xc4a2ff).multiplyScalar(2.4)})};
function rollMat(bias=0){ const w=FR.mats; let s=0; const ww={}; for(const k of MAT_IDS){ ww[k]=w[k]*(k==='core'||k==='gear'?1+bias*3:1); s+=ww[k]; } let r=Math.random()*s; for(const k of MAT_IDS){ r-=ww[k]; if(r<=0) return k; } return 'scrap'; }
function dropMat(x,z,id,n=1){ const g=new THREE.Group(); const m=new THREE.Mesh(MAT_GEO[id],MAT_MAT[id]); m.castShadow=false; g.add(m); if(id==='bone') m.rotation.z=PI/2; if(id==='gear') m.rotation.x=PI/2;
  const halo=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:new THREE.Color((id==='shard'?SHARD:MATS[id]).color).multiplyScalar(id==='core'||id==='shard'?2:0.9),transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); halo.rotation.x=-PI/2; halo.scale.setScalar(0.32); halo.position.y=0.04; g.add(halo);
  const a=Math.random()*TAU, r=0.5+Math.random()*0.5; let tx=x+Math.cos(a)*r, tz=z+Math.sin(a)*r; if(!cellFree(tx,tz)){ tx=x; tz=z; } g.position.set(tx,0.3,tz); scene.add(g); matDrops.push({id,n,x:tx,z:tz,g,m,t:0,dead:false}); }
function collectMat(d){ d.dead=true; scene.remove(d.g); d.g.children[1].material.dispose(); if(d.id==='shard'){ H.shards=(H.shards|0)+d.n; Audio.play('pickup'); dmgNum(H.x,2.0,H.z,'+'+d.n+' RUNE SHARD','mat m-shard'); matFlash=0.6; return; } H.mats[d.id]+=d.n; stats.matsGot+=d.n; Audio.play(d.id==='core'?'pickup':'gold'); dmgNum(H.x,2.0,H.z,'+'+d.n+' '+MATS[d.id].name.toUpperCase(),'mat m-'+d.id); matFlash=0.6; }
let matFlash=0;
// ---- breakable props (urns, barrels, coffins) and hidden caches ----
const PROP_MAT={urn:M.std(0x8a5a3a,{map:TEX.stone}),barrel:M.std(0x7a5a3a,{map:TEX.wood}),coffin:M.std(0x4a3426,{map:TEX.wood}),iron:M.std(0x34302e,{metalness:0.6,roughness:0.5})};
function makeProp(kind){ const g=new THREE.Group(); if(kind==='urn'){ M.add(g,new THREE.SphereGeometry(0.3,10,8),PROP_MAT.urn,[0,0.32,0],[0,0,0],[1,1.15,1]); M.add(g,M.Cy(0.14,0.2,0.18,10),PROP_MAT.urn,[0,0.68,0]); M.add(g,M.Cy(0.19,0.15,0.06,10),PROP_MAT.urn,[0,0.78,0]); }
  else if(kind==='barrel'){ M.add(g,M.Cy(0.33,0.33,0.9,12),PROP_MAT.barrel,[0,0.45,0]); for(const y of[0.2,0.7]) M.add(g,M.Cy(0.345,0.345,0.06,12),PROP_MAT.iron,[0,y,0]); }
  else { M.add(g,M.B(0.75,0.4,1.7),PROP_MAT.coffin,[0,0.2,0]); M.add(g,M.B(0.8,0.08,1.75),PROP_MAT.coffin,[0,0.44,0],[0,0,0.05]); M.add(g,M.B(0.08,0.02,0.5),M.std(0xb89a5a,{metalness:0.6}),[0,0.49,0]); M.add(g,M.B(0.3,0.02,0.08),M.std(0xb89a5a,{metalness:0.6}),[0,0.49,0.1]); }
  return g; }
function spawnProps(r,R){ const n=1+(R()*3|0); for(let k=0;k<n;k++){ for(let a=0;a<12;a++){ const edge=R()<0.7; let x=r.x+1+R()*(r.w-2), z=r.z+1+R()*(r.h-2); if(edge){ if(R()<0.5) z=r.z+0.9+R()*0.4; else x=r.x+0.9+R()*0.4; } x=Math.floor(x)+0.5; z=Math.floor(z)+0.5;
    if(!cellFree(x,z)||props.some(p=>Math.hypot(p.x-x,p.z-z)<1.4)) continue; const q=R(); const kind=q<0.45?'urn':q<0.8?'barrel':'coffin'; const g=makeProp(kind); g.position.set(x,0,z); g.rotation.y=kind==='coffin'?(R()<0.5?0:PI/2):R()*6; scene.add(g); props.push({x,z,g,kind,r:kind==='coffin'?0.65:0.38,dead:false}); break; } } }
function breakProp(pr){ if(pr.dead) return; pr.dead=true; scene.remove(pr.g); stats.propsBroken++; Audio.play('crate'); burst(pr.x,0.5,pr.z,pr.kind==='urn'?0xc08a5a:0xa07a4a,1.0,0.25); addShake(0.08);
  const n=pr.kind==='coffin'?2+(Math.random()<0.5?1:0):1+(Math.random()<0.35?1:0); for(let i=0;i<n;i++) dropMat(pr.x,pr.z,pr.kind==='coffin'&&i===0?(Math.random()<0.6?'bone':'cloth'):rollMat(pr.kind==='coffin'?0.3:0));
  if(Math.random()<0.3) dropLoot(pr.x,pr.z,0,'gold'); }
const glintMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff2c0).multiplyScalar(2.2),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
function placeCaches(R){ const rooms=W.spawns.slice(); const want=Math.max(1,Math.round(rooms.length*0.35)); for(let k=0;k<want&&rooms.length;k++){ const r=rooms.splice((R()*rooms.length)|0,1)[0];
  for(let a=0;a<14;a++){ const x=Math.floor(R()<0.5?r.x+0.5+R()*0.8:r.x+r.w-1.3+R()*0.8)+0.5, z=Math.floor(R()<0.5?r.z+0.5+R()*0.8:r.z+r.h-1.3+R()*0.8)+0.5; if(!cellFree(x,z)) continue;
    const g=new THREE.Group(); g.position.set(x,0,z); for(let q=0;q<3;q++) M.add(g,M.Do(0.12+R()*0.08),PROP_MAT.urn,[(R()-0.5)*0.4,0.06,(R()-0.5)*0.4],[R()*3,R()*3,R()*3]); const gl=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.5),glintMat.clone()); gl.material.map=TEX.glow; gl.position.y=0.35; g.add(gl); scene.add(g); caches.push({x,z,g,gl,dead:false,ph:R()*6}); break; } } }
function openCache(cc){ cc.dead=true; scene.remove(cc.g); cc.gl.material.dispose(); stats.cachesFound++; Audio.play('levelup'); toast('HIDDEN CACHE!',1.6); burst(cc.x,0.4,cc.z,0xfff0c0,1.2,0.35); const n=2+(Math.random()*3|0); for(let i=0;i<n;i++) dropMat(cc.x,cc.z,rollMat(0.6)); const g=Math.round((10+Math.random()*20)*FR.gold); H.gold+=g; dmgNum(cc.x,1.6,cc.z,'+'+g+' GOLD','style'); }
// ---- weapon level effects ----
const zapMat=new THREE.LineBasicMaterial({color:new THREE.Color(0x9ff4ff).multiplyScalar(3),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
function zap(x0,z0,x1,z1){ const pts=[]; for(let i=0;i<=6;i++){ const u=i/6; pts.push(new THREE.Vector3(lerp(x0,x1,u)+(i&&i<6?(Math.random()-0.5)*0.5:0),1.1+(i&&i<6?(Math.random()-0.5)*0.4:0),lerp(z0,z1,u)+(i&&i<6?(Math.random()-0.5)*0.5:0))); } const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),zapMat.clone()); scene.add(ln); zaps.push({ln,t:0.18}); }
function weaponFx(e,base,wl,chained){ if(e.dead&&wl<7) return; if(wl>=3&&!e.dead){ e.bleed=3; e.bleedT=e.bleedT>0?e.bleedT:0.5; e.bleedDps=Math.max(e.bleedDps||0,base*0.16); }
  if(wl>=7){ stats.fireHits++; burst(e.x,1.0,e.z,0xff7a20,0.9,0.25); if(!e.dead) damageEnemy(e,base*0.35,0,0,0,false,'dot'); }
  if(wl>=10&&!chained){ let n=0; const near=enemies.filter(o=>!o.dead&&o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<4.5).sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z)); for(const o of near){ if(n>=2) break; n++; stats.chainHits++; zap(e.x,e.z,o.x,o.z); damageEnemy(o,base*0.5,0,0,0,false,'dot'); } } }
const wGlow=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.03,4,28),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); wGlow.rotation.x=PI/2; if(hero.saw) hero.saw.add(wGlow); wGlowRef=wGlow; wGlow.visible=false;
const GLOW_TIERS=[[3,0xff4a4a,1.4],[5,0xfff0c0,1.8],[7,0xff7a20,2.6],[10,0x7ff0ff,3.2]];
function updateWeaponGlow(){ const l=H.weapon.lvl||1; let t=null; for(const g of GLOW_TIERS) if(l>=g[0]) t=g; wGlow.visible=!!t; if(t){ const k=t[2]*(0.8+0.25*Math.sin(clock*(l>=10?22:6))); wGlow.material.color.set(t[1]).multiplyScalar(k); wGlow.scale.setScalar(1+(l>=7?0.06*Math.sin(clock*13):0)); } }
// ---- clockwork turret ----
function deployTurret(){ if(state!=='play') return; if(inSafe){ toast('DEPLOY TURRETS IN THE DUNGEON',1.6); return; } if(H.turrets<=0){ toast('NO TURRETS — BUILD ONE AT THE WORKBENCH',1.8); return; }
  H.turrets--; const x=H.x+Math.sin(H.rot)*1.2, z=H.z+Math.cos(H.rot)*1.2; const px=cellFree(x,z)?x:H.x, pz=cellFree(x,z)?z:H.z+0.01; const g=new THREE.Group(); g.position.set(px,0,pz); const iron=PROP_MAT.iron;
  for(let i=0;i<3;i++){ const a=i/3*TAU; M.add(g,M.B(0.06,0.6,0.06),iron,[Math.sin(a)*0.25,0.28,Math.cos(a)*0.25],[Math.cos(a)*0.4,0,-Math.sin(a)*0.4]); } const head=new THREE.Group(); head.position.y=0.65; g.add(head); M.add(head,new THREE.SphereGeometry(0.2,10,8),M.std(0xc89a40,{metalness:0.7,roughness:0.35})); M.add(head,M.Cy(0.05,0.05,0.45,6),iron,[0,0,0.25],[PI/2,0,0]); const eye=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,4),new THREE.MeshBasicMaterial({color:new THREE.Color(0x6ff5e4).multiplyScalar(3)})); eye.position.set(0,0.06,0.17); head.add(eye);
  scene.add(g); turretsOn.push({x:px,z:pz,g,head,t:20,cd:0.4}); Audio.play('crate'); toast('TURRET DEPLOYED',1.4); }
// ---- per-step meta sim ----
function simMeta(dt){
  for(const d of matDrops){ if(d.dead) continue; d.t+=dt; const dx=H.x-d.x, dz=H.z-d.z, dd=Math.hypot(dx,dz); if(d.t>0.35&&dd<2.3){ const s=Math.min(dd,dt*(4+8*(1-dd/1.7))); d.x+=dx/(dd||1)*s; d.z+=dz/(dd||1)*s; } if(d.t>0.35&&dd<0.55) collectMat(d); }
  for(const cc of caches){ if(!cc.dead&&Math.hypot(H.x-cc.x,H.z-cc.z)<0.75) openCache(cc); }
  for(const pr of props){ if(pr.dead) continue; const dx=pr.x-H.x, dz=pr.z-H.z, d=Math.hypot(dx,dz), rr=pr.r+0.38; if(d<rr&&d>1e-4){ H.x-=dx/d*(rr-d); H.z-=dz/d*(rr-d); } }
  const bl=e=>{ if(e.bleed>0&&!e.dead){ e.bleed-=dt; e.bleedT-=dt; if(e.bleedT<=0){ e.bleedT=0.5; stats.bleedTicks++; damageEnemy(e,e.bleedDps*0.5,0,0,0,false,'dot'); } } }; for(const e of enemies) bl(e); if(boss&&boss.active) bl(boss);
  for(const tu of turretsOn){ if(tu.dead) continue; tu.t-=dt; tu.cd-=dt; if(tu.t<=0){ tu.dead=true; scene.remove(tu.g); burst(tu.x,0.6,tu.z,0x6ff5e4,0.8,0.3); continue; }
    let best=null, bd=7.5; for(const e of enemies){ if(e.dead) continue; const d=Math.hypot(e.x-tu.x,e.z-tu.z); if(d<bd){ bd=d; best=e; } } if(boss&&boss.active&&!boss.dead&&Math.hypot(boss.x-tu.x,boss.z-tu.z)<bd) best=boss;
    if(best){ tu.head.rotation.y=Math.atan2(best.x-tu.x,best.z-tu.z); if(tu.cd<=0){ tu.cd=0.6; zap(tu.x,tu.z,best.x,best.z); damageEnemy(best,10+4*depth,0,0,0,false,'dot'); Audio.play('hit',0.4); } } }
  for(const z of zaps){ if(z.t<=0) continue; z.t-=dt; z.ln.material.opacity=Math.max(0,z.t/0.18); if(z.t<=0){ scene.remove(z.ln); z.ln.geometry.dispose(); z.ln.material.dispose(); } }
  if(zaps.length>40) zaps=zaps.filter(z=>z.t>0);
  nearStation=null; if(inSafe&&W.stations){ let bd=1e9; for(const s of W.stations){ const d=Math.hypot(H.x-s.x,H.z-s.z); if(d<s.r&&d<bd){ bd=d; nearStation=s; } } } }
// ---- HUD: gold, materials, interaction prompt ----
el.mats=$('mats'); el.prompt=$('prompt'); el.bombN=$('bomb-n'); el.st=$('station');
const tcBombN=(()=>{ if(!tc) return null; const e=document.createElement('em'); e.id='tb-bombn'; tc.root.querySelector('#tb-bomb').appendChild(e); return e; })();
function updateMetaHud(){ const s='<b class="mg">◉ '+H.gold+'</b>'+MAT_IDS.map(m=>'<b style="color:'+MATS[m].css+'" title="'+MATS[m].name+'"><i class="mi m-'+m+'"></i>'+H.mats[m]+'</b>').join('');
  if(hudCache.mats!==s){ hudCache.mats=s; el.mats.innerHTML=s; } matFlash=Math.max(0,matFlash-1/60); el.mats.classList.toggle('flash',matFlash>0);
  const nearEv=state==='play'&&!inSafe&&!Ev.cardOpen&&Ev.nearHero();
  const evSt=state==='play'&&!inSafe?Ev.statusText():'';
  const show=(state==='play'&&inSafe&&!!nearStation)||nearEv||!!evSt;
  const txt=nearEv?(TOUCH?'TAP · ':padActive?'Ⓐ · ':'F · ')+Ev.current.def.prompt:(evSt?evSt:(show?(TOUCH?'TAP · ':padActive?'Ⓐ · ':'E · ')+nearStation.name:''));
  setT(el.prompt,'pr',txt); setS(el.prompt,'prd','display',show?'block':'none');
  const lowP=!inSafe&&state==='play'&&H.potions>0&&H.hp>0&&H.hp<H.maxHp*0.35;
  const sp=$('slot-pot'); if(sp){ sp.classList.toggle('lowhp',lowP); const rc=sp.querySelector('.pot-ring circle'); if(rc){ const f=Math.min(1,potHoldT/0.4); rc.style.strokeDashoffset=(113.1*(1-f)).toFixed(1); rc.parentNode.classList.toggle('on',f>0.01); } }
  if(tc){ tc.setPotionLow(lowP); tc.setPotionHold(potHoldT/0.4); }
  if(tc) tc.root.classList.toggle('use',show); updateWeaponGlow();
  for(const d of matDrops) if(!d.dead){ d.m.rotation.y+=0.03; d.g.position.set(d.x,0.28+Math.sin(clock*3+d.x)*0.07,d.z); }
  for(const cc of caches) if(!cc.dead){ const k=Math.max(0,Math.sin(clock*2.2+cc.ph)); cc.gl.material.opacity=k*k*0.9; cc.gl.quaternion.copy(camera.quaternion); cc.gl.scale.setScalar(0.6+k*0.6); } }
// ---- station UI (shop / workbench / stash) ----
let stId=null, stTab=0, stSel=0, stLine='', stRows=[];
const pick=a=>a[(Math.random()*a.length)|0];
const dmul=()=>1+0.35*(depth-1);
function genShop(){ shopStock=[{type:'potion'},{type:'bomb'}]; const kinds=['weapon','weapon','armor','armor','trinket']; for(let i=0;i<4;i++){ const k=kinds[(Math.random()*kinds.length)|0]; const it=makeGear(k,rollRarity(0.1)); shopStock.push({type:'gear',it}); }
  const b=Object.keys(BUFFS).sort(()=>Math.random()-0.5).slice(0,2); for(const id of b) shopStock.push({type:'buff',id}); }
const costTxt=c=>Object.entries(c).map(([k,v])=>'<b class="'+(H.mats[k]>=v?'ok':'no')+'" style="color:'+MATS[k].css+'">'+v+' '+MATS[k].name+'</b>').join(' ');
const hasMats=c=>Object.entries(c).every(([k,v])=>H.mats[k]>=v);
const payMats=c=>{ for(const [k,v] of Object.entries(c)) H.mats[k]-=v; };
function openStation(id){ if(state!=='play') return;
  if(id==='bed'){ H.hp=H.maxHp; H.heal=0; const ok=saveGame(); Audio.play('levelup'); burst(H.x,1,H.z,0xffe0b0,1.6,0.4); toast(ok?'RESTED · HEALTH FULL · PROGRESS SAVED':'RESTED · HEALTH FULL',2.4); return; }
  if(id==='hearth'){ H.hp=H.maxHp; Audio.play('pickup'); toast('YOU WARM YOUR HANDS · HEALTH FULL',2); host('safeEnter',true); return; }
  state='station'; document.body.classList.add('station'); stId=id; stTab=0; stSel=0; if(id==='shop'){ if(!shopStock) genShop(); stLine=pick(MERCHANT.hello); } else stLine=''; renderStation(); el.st.classList.add('show'); Audio.play('ui'); }
function closeStation(){ document.body.classList.remove('station'); el.st.classList.remove('show'); state='play'; stId=null; }
function stationRows(){ const rows=[]; const T0=stTab;
  if(stId==='shop'&&T0===0){ for(const s of shopStock){ if(s.sold&&s.type!=='potion'&&s.type!=='bomb') continue;
      if(s.type==='potion'){ const p=Math.round(22*dmul()); rows.push({name:'Suspicious Red Tonic',desc:'Heals 45%. You carry '+H.potions+' / '+H.potMax,price:p,cls:'common',btn:'BUY',ok:H.gold>=p&&H.potions<H.potMax,why:H.potions>=H.potMax?'POUCH FULL':'',pv:{t:'consumable',kind:'potion',have:H.potions,max:H.potMax},fn:()=>{ H.gold-=p; H.potions++; bought(); }}); }
      else if(s.type==='bomb'){ const p=Math.round(18*dmul()); rows.push({name:'Hand-Rolled Bomb',desc:'You carry '+H.bombs+' / '+H.bombMax,price:p,cls:'common',btn:'BUY',ok:H.gold>=p&&H.bombs<H.bombMax,why:H.bombs>=H.bombMax?'BANDOLIER FULL':'',pv:{t:'consumable',kind:'bomb',have:H.bombs,max:H.bombMax},fn:()=>{ H.gold-=p; H.bombs++; bought(); }}); }
      else if(s.type==='gear'){ const it=s.it, p=buyValue(it), cur=H[it.kind]; const better=gearScore(it)>gearScore(cur); rows.push({name:it.name,desc:it.kind.toUpperCase()+' · '+statTxt(it)+(cur?' (yours: '+statTxt(cur)+')':'')+(better?' ▲':''),price:p,cls:it.rarity,btn:'BUY',ok:H.gold>=p&&(better||H.bag.length<BAG_MAX),pv:{t:'gear',it,cur},fn:()=>{ H.gold-=p; s.sold=true; if(better){ if(cur) stow(cur); H[it.kind]=cleanItem(it); recalc(); toast('EQUIPPED '+it.name.toUpperCase(),1.8); } else stow(it); bought(); }}); }
      else if(s.type==='buff'){ const B=BUFFS[s.id], p=Math.round(B.base*dmul()); rows.push({name:B.name,desc:B.desc,price:p,cls:'rare',btn:H.buffs[s.id]?'OWNED':'BUY',ok:H.gold>=p&&!H.buffs[s.id],pv:{t:'buff',id:s.id},fn:()=>{ H.gold-=p; H.buffs[s.id]=true; s.sold=true; bought(); }}); } }
    const rc=Math.round(12*dmul()*Math.pow(1.6,shopRerolls)); rows.push({name:'↻ Reroll the stock',desc:'Ossian checks the back. The back is a hole.',price:rc,cls:'',btn:'REROLL',ok:H.gold>=rc,pv:{t:'service',kind:'reroll'},fn:()=>{ H.gold-=rc; shopRerolls++; genShop(); stLine=pick(MERCHANT.reroll); Audio.play('crate'); }}); 
    // gold sink: re-roll your weapon's affixes / raise its rarity tier
    { const sink=[]; for(const k in (H.trophies||{})){ if(!(H.trophies[k]>0)||!TROPHY[k]) continue; const it=forgeUnique(k), fp=Math.round(80*dmul()), cur=H[it.kind]; sink.push({name:'⚒ Forge: '+it.name,desc:'Uses '+TROPHY[k].name+' ×1 (have '+H.trophies[k]+') · '+it.kind.toUpperCase()+' · '+statTxt(it)+(cur?' (yours: '+statTxt(cur)+')':''),price:fp,cls:'legendary',btn:'FORGE',pv:{t:'gear',it,cur,service:'forge'},ok:H.gold>=fp&&(!cur||H.bag.length<BAG_MAX),fn:()=>{ H.gold-=fp; H.trophies[k]--; if(cur) stow(cur); H[it.kind]=cleanItem(it); recalc(); bought(); toast('FORGED '+it.name.toUpperCase(),2); }}); }
      const w=H.weapon; if(w){ if(!w.aff) w.aff=[];
      const NEXT={common:'rare',rare:'epic',epic:'legendary'}, nx=NEXT[w.rarity];
      if(nx){ const tp=Math.round({common:60,rare:140,epic:320}[w.rarity]*dmul()); sink.push({name:'⬆ Temper your weapon → '+RAR_NAME[nx],desc:'Ossian hammers it until it agrees. Raises rarity, damage and adds an affix.',price:tp,cls:nx,btn:'TEMPER',pv:{t:'gear',it:w,next:{...w,rarity:nx,val:Math.round(w.val*RMUL[nx]/RMUL[w.rarity])},service:'temper'},ok:H.gold>=tp,fn:()=>{ H.gold-=tp; temperWeapon(w,nx); bought(); toast('WEAPON TEMPERED → '+RAR_NAME[nx],1.8); }}); }
      if(w.aff.length){ const rp=Math.round(35*dmul()*(1+0.5*wpnRerolls)); sink.push({name:'↻ Re-roll weapon affixes',desc:'Now: '+(affTxt(w).slice(3)||'none'),price:rp,cls:w.rarity,btn:'RE-ROLL',pv:{t:'gear',it:w,service:'reroll'},ok:H.gold>=rp,fn:()=>{ H.gold-=rp; wpnRerolls++; w.aff=rollAffixes(w.rarity); recalc(); bought(); toast('NEW AFFIXES: '+affTxt(w).slice(3),2.2); }}); } } rows.splice(0,0,...sink); /* placed first so they are reachable on phones without scrolling */ }
  }
  if(stId==='shop'&&T0===1){ if(!H.bag.length) rows.push({name:'Your bag is empty',desc:'Spare gear you find is stowed here so you can sell it.',btn:'',ok:false,cls:''});
    H.bag.forEach((it,i)=>{ const p=sellValue(it); rows.push({name:itemLabel(it),desc:it.kind.toUpperCase()+' · '+statTxt(it),price:'+'+p,cls:it.rarity,btn:'SELL',ok:true,pv:{t:'gear',it,cur:H[it.kind],mode:'sell'},fn:()=>{ H.bag.splice(i,1); H.gold+=p; stLine=pick(MERCHANT.sell); Audio.play('gold'); }}); }); }
  if(stId==='bench'&&T0===0){ for(const id of BUILD_IDS){ const B=BUILDS[id]; const l=id==='turret'?0:(H.upg[id]||0); const max=!B.repeat&&l>=B.max; const c=B.cost[Math.min(l,B.cost.length-1)];
      const full=id==='turret'&&H.turrets>=3; rows.push({name:B.name+(B.repeat?' ('+H.turrets+'/3 carried)':' · '+(max?'MAX':'Lv '+l+' → '+(l+1))),desc:max?'Fully built.':B.desc(l),costHtml:max?'':costTxt(c),cls:max?'done':'',btn:max?'BUILT':full?'FULL':'BUILD',pv:{t:'build',id,level:id==='turret'?H.turrets:l,max:max||full,rep:!!B.repeat},ok:!max&&!full&&hasMats(c),fn:()=>{ payMats(c); if(id==='turret'){ H.turrets++; H.upg.turretBuilt=1; } else H.upg[id]=l+1; applyUpgrades(); applySafeUpgrades(W,H.upg,H.turrets); Audio.play('levelup'); burst(W.stations.find(s=>s.id==='bench').x,1.2,RZ_BENCH,0xffe0a0,1.4,0.35); toast('BUILT: '+B.name.toUpperCase(),1.8); }}); } }
  if(stId==='bench'&&T0===1){ const w=H.weapon, l=w.lvl||1; const max=l>=WEAPON.max; const c=max?null:WEAPON.cost(l+1); const nd=Math.round(effDmg({...w,lvl:l+1}));
    rows.push({name:itemLabel(w),desc:max?'Maximum level. It hums.':'Damage '+Math.round(effDmg(w))+' → '+nd+(WEAPON.fx[l+1]?' · unlocks '+WEAPON.fx[l+1].toUpperCase():''),price:max?'':c.gold,costHtml:max?'':costTxt(c.mats),cls:w.rarity,btn:max?'MAX':'LEVEL UP',pv:{t:'weapon',it:w,level:l,next:l+1,max},ok:!max&&H.gold>=c.gold&&hasMats(c.mats),fn:()=>{ H.gold-=c.gold; payMats(c.mats); w.lvl=l+1; Audio.play('levelup'); burst(H.x,1.2,H.z,0xffd070,1.8,0.45); toast(w.name.toUpperCase()+' → LV'+w.lvl+(WEAPON.fx[w.lvl]?' · '+WEAPON.fx[w.lvl].toUpperCase()+'!':''),2.4); }});
    for(const k of [3,5,7,10]) rows.push({name:(l>=k?'✓ ':'○ ')+'Lv'+k+' · '+WEAPON.fx[k],desc:WEAPON.fxDesc[k],cls:l>=k?'done':'locked',btn:'',ok:false,pv:{t:'weapon',it:w,level:l,next:k,milestone:true}}); }
  if(stId==='bench'&&T0===2){ rows.push(...Wk.benchRows(hasMats,payMats,costTxt,(id,U)=>{ applyUpgrades(); recalc(); Audio.play('levelup'); burst(P.x,0.9,P.z,0x6ff0ff,1.6,0.4); toast('WICK TRAINED: '+U.name.toUpperCase(),2.0); })); rows.forEach((r,i)=>{ const id=WICK_IDS[i]; if(id&&!r.pv){ const l=(H.wick&&H.wick[id])||0; r.pv={t:'wick',id,ranks:{...(H.wick||{})},level:l,next:l+1,max:l>=WICK_UPG[id].max}; } }); }
  if(stId==='stash'){ for(const s of ['weapon','armor','trinket']){ const it=H[s]; rows.push({name:(it?itemLabel(it):'—'),desc:'EQUIPPED '+s.toUpperCase()+(it?' · '+statTxt(it):''),cls:it?it.rarity:'',btn:'',ok:false,pv:it?{t:'gear',it,cur:it,mode:'equipped'}:undefined}); }
    H.bag.forEach((it,i)=>rows.push({name:itemLabel(it),desc:'BAG · '+it.kind.toUpperCase()+' · '+statTxt(it)+(gearScore(it)>gearScore(H[it.kind])?' ▲':''),cls:it.rarity,btn:'EQUIP',ok:true,btn2:'STORE',ok2:H.stash.length<24,pv:{t:'gear',it,cur:H[it.kind],mode:'stash'},fn:()=>{ const cur=H[it.kind]; H.bag.splice(i,1); if(cur) H.bag.push(cur); H[it.kind]=it; recalc(); Audio.play('pickup'); },fn2:()=>{ H.bag.splice(i,1); H.stash.push(it); Audio.play('ui'); }}));
    H.stash.forEach((it,i)=>rows.push({name:itemLabel(it),desc:'STASH · '+it.kind.toUpperCase()+' · '+statTxt(it),cls:it.rarity,btn:'EQUIP',ok:true,btn2:'TAKE',ok2:H.bag.length<BAG_MAX,pv:{t:'gear',it,cur:H[it.kind],mode:'stash'},fn:()=>{ const cur=H[it.kind]; H.stash.splice(i,1); if(cur) H.stash.push(cur); H[it.kind]=it; recalc(); Audio.play('pickup'); },fn2:()=>{ H.stash.splice(i,1); H.bag.push(it); Audio.play('ui'); }})); }
  return rows; }
const RZ_BENCH=36.5;
function bought(){ stLine=pick(MERCHANT.buy); Audio.play('gold'); }
const TABS={shop:['BUY','SELL'],bench:['BUILD','WEAPON','WICK'],stash:['GEAR']};
const TITLES={shop:[MERCHANT.name,MERCHANT.title],bench:['WORKBENCH','Build upgrades · level your weapon · train Wick'],stash:['STASH','Equip and store your gear']};
function renderStation(){ stRows=stationRows(); stSel=clamp(stSel,0,Math.max(0,stRows.length-1)); const [t,s]=TITLES[stId];
  $('st-title').textContent=t; $('st-sub').textContent=stLine?'“'+stLine+'”':s; $('st-wallet').innerHTML=el.mats.innerHTML||'';
  $('st-tabs').innerHTML=TABS[stId].map((n,i)=>'<button class="stab'+(i===stTab?' on':'')+'" data-tab="'+i+'">'+n+'</button>').join('');
  $('st-list').innerHTML=stRows.map((r,i)=>'<div class="srow '+(r.cls||'')+(i===stSel?' sel':'')+'" data-i="'+i+'">'+stThumb(r)+'<div class="sn"><b>'+r.name+'</b><i>'+r.desc+'</i>'+(r.costHtml?'<em>'+r.costHtml+'</em>':'')+'</div>'+(r.price!==undefined&&r.price!==''?'<span class="sp">◉ '+r.price+'</span>':'<span class="sp"></span>')+(r.btn?'<button class="sbtn'+(r.ok?'':' off')+'" data-act="'+i+'">'+(r.ok||!r.why?r.btn:r.why)+'</button>':'')+(r.btn2?'<button class="sbtn alt'+(r.ok2?'':' off')+'" data-act2="'+i+'">'+r.btn2+'</button>':'')+'</div>').join('');
  const se=$('st-list').querySelector('.sel'); if(se&&se.scrollIntoView) se.scrollIntoView({block:'nearest'}); renderPreview(stRows[stSel]); }
// ---- GD-13: Safe House item thumbnails + before/after preview panel (2D canvas art only, zero 3D draw calls) ----
const pvEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rarCol=r=>RARITY_COLOR[r]||RARITY_COLOR.common, rarLab=r=>RARITY_LABEL[r]||String(r||'').toUpperCase();
const PVSLOT={weapon:'WEAPON SLOT',armor:'ARMOR SLOT',trinket:'TRINKET SLOT'};
const affList=it=>pvAff(it).join(', ');
function stThumb(r){ try{ const v=r.pv; if(!v) return ''; let sp=null;
  if(v.t==='gear'||v.t==='weapon') sp=specForItem(v.it);
  else if(v.t==='consumable') sp={kind:v.kind};
  else if(v.t==='buff') sp={kind:'buff',buff:v.id};
  else if(v.t==='build') sp={kind:'build',build:v.id,level:v.level};
  else if(v.t==='wick') sp=wickSpec(v.ranks,{id:v.id,rank:v.max?v.level:v.next});
  else if(v.t==='service') sp={kind:'reroll'};
  return sp?thumbImg(sp,36):''; }catch(e){ return ''; } }
function pvCard(chip,spec,name,sub,col,gold){ let img=''; try{ const u=portraitURL(spec,150); if(u) img='<IMG alt="" draggable="false" src="'+u+'">'; }catch(e){}
  return '<DIV class="pv-card'+(gold?' gold':'')+'" style="border-color:'+col+'"><SPAN class="pv-chip" style="color:'+col+'">'+pvEsc(chip)+'</SPAN>'+img+'<DIV class="pv-name">'+pvEsc(name)+'</DIV>'+(sub?'<DIV class="pv-sub" style="color:'+col+'">'+pvEsc(sub)+'</DIV>':'')+'</DIV>'; }
const pvArrow='<DIV class="pv-arrow">➜</DIV>';
const pvFmt=v=>(typeof v==='number')?String(Math.round(v*10)/10):String(v);
// rows: [label, now, next?, higherIsBetter?]
function pvTable(rows,h1,h2){ if(!rows.length) return ''; const two=h2!==undefined;
  let h='<TABLE class="pv-table"><TR><TH></TH><TH>'+pvEsc(h1)+'</TH>'+(two?'<TH>'+pvEsc(h2)+'</TH><TH>CHANGE</TH>':'')+'</TR>';
  for(const [lab,a,b,hib] of rows){ h+='<TR><TD>'+pvEsc(lab)+'</TD><TD>'+pvEsc(pvFmt(a))+'</TD>';
    if(two){ let cls='', txt='—';
      if(typeof a==='number'&&typeof b==='number'){ const d=Math.round((b-a)*10)/10; if(d!==0){ const good=(hib===false)?d<0:d>0; cls=good?'up':'down'; txt=(d>0?'▲ +':'▼ ')+d; } }
      else if(b!==undefined&&String(a)!==String(b)){ cls=sellish?'':(hib===false?'down':'up'); txt=String(b); if(txt.length>12) txt='▲'; else txt=(cls?'▲ ':'')+txt; }
      h+='<TD>'+pvEsc(b===undefined?'—':pvFmt(b))+'</TD><TD class="'+cls+'">'+pvEsc(txt)+'</TD>'; }
    h+='</TR>'; }
  return h+'</TABLE>'; }
let sellish=false;
function pvAff(it){ return (it&&it.aff&&it.aff.length)?it.aff.map(a=>AFFIX[a.k]?AFFIX[a.k].fmt(a.v):'').filter(Boolean):[]; }
function pvGearStat(it){ if(!it) return null; return it.kind==='weapon'?['Damage',Math.round(effDmg(it))]:it.kind==='armor'?['Armor',it.val]:['Crit %',it.val]; }
function pvGearSub(it){ if(!it) return ''; return it.kind==='weapon'?rarLab(it.rarity)+' · LV '+(it.lvl||1):rarLab(it.rarity); }
const pvNote=(t,cls)=>'<DIV class="pv-note'+(cls?' '+cls:'')+'">'+pvEsc(t)+'</DIV>';
function pvPips(have,max,add){ let h='<DIV class="pv-pips">'; for(let i=0;i<max;i++) h+='<SPAN class="pv-pip'+(i<have?' on':'')+(add&&i>=have&&i<have+add?' add':'')+'"></SPAN>'; return h+'</DIV>'; }
const pvAffBlock=(lab,arr,cls)=>'<DIV><DIV class="pv-lab">'+lab+'</DIV><DIV class="pv-aff'+(arr.length?(cls?' '+cls:''):' dim')+'">'+(arr.length?arr.map(pvEsc).join(' · '):'none')+'</DIV></DIV>';
function pvWrap(head,right,cards,scroll,solo){ return '<DIV class="pv-head"><SPAN>'+pvEsc(head)+'</SPAN><SPAN class="pv-right">'+pvEsc(right)+'</SPAN></DIV><DIV class="pv-cards'+(solo?' solo':'')+'">'+cards+'</DIV><DIV class="pv-scroll">'+scroll+'</DIV>'; }
function buildPreview(r){ const v=r&&r.pv; sellish=false;
  if(!v) return '<DIV class="pv-head"><SPAN>PREVIEW</SPAN></DIV><DIV class="pv-hint">'+pvEsc(r&&r.desc?r.desc:'Select a row to see its preview.')+'</DIV>';
  if(v.t==='gear'){ const it=v.it, cur=v.cur, sell=v.mode==='sell', svc=v.service, kind=it.kind;
    if(svc==='temper'){ const nx=v.next;
      const cards=pvCard('NOW · '+rarLab(it.rarity),specForItem(it),it.name,pvGearSub(it),rarCol(it.rarity))+pvArrow+pvCard('AFTER · '+rarLab(nx.rarity),specForItem(nx,{service:'temper'}),it.name,pvGearSub(nx),'#ffd36a',true);
      const rows=[['Rarity',rarLab(it.rarity),rarLab(nx.rarity)],['Damage',Math.round(effDmg(it)),Math.round(effDmg(nx))],['Affixes',(it.aff||[]).length,(it.aff||[]).length+1]];
      return pvWrap('TEMPER PREVIEW',it.name,cards,pvTable(rows,'NOW','AFTER')+pvNote('Adds one new random affix when you temper.','gold')); }
    if(svc==='reroll'){ const af=pvAff(it);
      return pvWrap('RE-ROLL PREVIEW',it.name,'<DIV class="pv-cards one">'+pvCard('YOUR WEAPON · '+rarLab(it.rarity),specForItem(it,{service:'reroll'}),it.name,pvGearSub(it),rarCol(it.rarity))+'</DIV>',
        '<DIV class="pv-lab">CURRENT AFFIXES</DIV>'+(af.length?af.map(a=>'<DIV class="pv-aff">'+pvEsc(a)+'</DIV>').join(''):pvNote('none'))+pvNote('Re-rolling swaps these for new random affixes.','gold'),true); }
    if(v.mode==='equipped'){ const st=pvGearStat(it), af=pvAff(it);
      return pvWrap('EQUIPPED',PVSLOT[kind]||'','<DIV class="pv-cards one">'+pvCard('EQUIPPED · '+rarLab(it.rarity),specForItem(it),itemLabel(it),pvGearSub(it),rarCol(it.rarity))+'</DIV>',
        pvTable([['Rarity',rarLab(it.rarity)],[st[0],st[1]]],'NOW')+(af.length?'<DIV class="pv-lab">AFFIXES</DIV><DIV class="pv-aff">'+af.map(pvEsc).join(' · ')+'</DIV>':''),true); }
    const forge=svc==='forge'; sellish=sell;
    const head=sell?'SELL · COMPARE':forge?'FORGE PREVIEW':v.mode==='stash'?'GEAR · COMPARE':'COMPARE';
    const tag=sell?'SELLING':forge?'FORGED':v.mode==='stash'?'THIS ITEM':'BUYING';
    const rightChip=sell?'SELLING':forge?'FORGED · RELIC':v.mode==='stash'?'THIS · '+rarLab(it.rarity):'BUYING';
    const left=cur?pvCard('EQUIPPED',specForItem(cur),itemLabel(cur),pvGearSub(cur),rarCol(cur.rarity)):pvCard('EQUIPPED',{kind:'empty'},'Nothing equipped','','#6a6258');
    const cards=left+pvArrow+pvCard(rightChip,specForItem(it),itemLabel(it),pvGearSub(it),sell?rarCol(it.rarity):forge?'#ffa31a':'#ffd36a',!sell);
    const a=pvGearStat(cur), b=pvGearStat(it), rows=[['Rarity',cur?rarLab(cur.rarity):'—',rarLab(it.rarity)]];
    if(b) rows.push([b[0],a&&(!cur||cur.kind===it.kind)?a[1]:0,b[1]]);
    const RO=['common','uncommon','rare','epic','legendary']; if(cur&&cur!==it){ rows[0].push(RO.indexOf(it.rarity)>=RO.indexOf(cur.rarity)); }
    if((it.kind==='weapon'||(cur&&cur.kind==='weapon'))&&(!cur||(cur.lvl||1)!==(it.lvl||1))) rows.push(['Level',cur?'LV '+(cur.lvl||1):'—','LV '+(it.lvl||1)]);
    let sc=pvTable(rows,'EQUIPPED',tag);
    const aa=pvAff(cur), ba=pvAff(it);
    if(aa.length||ba.length) sc+='<DIV class="pv-affs">'+pvAffBlock('EQUIPPED AFFIXES',aa)+pvAffBlock(tag+' AFFIXES',ba,'new')+'</DIV>';
    if(cur&&cur===it) sc=pvNote('This is the item you have equipped.','gold');
    if(sell) sc+=pvNote('Selling pays ◉ '+String(r.price||'').replace('+',''),'gold');
    if(!sell&&!forge&&cur&&cur!==it){ const d=gearScore(it)-gearScore(cur); sc+=pvNote(d>0?'Better than what you have equipped ▲':d<0?'Weaker than what you have equipped ▼':'About the same as what you have equipped.',d>0?'ok':d<0?'bad':''); }
    sellish=false;
    return pvWrap(head,PVSLOT[kind]||'',cards,sc); }
  if(v.t==='consumable'){ const pot=v.kind==='potion', full=v.have>=v.max;
    return pvWrap(pot?'POTION':'BOMB','CARRY '+v.have+' / '+v.max,'<DIV class="pv-cards one">'+pvCard(pot?'TONIC':'BOMB',{kind:v.kind},pot?'Suspicious Red Tonic':'Hand-Rolled Bomb',pot?'HEALS 45%':'THROWN EXPLOSIVE',pot?'#e0504a':'#c8b8a0')+'</DIV>',
      '<DIV class="pv-lab">CARRIED</DIV>'+pvPips(v.have,v.max,full?0:1)+pvNote(full?(pot?'Pouch full. Upgrade the Potion Pouch at the workbench.':'Bandolier full. Upgrade the Bomb Bandolier at the workbench.'):'After buying: '+(v.have+1)+' / '+v.max+' (gold pip)',full?'':'gold'),true); }
  if(v.t==='buff'){ const B=BUFFS[v.id], owned=!!H.buffs[v.id];
    return pvWrap('BUFF',owned?'OWNED':'NEXT FLOOR','<DIV class="pv-cards one">'+pvCard(owned?'OWNED':'FLASK',{kind:'buff',buff:v.id},B.name,'LASTS ONE FLOOR','#d8a030')+'</DIV>',pvNote(B.desc,'gold')+(owned?pvNote('Already bought for this visit.'):''),true); }
  if(v.t==='service') return pvWrap('SHOP','STOCK','<DIV class="pv-cards one">'+pvCard('REROLL',{kind:'reroll'},'Reroll the stock','NEW GOODS','#c8b8a0')+'</DIV>',pvNote('Replaces the unsold items on the BUY shelf with fresh stock.'),true);
  if(v.t==='build'){ const B=BUILDS[v.id], l=v.level;
    if(v.rep){ const full=l>=3;
      if(full) return pvWrap('BUILD',B.name.toUpperCase(),'<DIV class="pv-cards one">'+pvCard('FULL · 3 / 3',{kind:'build',build:v.id,level:l},B.name,'CARRIED','#5fd08a')+'</DIV>',pvTable([['Carried','3 / 3']],'NOW')+pvNote(B.desc(l)),true);
      return pvWrap('BUILD',B.name.toUpperCase(),pvCard('NOW · '+l+' / 3',{kind:'build',build:v.id,level:l},B.name,'CARRIED','#b9b0a4')+pvArrow+pvCard('AFTER · '+(l+1)+' / 3',{kind:'build',build:v.id,level:l+1},B.name,'CARRIED','#ffd36a',true),pvTable([['Carried',l,l+1]],'NOW','AFTER')+pvNote(B.desc(l),'gold')); }
    if(v.max) return pvWrap('UPGRADE PREVIEW',B.name.toUpperCase(),'<DIV class="pv-cards one">'+pvCard('MAX · LV '+l,{kind:'build',build:v.id,level:l},B.name,'FULLY BUILT','#5fd08a')+'</DIV>',pvNote(B.desc(Math.max(0,l-1)),'gold')+pvNote('Fully built.'),true);
    return pvWrap('UPGRADE PREVIEW',B.name.toUpperCase(),pvCard('NOW · LV '+l,{kind:'build',build:v.id,level:l},B.name,l?'LEVEL '+l:'NOT BUILT','#b9b0a4')+pvArrow+pvCard('NEXT · LV '+(l+1),{kind:'build',build:v.id,level:l+1},B.name,'LEVEL '+(l+1)+' / '+B.max,'#ffd36a',true),
      pvTable([['Level',l,l+1]],'NOW','NEXT')+pvNote('Next: '+B.desc(l),'gold')); }
  if(v.t==='weapon'){ const w=v.it, l=v.level;
    if(v.milestone){ const k=v.next, got=l>=k, fx=String(WEAPON.fx[k]).toUpperCase();
      if(got) return pvWrap('MILESTONE','LV '+k+' · '+fx,'<DIV class="pv-cards one">'+pvCard('UNLOCKED · LV '+k,specForItem({...w,lvl:l}),w.name,fx,'#5fd08a')+'</DIV>',pvNote(WEAPON.fxDesc[k],'gold')+pvNote('Unlocked.','ok'),true);
      return pvWrap('MILESTONE','LV '+k+' · '+fx,pvCard('NOW · LV '+l,specForItem({...w,lvl:l}),w.name,pvGearSub({...w,lvl:l}),rarCol(w.rarity))+pvArrow+pvCard('AT LV '+k,specForItem({...w,lvl:k}),w.name,fx,'#ffd36a',true),
        pvTable([['Damage',Math.round(effDmg({...w,lvl:l})),Math.round(effDmg({...w,lvl:k}))]],'NOW','LV '+k)+pvNote(WEAPON.fxDesc[k],'gold')+pvNote('Reach Lv '+k+' to unlock.')); }
    if(v.max) return pvWrap('UPGRADE PREVIEW',w.name.toUpperCase(),'<DIV class="pv-cards one">'+pvCard('MAX · LV '+l,specForItem({...w,lvl:l}),w.name,pvGearSub(w),'#5fd08a')+'</DIV>',pvTable([['Damage',Math.round(effDmg(w))]],'NOW')+pvNote('Maximum level. It hums.','gold'),true);
    const n=l+1, ms=WEAPON.fx[n];
    return pvWrap('UPGRADE PREVIEW',w.name.toUpperCase(),pvCard('NOW · LV '+l,specForItem({...w,lvl:l}),w.name,pvGearSub({...w,lvl:l}),rarCol(w.rarity))+pvArrow+pvCard('NEXT · LV '+n,specForItem({...w,lvl:n}),w.name,ms?String(ms).toUpperCase():pvGearSub({...w,lvl:n}),'#ffd36a',true),
      pvTable([['Damage',Math.round(effDmg({...w,lvl:l})),Math.round(effDmg({...w,lvl:n}))]],'NOW','NEXT')+(ms?pvNote('Unlocks '+String(ms).toUpperCase()+': '+WEAPON.fxDesc[n],'gold'):'')); }
  if(v.t==='wick'){ const U=WICK_UPG[v.id], l=v.level, n=Math.min(U.max,l+1);
    if(v.max) return pvWrap('WICK PREVIEW',U.name.toUpperCase(),'<DIV class="pv-cards one">'+pvCard('MAX'+(U.max>1?' · LV '+l:''),wickSpec(v.ranks,{id:v.id,rank:l}),'Wick',U.name.toUpperCase(),'#5fd08a')+'</DIV>',pvNote(U.desc(Math.max(0,l-1)),'gold')+pvNote('Fully trained.'),true);
    const locked=U.req&&!U.req(H);
    return pvWrap('WICK PREVIEW',U.name.toUpperCase(),pvCard('NOW · LV '+l,wickSpec(v.ranks,{id:v.id,rank:l}),'Wick',l?'LEVEL '+l:'NOT TRAINED','#b9b0a4')+pvArrow+pvCard('AFTER · LV '+n,wickSpec(v.ranks,{id:v.id,rank:n}),'Wick','LEVEL '+n+(U.max>1?' / '+U.max:''),'#ffd36a',true),
      pvTable([['Rank',l,n]],'NOW','AFTER')+pvNote('After: '+U.desc(l),'gold')+(locked?pvNote('Locked · '+U.reqTxt,'bad'):'')); }
  return ''; }
function renderPreview(r){ const elp=$('st-preview'); if(!elp) return; try{ elp.innerHTML=buildPreview(r); elp.scrollTop=0; }catch(e){ elp.innerHTML=''; } }
function stationAct(i,alt){ const r=stRows[i]; if(!r) return false; if(alt){ if(!r.ok2||!r.fn2) return false; r.fn2(); } else { if(!r.ok||!r.fn){ if(r.btn&&stId==='shop'&&r.price!==undefined&&H.gold<r.price){ stLine=pick(MERCHANT.broke); renderStation(); } Audio.play('hurt'); return false; } r.fn(); } renderStation(); return true; }
function stationKey(c){ if(c==='Escape'||c==='Pad1'||c==='KeyE'||c==='Interact'||c==='KeyF') closeStation();
  else if(c==='ArrowUp'||c==='KeyW'||c==='Pad12'){ stSel=(stSel-1+stRows.length)%Math.max(1,stRows.length); renderStation(); }
  else if(c==='ArrowDown'||c==='KeyS'||c==='Pad13'){ stSel=(stSel+1)%Math.max(1,stRows.length); renderStation(); }
  else if(c==='ArrowLeft'||c==='ArrowRight'||c==='KeyA'||c==='KeyD'||c==='KeyQ'||c==='Tab'||c==='Pad4'||c==='Pad5'||c==='Pad14'||c==='Pad15'){ const n=TABS[stId].length; stTab=(stTab+(c==='ArrowLeft'||c==='KeyA'||c==='KeyQ'||c==='Pad4'||c==='Pad14'?n-1:1))%n; stSel=0; renderStation(); Audio.play('ui'); }
  else if(c==='Enter'||c==='Space'||c==='Pad0') stationAct(stSel); else if(c==='KeyX'||c==='Pad2') stationAct(stSel,true); }
$('station').addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-tab],[data-act],[data-act2],.srow'); if(!t||state!=='station') return; if(t.dataset.tab!==undefined){ stTab=+t.dataset.tab; stSel=0; renderStation(); Audio.play('ui'); return; }
  if(t.dataset.act!==undefined){ stSel=+t.dataset.act; stationAct(stSel); return; } if(t.dataset.act2!==undefined){ stSel=+t.dataset.act2; stationAct(stSel,true); return; } if(t.dataset.i!==undefined){ stSel=+t.dataset.i; renderStation(); } });
// ---- save / load ----
function saveGame(){ flushMeta(); try{ const s={v:1,depth,runSeed,t:Date.now(),hero:{id:heroSel.id,name:heroSel.name,pal:heroSel.pal},mode:{hc:hardcore,ng:ngLvl,dsc:descent},H:{maxHp:H.maxHp,lvl:H.lvl,xp:H.xp,pts:H.pts,str:H.str,dex:H.dex,con:H.con,potions:H.potions,bombs:H.bombs,gold:H.gold,mats:{...H.mats},shards:H.shards|0,runes:cleanRunes(H.runes),sk:{...(H.sk||{})},sp:H.sp|0,weapon:cleanItem(H.weapon),armor:cleanItem(H.armor),trinket:cleanItem(H.trinket),bag:H.bag.map(cleanItem),stash:H.stash.map(cleanItem),upg:{...H.upg},wick:cleanWick(H.wick),turrets:H.turrets,buffs:{...H.buffs},trophies:{...(H.trophies||{})}},stats:{...stats},got:[...got],ds:(descent&&DS)?{tk:DS.tk,dev:DS.dev,t0:DS.t0,log:DS.log,taint:!!DS.taint}:undefined};
  storeSet(descent?DSAVE_KEY:SAVE_KEY,JSON.stringify(s)); return true; }catch(e){ return false; } }
function loadSave(key){ const k=key||SAVE_KEY; let raw=null; try{ raw=storeGet(k); const s=JSON.parse(raw||'null'); if(!s||s.v!==1||!s.H||typeof s.H!=='object'||Array.isArray(s.H)||!(s.depth>=1)){ if(PC&&raw){ storeSet(k+'.bad',raw); storeRemove(k); } return null; } return s; }catch(e){ if(PC&&raw){ try{ storeSet(k+'.bad',raw); storeRemove(k); }catch(err){} } return null; } }
function applySave(s){ if(TEST&&window.__gd8Throw) throw new Error('gd8 test: forced applySave failure'); const h=s.H, arr=v=>Array.isArray(v)?v:[], num=(v,d)=>isFinite(v)?+v:d, item=it=>it&&it.kind&&it.name?{kind:it.kind,rarity:RMUL[it.rarity]?it.rarity:'common',name:String(it.name),val:num(it.val,1),lvl:clamp(num(it.lvl,1)|0,1,10),aff:Array.isArray(it.aff)?it.aff.filter(a=>a&&AFFIX[a.k]&&isFinite(a.v)).slice(0,4).map(a=>({k:a.k,v:+a.v})):[],...(it.unique?{unique:String(it.unique)}:{})}:null;
  { const h0=s.hero&&typeof s.hero==='object'?s.hero:null; setHeroSel(h0&&h0.id==='f'?'f':'m',h0?h0.name:'',h0?h0.pal:0); }
  depth=Math.max(1,s.depth|0); runSeed=num(s.runSeed,1); hardcore=!!(s.mode&&s.mode.hc); ngLvl=s.mode?Math.max(0,Math.min(9,s.mode.ng|0)):0; descent=!!(s.mode&&s.mode.dsc); DS=descent?dsFromSave(s.ds):null; if(descent){ hardcore=false; ngLvl=0; }
  Object.assign(H,{lvl:num(h.lvl,1),xp:num(h.xp,0),pts:num(h.pts,0),str:num(h.str,0),dex:num(h.dex,0),con:num(h.con,0),potions:num(h.potions,3),bombs:num(h.bombs,3),gold:num(h.gold,0),mats:{scrap:0,bone:0,cloth:0,gear:0,core:0},weapon:item(h.weapon)||{name:'Trusty Saw-Pipe',kind:'weapon',rarity:'common',val:12,lvl:1},armor:item(h.armor),trinket:item(h.trinket),bag:arr(h.bag).map(item).filter(Boolean).slice(0,BAG_MAX),stash:arr(h.stash).map(item).filter(Boolean).slice(0,24),upg:{},wick:cleanWick(h.wick),turrets:clamp(num(h.turrets,0),0,3),buffs:{},buffsActive:{},heal:0,iframe:0,hurtT:0,st:'free'});
  for(const m of MAT_IDS) H.mats[m]=Math.max(0,num(h.mats&&h.mats[m],0)|0); H.shards=clamp(num(h.shards,0)|0,0,99999); H.runes=cleanRunes(h.runes); H.sk=cleanSk(h.sk,heroSel.id==='f'?'f':'m'); H.sp=isFinite(h.sp)&&h.sp>=0?Math.min(999,h.sp|0):Math.max(0,(H.lvl-1)+(depth-1)-spentAll(heroSel.id==='f'?'f':'m',H.sk)); for(const k of BUILD_IDS.concat(['turretBuilt'])) if(h.upg&&isFinite(h.upg[k])) H.upg[k]=h.upg[k]|0; for(const k in BUFFS) if(h.buffs&&h.buffs[k]) H.buffs[k]=true; H.trophies={}; for(const k in TROPHY) if(h.trophies&&h.trophies[k]>0) H.trophies[k]=Math.min(99,h.trophies[k]|0);
  Object.assign(stats,(s.stats&&typeof s.stats==='object'&&!Array.isArray(s.stats))?s.stats:{}); got.clear(); for(const g of arr(s.got)) got.add(g); applyUpgrades(); recalc(); H.hp=H.maxHp; H.en=H.maxEn; }
let newConfirmT=-99;
function refreshTitle(){ const s=loadSave(); const c=$('t-cont'), n=$('t-new'), i=$('t-save'); if(!c) return; c.style.display=s?'':'none'; i.textContent=s?'SAVED · FLOOR '+s.depth+' AHEAD · LV '+s.H.lvl+' · '+s.H.gold+' GOLD':''; n.textContent=s&&clock-newConfirmT<3?'ERASE SAVE? PRESS AGAIN':(s?'NEW RUN':'ENTER THE DUNGEON'); const r=$('d-retry'); if(r) r.style.display=s?'':'none'; const md=$('t-mode'), ng=$('t-ng'), m=META; if(md){ md.textContent=pendingHC?'☠ HARDCORE: ON':'HARDCORE: OFF'; md.classList.toggle('hc',pendingHC); } if(ng){ ng.style.display=m.ng>0?'':'none'; ng.textContent='NEW GAME+'+m.ng; } remTitle(); if(state==='title') titleRender(); }
setInterval(()=>{ if(state==='title'||state==='dead') refreshTitle(); },500);
// ================= GD-7 · THE REMAINDER (Endless Descent) =================
// Rules live in descent.js (shared with the server). Network + offline queue live in board.js. Nothing here may throw into the game loop.
const DSAVE_KEY='remnant.descent.v1';
BD.config(PC|| (TEST&&!Q.has('boardtest')) ? {test:false,url:'off'} : TEST?{test:Q.has('boardtest'),url:Q.has('boardtest')?(Q.get('board')||undefined):'off'}:{test:false,url:undefined});
const fmtN=(n)=>Math.round(n||0).toLocaleString('en-US');
const fmtT=(sec)=>{ sec=Math.max(0,Math.round(sec)); const h=sec/3600|0, mi=(sec%3600)/60|0, s=sec%60; return (h?h+':'+String(mi).padStart(2,'0'):String(mi).padStart(2,'0'))+':'+String(s).padStart(2,'0'); };
const remUnlocked=()=>!!(META.dsc||META.wins>0||(META.maxFloor>=15)||bestN('b:remnant')>0);
function dsNew(){ return {tk:null,dev:BD.devId(),t0:Date.now(),log:[],cur:null,taint:false,result:null,sent:false}; }
function dsFromSave(o){ const d=dsNew(); if(o&&typeof o==='object'){ if(typeof o.tk==='string'&&o.tk.length<600) d.tk=o.tk; if(typeof o.dev==='string'&&/^[a-f0-9]{16,40}$/.test(o.dev)) d.dev=o.dev; d.t0=isFinite(o.t0)?+o.t0:d.t0; d.taint=!!o.taint; d.log=(Array.isArray(o.log)?o.log:[]).slice(0,600).map(x=>({d:x.d|0,c:x.c?1:0,left:x.left|0,g:x.g|0,m:x.m|0,e:x.e|0,b:x.b|0,h:x.h|0,ms:x.ms|0,lvl:x.lvl|0})); } return d; }
function dsBegin(n){ if(!DS) return; DS.cur={d:n,c:0,left:0,g:0,m:0,e:0,b:0,h:0,ms:0,lvl:H.lvl}; }
function dsEntry(c){ const x=DS.cur; return {d:x.d,c:c?1:0,left:c?Math.max(0,Math.floor(floorTimer)):0,g:x.g,m:x.m,e:x.e,b:x.b,h:x.h,ms:Math.round(x.ms),lvl:H.lvl}; }
function dsClear(){ if(!DS||!DS.cur) return; DS.log.push(dsEntry(1)); DS.cur=null; }
function dsKill(e){ if(!DS||!DS.cur) return; if(e===boss) DS.cur.b++; else if(e.elite) DS.cur.e++; else if(e.variant==='mite') return; else if(NEWMIN.has(e.variant)) DS.cur.m++; else DS.cur.g++; }
function dsHasCur(){ return !!(DS&&DS.cur&&(DS.cur.ms>0||DS.cur.g+DS.cur.m+DS.cur.e+DS.cur.b>0)); }
function dsScore(){ return D.scoreRun(dsHasCur()?DS.log.concat([dsEntry(0)]):DS.log); }
function dsPatchSaveTicket(){ try{ const s=JSON.parse(storeGet(DSAVE_KEY)||'null'); if(s&&s.ds&&DS){ s.ds.tk=DS.tk; storeSet(DSAVE_KEY,JSON.stringify(s)); } }catch(e){} }
function dsGetTicket(then){ const run=DS; BD.ticket(heroSel.id).then(r=>{ if(DS!==run) return; if(r&&r.ok&&r.tk){ run.tk=r.tk; dsPatchSaveTicket(); } if(then) then(!!run.tk); }).catch(()=>{ if(then) then(false); }); }
function dsRunStart(){ if(!DS) return; DS.taint=false; if(!BD.enabled()||(TEST&&!Q.has('boardtest'))){ setTimeout(()=>{ if(descent&&state==='play') toast('THE REMAINDER · ONE LIFE · HOW DEEP CAN YOU GO?',3); },900); return; } dsGetTicket((ok)=>{ if(!ok&&descent&&DS) toast('LEADERBOARD OFFLINE · WILL RETRY BEFORE YOU DESCEND',3.6); }); setTimeout(()=>{ if(descent&&state==='play') toast('THE REMAINDER · ONE LIFE · HOW DEEP CAN YOU GO?',3); },900); }
function dsTicketRetry(){ if(!BD.enabled()||!DS||DS.tk||DS.log.length||(TEST&&!Q.has('boardtest'))) return; dsGetTicket((ok)=>{ if(!ok&&descent&&DS&&!DS.tk) toast('LEADERBOARD OFFLINE · THIS RUN WILL BE UNRANKED',3.6); }); }
// ---- run end ----
function abandonRun(){ el.pause.classList.remove('show'); toggleBestiary(false); pConf=null; clearTransient(); if(!descent||!DS){ resumeGame(); return; } state='dead'; Audio.sting('death'); descentOver('abandon'); }
function descentOver(reason){
  const why=reason==='sealed'?'sealed':reason==='abandon'?'abandon':'death';
  flushMeta(); storeRemove(DSAVE_KEY);
  if(dsHasCur()) DS.log.push(dsEntry(0)); DS.cur=null;
  const res=D.scoreRun(DS.log), st=D.runStats(DS.log), old=META.dbest?META.dbest.score:0, pb=DS.log.length>0&&res.total>old;
  if(pb) META.dbest={score:res.total,depth:st.depth,t:Date.now()}; META.druns=(META.druns|0)+1; saveMeta(META);
  const pool=HOST[why==='sealed'?'sealed':'death'];
  DS.result={total:res.total,floors:res.floors,killPts:res.kills,speed:res.speed,...st,pb,why,timeSec:stats.time,quote:why==='abandon'?'You walked away from the stairs. They will wait.':pool[(Math.random()*pool.length)|0],rank:null};
  el.dead.classList.remove('show'); renderResults(); $('dres').classList.add('show'); dresSel=0; dresRender(); refreshTitle();
  dsSend();
}
function renderResults(){ const R=DS.result; $('dr-title').textContent=R.why==='sealed'?'TIME RAN OUT':R.why==='abandon'?'DESCENT ABANDONED':'YOU DIED'; updateHeroLabels();
  $('dr-quote').textContent='“'+R.quote+'”'; $('dr-score').textContent=fmtN(R.total);
  $('dr-stats').innerHTML='<div>DEPTH<b>'+R.depth+'</b></div><div>KILLS<b>'+fmtN(R.kills)+'</b></div><div>ELITES<b>'+fmtN(R.elites)+'</b></div><div>TIME<b>'+fmtT(R.timeSec)+'</b></div>';
  $('dr-brk').innerHTML='FLOORS <b>'+fmtN(R.floors)+'</b> · KILLS <b>'+fmtN(R.killPts)+'</b> · SPEED <b>'+fmtN(R.speed)+'</b>';
  $('dr-rank').innerHTML=R.pb?'NEW PERSONAL BEST':'SCORE'; $('dr-sub').className='mk-ok'; $('dr-sub').textContent=''; }
function dsRankLine(r){ const R=DS.result; let s='RANK <i>#'+r.rank+'</i>'+(r.pct?' · TOP '+r.pct+'% THIS WEEK':''); if(R.pb) s+=' · NEW PERSONAL BEST'; return s; }
async function dsSend(){
  const R=DS.result, run=DS, sub=$('dr-sub'), rk=$('dr-rank'); const say=(t,cls)=>{ if(DS!==run) return; sub.className='mk-ok'+(cls?' '+cls:''); sub.textContent=t; };
  if(!BD.enabled()){ say(R.pb?'PERSONAL BEST SAVED':'RUN COMPLETE',''); return; }
  if(!DS.log.length){ say('NO FLOORS PLAYED · NOTHING TO SUBMIT','warn'); return; }
  if(DS.taint){ say('UNRANKED RUN · DEBUG TOOLS WERE USED','warn'); return; }
  if(!DS.tk){ say('UNRANKED RUN · THE BOARD WAS OFFLINE WHEN YOU DESCENDED','warn'); return; }
  const p={tk:DS.tk,dev:DS.dev,name:D.cleanName(heroSel.name,heroSel.id),hero:heroSel.id,log:DS.log.map(x=>({...x})),claim:R.total,taint:0,v:BD.VERSION};
  say('SUBMITTING SCORE…','');
  let r; try{ r=await BD.submit(p); }catch(e){ r={ok:false,err:'offline'}; }
  if(DS!==run) return;
  if(r.ok){ R.rank=r.rank; if(r.rank){ rk.innerHTML=dsRankLine(r); say('✓ SCORE SUBMITTED',''); } else say('✓ SCORE RECEIVED · NOT LISTED','warn'); }
  else if(r.status&&[400,403,409,410,413].includes(r.status)){ say('SCORE COULD NOT BE SUBMITTED ('+(r.err||r.status)+')','warn'); }
  else { BD.enqueue(p); say('BOARD OFFLINE · SCORE SAVED, IT WILL BE SENT NEXT TIME YOU ARE ONLINE','warn'); }
}
// ---- results screen buttons ----
let dresSel=0;
const dresItems=()=>PC?['dr-again','dr-title-btn']:['dr-again','dr-lb','dr-title-btn'];
function dresRender(){ dresItems().forEach((id,i)=>$(id).classList.toggle('psel',i===dresSel)); }
function dresKey(c){ const n=dresItems().length;
  if(c==='ArrowLeft'||c==='KeyA'||c==='Pad14'||c==='ArrowUp'||c==='Pad12'){ dresSel=(dresSel+n-1)%n; dresRender(); Audio.play('ui'); return; }
  if(c==='ArrowRight'||c==='KeyD'||c==='Pad15'||c==='ArrowDown'||c==='Pad13'){ dresSel=(dresSel+1)%n; dresRender(); Audio.play('ui'); return; }
  if(c==='DescAgain'||c==='KeyR'){ startDescent(); return; } if(!PC&&(c==='RemLb'||c==='KeyL'||c==='Pad3')){ openLb('dead'); return; } if(c==='DescTitle'||c==='Escape'||c==='Pad1'){ descToTitle(); return; }
  if(c==='Enter'||c==='Space'||c==='Pad0'||c==='Pad9'){ const id=dresItems()[dresSel]; if(id==='dr-again') startDescent(); else if(id==='dr-lb') openLb('dead'); else descToTitle(); } }
function descToTitle(){ clearTransient(); toTitleScreen(); el.title.classList.add('show'); refreshTitle(); updateHeroLabels(); cam.tx=H.x; cam.tz=H.z; window.__sceneTris=undefined; lastInput=clock; newConfirmT=-99; flushBoardUI(); }
function startDescent(){ $('dres').classList.remove('show'); $('rem').classList.remove('show'); $('lb').classList.remove('show'); state='title'; maybeSelect('new',{descent:true}); }
function continueDescent(){ const s=loadSave(DSAVE_KEY); if(!s||!remUnlocked()){ startDescent(); return; } applySave(s); descent=true; if(!DS) DS=dsNew(); Minimap.init(); buildSafe(depth,false); goPlay(); toast('WELCOME BACK · DEPTH '+depth+' AHEAD',2.4); if(!DS.tk&&!DS.log.length) dsTicketRetry(); }
// ---- title button + mode card ----
function remTitle(){ const rm=$('t-rem'); if(!rm) return; const un=remUnlocked(); rm.classList.toggle('lock',!un); const sub=$('t-rem-sub'); sub.textContent=un?('ENDLESS DESCENT'+(META.dbest&&META.dbest.depth?' · BEST DEPTH '+META.dbest.depth:'')):(PC?'LOCKED · BEAT THE SEASON TO UNLOCK':'LOCKED · BEAT FLOOR 15 TO UNLOCK'); $('t-rem-new').style.display=(un&&!META.dseen)?'':'none'; }
let remSel=0, remConfirm=false, lastFlush=null;
const remItems=()=>['rem-cont','rem-go','rem-lb','rem-back'].filter(id=>$(id)&&!$(id).classList.contains('off')&&!(PC&&id==='rem-lb'));
function remRender(){ const un=remUnlocked(), sv=un?loadSave(DSAVE_KEY):null;
  $('rem-cont').classList.toggle('off',!sv); $('rem-go').classList.toggle('off',!un); $('rem-go').textContent=sv?(remConfirm?'ERASE RUN? PRESS AGAIN':'NEW DESCENT'):'DESCEND';
  $('rem-go').classList.toggle('mk-primary',!sv);
  $('rem-best').textContent=META.dbest&&META.dbest.score?('YOUR BEST · DEPTH '+META.dbest.depth+' · '+fmtN(META.dbest.score)):(un?'NO DESCENT YET · BE THE FIRST TO REACH THE BOTTOM':'');
  const q=BD.queue().length; $('rem-note').textContent=!un?(PC?'LOCKED · BEAT THE SEASON TO UNLOCK':'LOCKED · BEAT FLOOR 15 (SEASON COMPLETE) TO UNLOCK'):sv?('SAVED DESCENT · DEPTH '+sv.depth+' · LV '+sv.H.lvl):(lastFlush?lastFlush:(q?q+' SCORE'+(q>1?'S':'')+' WAITING TO BE SENT':''));
  const it=remItems(); remSel=Math.max(0,Math.min(it.length-1,remSel)); for(const id of ['rem-cont','rem-go','rem-lb','rem-back']) $(id).classList.toggle('psel',id===it[remSel]); }
function openRem(){ if(state!=='title') return; state='rem'; remConfirm=false; remSel=0; if(remUnlocked()&&!META.dseen){ META.dseen=1; saveMeta(META); } $('rem').classList.add('show'); remRender(); Audio.play('ui'); }
function closeRem(){ $('rem').classList.remove('show'); state='title'; remConfirm=false; refreshTitle(); }
function remKey(c){ const it=remItems(), n=it.length;
  if(c==='RemBack'||c==='Escape'||c==='Pad1'){ closeRem(); return; }
  if(c==='ArrowLeft'||c==='ArrowUp'||c==='KeyA'||c==='KeyW'||c==='Pad14'||c==='Pad12'){ remSel=(remSel+n-1)%n; remConfirm=false; remRender(); Audio.play('ui'); return; }
  if(c==='ArrowRight'||c==='ArrowDown'||c==='KeyD'||c==='KeyS'||c==='Pad15'||c==='Pad13'){ remSel=(remSel+1)%n; remConfirm=false; remRender(); Audio.play('ui'); return; }
  let id=null; if(c==='RemGo') id='rem-go'; else if(c==='RemCont') id='rem-cont'; else if(c==='RemLb') id='rem-lb'; else if(c==='Enter'||c==='Space'||c==='Pad0'||c==='Pad9') id=it[remSel];
  if(!id) return; Audio.play('ui');
  if(id==='rem-lb'){ if(!PC) openLb('rem'); return; }
  if(id==='rem-cont'){ continueDescent(); return; }
  if(id==='rem-go'){ if(!remUnlocked()) return; if(loadSave(DSAVE_KEY)&&!remConfirm){ remConfirm=true; remRender(); return; } startDescent(); } }
for(const id of ['rem-cont','rem-go','rem-lb','rem-back']) $(id).addEventListener('pointermove',()=>{ if(state!=='rem') return; const i=remItems().indexOf(id); if(i>=0&&i!==remSel){ remSel=i; remRender(); } });
// ---- leaderboard screen ----
let lbPer='week', lbHero='a', lbFrom='title', lbReq=0, lbSel=0;
const HNAME={m:'FLINTLOCK',f:'VESPER'};
function lbRender(rows,me,msg,foot){ const own=(x)=>me&&x.r===me.r&&x.n===me.n&&x.s===me.s; const row=(x,pin)=>'<tr class="'+(own(x)?'me ':'')+'r'+(pin?0:x.r)+'"><td>#'+x.r+'</td><td class="n"><span class="pf '+x.h+'"></span>'+escapeHtml(x.n)+(own(x)?' <small class="mk-ember">◀ YOU</small>':'')+'</td><td>'+(HNAME[x.h]||'')+'</td><td class="num">'+x.d+'</td><td class="num">'+fmtN(x.s)+'</td><td class="dt">'+new Date(x.t).toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</td></tr>';
  const head='<tr><th>RANK</th><th>NAME</th><th>HERO</th><th class="num">DEPTH</th><th class="num">SCORE</th><th class="dt">DATE</th></tr>';
  $('lb-table').innerHTML=head+(rows||[]).map(x=>row(x)).join(''); $('lb-pin').innerHTML=(me&&rows&&me.r>rows.length)?row(me,1):''; $('lb-msg').textContent=msg||''; $('lb-foot').textContent=foot||''; }
const escapeHtml=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function lbTabs(){ $('lb-wk').classList.toggle('on',lbPer==='week'); $('lb-all').classList.toggle('on',lbPer==='all'); for(const [id,h] of [['lb-ha','a'],['lb-hm','m'],['lb-hf','f']]) $(id).classList.toggle('on',lbHero===h); }
async function lbReload(){ const my=++lbReq; lbTabs(); lbRender([],null,'LOADING…',''); let r; try{ r=await BD.top(lbPer,lbHero); }catch(e){ r={ok:false}; } if(my!==lbReq||state!=='lb') return;
  if(!r.ok){ lbRender([],null,'LEADERBOARD OFFLINE · TRY AGAIN LATER',''); return; }
  const foot=(lbPer==='week'?fmtN(r.total)+' DESCENTS THIS WEEK · RESETS MON 12:00 AM ET':fmtN(r.total)+' RANKED DESCENTS ALL TIME');
  lbRender(r.rows,r.me,r.cached?'OFFLINE · SHOWING THE LAST SAVED BOARD':(r.rows.length?'':'NO DESCENTS YET — BE THE FIRST'),foot); if(r.me&&!r.cached){ const el_=$('lb-scroll'); const t=$('lb-table').querySelector('tr.me'); if(t) setTimeout(()=>{ try{ t.scrollIntoView({block:'nearest'}); }catch(e){} },30); } }
function openLb(from){ if(PC||!BD.enabled()){ if(from==='dead'){ state='dead'; } else if(from==='rem'){ state='rem'; $('rem').classList.add('show'); remRender(); } return; } lbFrom=from||'title'; state='lb'; lbPer='week'; lbHero='a'; lbSel=0; $('rem').classList.remove('show'); $('lb').classList.add('show'); lbReload(); Audio.play('ui'); }
function closeLb(){ $('lb').classList.remove('show'); lbReq++; if(lbFrom==='dead'&&descent&&DS&&DS.result){ state='dead'; } else if(lbFrom==='rem'){ state='rem'; $('rem').classList.add('show'); remRender(); } else { state='title'; refreshTitle(); } }
function lbKey(c){
  if(c==='LbBack'||c==='Escape'||c==='Pad1'||c==='Enter'||c==='Pad0'||c==='Pad9'||c==='Space'){ closeLb(); return; }
  const H3=['a','m','f'];
  if(c==='LbWeek'){ lbPer='week'; lbReload(); return; } if(c==='LbAll'){ lbPer='all'; lbReload(); return; }
  if(c==='LbHeroA'){ lbHero='a'; lbReload(); return; } if(c==='LbHeroM'){ lbHero='m'; lbReload(); return; } if(c==='LbHeroF'){ lbHero='f'; lbReload(); return; }
  if(c==='ArrowLeft'||c==='ArrowRight'||c==='KeyA'||c==='KeyD'||c==='Pad14'||c==='Pad15'){ lbPer=lbPer==='week'?'all':'week'; Audio.play('ui'); lbReload(); return; }
  if(c==='ArrowUp'||c==='ArrowDown'||c==='KeyW'||c==='KeyS'||c==='Pad12'||c==='Pad13'){ const d=(c==='ArrowUp'||c==='KeyW'||c==='Pad12')?-1:1; lbHero=H3[(H3.indexOf(lbHero)+d+3)%3]; Audio.play('ui'); lbReload(); return; } }
// ---- offline queue ----
function flushBoardUI(){ if(!BD.enabled()||!BD.queue().length) return; BD.flush().then(r=>{ if(r&&r.sent&&r.last){ lastFlush='SCORE SUBMITTED · '+(r.last.rank?'RANK #'+r.last.rank+' THIS WEEK':'RECEIVED'); if(state==='rem') remRender(); } }).catch(()=>{}); }
setTimeout(flushBoardUI,2500); addEventListener('online',()=>flushBoardUI());

// ---------------- boot ----------------
const tcBomb=tc?tc.root.querySelector('#tcd-bomb'):null, tcPot=tc?tc.root.querySelector('#tb-potn'):null;
if(TOUCH&&!Q.get('px')&&Math.min(innerWidth,innerHeight)<500){ pxScale=2; resize(); }
if(PC){ applyPcGfx(); applyPcDisplay(); const col=$('rem-rank-col'); if(col) col.innerHTML='<b>PERSONAL BEST</b><span>Depth, speed and kills become a score. Beat your own best descent.</span>'; if($('rem-lb')) $('rem-lb').classList.add('off'); if($('dr-lb')) $('dr-lb').style.display='none'; }
Minimap.init(); if(SKIPSAFE) buildLevel(1); else buildSafe(1,false); el.title.classList.add('show'); refreshTitle(); updateHeroLabels(); cam.tx=H.x; cam.tz=H.z; requestAnimationFrame(frame);
// test / debug API (used by the headless test; harmless in normal play)
// switch the music the moment a level is built (don't wait for the next frame)
{ const _bl=buildLevel, _bs=buildSafe; buildLevel=function(...a){ const r=_bl(...a); try{ Audio.setMode(audioMode()); }catch(e){} return r; }; buildSafe=function(...a){ const r=_bs(...a); try{ Audio.setMode(audioMode()); }catch(e){} return r; }; }
function bossBigHit(){ if(!boss) return 0; const BK0=FR.boss||1, K=boss.kind; if(K==='warden') return (boss.variant?32:26)*BK0*bossMul(BK0); const Y=(K==='briar'||K==='rime'||K==='astro'||K==='archivist'||K==='prelate'||K==='gardener'||K==='horologist'||K==='vanity'||K==='conductor'||K==='remnant'||K==='psalmist'||K==='cartographer'||K==='almoner'||K==='quietus'||K==='palinodist'||K==='regent'||K==='keening'||K==='keelwright'||K==='lamplighter'||K==='colophon'); const dm0=Y?(1.3+0.05*(bioN-6))*BK0:(bioN>=5?1.2:bioN===4?1.1:1)*BK0; return 26*dm0*bossMul(dm0); }
window.__game={ D, bossBig:()=>bossBigHit(), bossBigOld:()=>{ const BK0=FR.boss||1, K=boss.kind; if(K==='warden') return (boss.variant?32:26)*BK0; const Y=(K==='briar'||K==='rime'||K==='astro'||K==='archivist'||K==='prelate'||K==='gardener'||K==='horologist'||K==='vanity'||K==='conductor'||K==='remnant'||K==='psalmist'||K==='cartographer'||K==='almoner'||K==='quietus'||K==='palinodist'||K==='regent'||K==='keening'||K==='keelwright'||K==='lamplighter'||K==='colophon'); return 26*(Y?(1.3+0.05*(bioN-6))*BK0:(bioN>=5?1.2:bioN===4?1.1:1)*BK0); }, WIND_MIN, get crates(){return crates;}, get lootArr(){return loot;}, get props(){return props;}, get caches(){return caches;}, openCrate:(c)=>openCrate(c), breakProp:(p)=>breakProp(p), openCache:(c)=>openCache(c), sv:(i)=>sellValue(i), resizeNow:()=>resize(), adaptJudge:(a)=>adaptJudge(a), get adaptInfo(){ return {ref:adaptRef,lock:adaptUpLock,scale:RES_SCALE}; }, get sceneKey(){ return sceneKey; }, get rtId(){ return rt?rt.texture.uuid:''; }, fadeTest:()=>{ fadeTo(()=>{}); }, get rInfoMem(){ return {tex:renderer.info.memory.textures,geo:renderer.info.memory.geometries,prog:renderer.info.programs?renderer.info.programs.length:0}; }, get edgeN(){ return edge.length; }, actBoss:()=>{ if(boss&&!boss.dead) activateBoss(); }, get hs(){ return {hp:Math.round(H.hp),maxHp:H.maxHp,gold:H.gold,xp:H.xp,lvl:H.lvl,pts:H.pts,potions:H.potions,bombs:H.bombs,w:H.weapon&&(H.weapon.name+'|'+H.weapon.val+'|'+H.weapon.lvl),a:H.armor&&(H.armor.name+'|'+H.armor.val),bag:H.bag.length,mats:{...H.mats},kills:stats.kills,fc:stats.floorsCleared,x:H.x,z:H.z}; }, setH:(o)=>Object.assign(H,o), giveBag:(it)=>H.bag.push(it), get rinfo(){ return {geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,calls:perf.calls,scene:scene.children.length}; }, get pui(){ const v=id=>{ const e=document.getElementById(id); return !!e&&e.offsetParent!==null; }; const sel=[...document.querySelectorAll('#pause .psel')].map(e=>e.id); return {conf:pConf,sel,acts:v('p-acts'),confVis:v('p-conf'),rst:v('pa-rst'),rstDis:document.getElementById('pa-rst').classList.contains('dis'),paused:document.getElementById('pause').classList.contains('show'),snapN:floorSnap&&floorSnap.n,floorN,boss:!!boss}; }, get audN(){ return Audio.liveN; }, get audMode(){ return Audio.modeNow; }, get saveRaw(){ return localStorage.getItem(SAVE_KEY); }, get heroSel(){ return {...heroSel,female:!!hero.female,visM:heroM.group.visible,visF:heroF?heroF.group.visible:null,glowParent:wGlowRef&&wGlowRef.parent===hero.saw,palCols:heroF?[...heroF.palBase].slice(0,40).map(([m,b])=>[b.src.toString(16),m.color.getHexString()]):null}; }, get sel(){ return charSel?charSel.state():null; }, get minimap(){ return Minimap.info(); }, MINION_PLAN:(n)=>MINION_PLAN(n), LAST_FLOOR, get still(){ return W&&W.still; }, get smokes(){ return smokes.filter(s=>!s.dead).length; }, get META(){ return META; }, bestDmg:(e)=>bestDmg(e), bossesLogged:()=>bossesLogged(), toggleBestiary:(v)=>toggleBestiary(v), flushMeta:()=>flushMeta(), logKill:(k,n)=>logKill(k,n), get hardcore(){ return hardcore; }, get ngLvl(){ return ngLvl; }, get pendingHC(){ return pendingHC; }, meta:()=>loadMeta(), newRunOpt:(o)=>newRun(o), finishWin:()=>finishWin(), die:(r)=>die(r||'test'), get FR(){ return FR; }, floorRow:(d)=>floorRow(d), get trophies(){ return H.trophies||{}; }, forgeUnique:(k)=>forgeUnique(k), get streak(){ return streak; }, get streakMul(){ return streakMul(); }, killEnemy:(e)=>killEnemy(e,'hit'), get empowered(){ return empowered; }, get slowMo(){ return slowMo; }, get perfectN(){ return perfectN; }, get lastHit(){ return lastHit; }, perfectDodge:()=>perfectDodge(), makeGear:(k,r)=>makeGear(k,r), affSum:(k)=>affSum(k), statTxt:(it)=>statTxt(it), cleanItem:(it)=>cleanItem(it), recalc:()=>recalc(), damageEnemy:(e,a)=>damageEnemy(e,a,0,0,0,false,'hero'), get camDbg(){ return [+cam.dist.toFixed(1),+(cam.bf||0).toFixed(2),cam.zoomT,boss&&boss.kind,boss&&boss.active,cam.tx,cam.tz]; }, get scene(){ return scene; }, get rdr(){ return renderer; }, get cam3(){ return camera; }, get slowT(){ return slowT; }, get speedScale(){ return slowT>0?0.55:1; }, get drawCalls(){ return perf.calls; }, get hazards(){ return hazards.filter(h=>!h.done).length; }, get bossSt(){ return boss?{kind:boss.kind,st:boss.st,phase2:boss.phase2,hp:boss.hp,max:boss.max,active:boss.active,dead:boss.dead}:null; }, get bossPos(){ return boss?{x:boss.x,z:boss.z,dir:L.pit.dir}:null; }, get traps(){ return W&&W.traps||[]; }, get Lrooms(){ return L.rooms; }, devFloor:(n)=>{ NEWF=true; buildLevel(n); }, toast:(s,t)=>toast(s,t), fireAch:(id)=>{ achQ.push(ACH[id]); }, Audio, audioMode, get scene(){return scene;}, toScreen:(x,y,z)=>{ const v=new THREE.Vector3(x,y,z).project(camera); return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]; }, get stRows(){return stRows.map(r=>({name:r.name,btn:r.btn,ok:!!r.ok}));}, get stState(){return [stId,stTab];}, get H(){return H;}, get P(){return P;}, get state(){return state;}, get enemies(){return enemies;}, get boss(){return boss;}, get L(){return L;}, get floor(){return floorN;}, get descent(){return descent;}, get DS(){return DS;}, get bioN(){return bioN;}, D, BD, remUnlocked:()=>remUnlocked(), openRem:()=>openRem(), openLb:(f)=>openLb(f), dsScore:()=>dsScore(), descentOver:(r)=>descentOver(r), frow:(d)=>frow(d), setMeta:(o)=>{ Object.assign(META,o); saveMeta(META); refreshTitle(); }, get perf(){return perf;}, perfStats, T, cam,
  touch:TOUCH, get pxScale(){return pxScale;}, start:()=>{ if(loadSave()) continueRun(); else newRun(); }, get inSafe(){return inSafe;}, get depth(){return depth;}, get FR(){return FR;}, get nearStation(){return nearStation;}, get stats(){return stats;}, get matDrops(){return matDrops;}, get props(){return props;}, get caches(){return caches;}, get shop(){return shopStock;}, openStation:(id)=>openStation(id), stationAct:(i)=>stationAct(i), stationTab:(t)=>{ stTab=t; stSel=0; renderStation(); }, buildSafe:(d)=>buildSafe(d,true), buildLevel:(n)=>buildLevel(n), save:()=>saveGame(), loadSave:()=>loadSave(), newRun:()=>newRun(), continueRun:()=>continueRun(), dropMat:(id,n)=>dropMat(H.x+0.8,H.z+0.3,id,n), breakNearestProp:()=>{ let b=null,bd=1e9; for(const p of props){ if(p.dead) continue; const d=Math.hypot(p.x-H.x,p.z-H.z); if(d<bd){bd=d;b=p;} } return b?{x:b.x,z:b.z,kind:b.kind}:null; }, effDmg:()=>effDmg(H.weapon), deploy:()=>deployTurret(), setMove:(x,y)=>{ testMove=x===null?null:[x,y]; }, press:(c)=>edge.push(c), teleport:dbgTeleport, xp:(v)=>gainXP(v), god:(v)=>{H.god=v;}, spawn:(type,x,z)=>spawnEnemy(type,x,z,{hp:1,dmg:1,xp:1}),
  killBoss:()=>{ if(boss&&!boss.dead){ activateBoss(); damageEnemy(boss,boss.hp+1,0,1,0,false,'dbg'); } }, descend, aud:(k)=>aud(k), newDescentRun:()=>newRun({descent:true}), solid, closeLevel, openLevel, resetPerf:()=>{ perf.fn=0; perf.fi=0; perf.maxSteps=0; perf.simAcc=0; perf.stepAcc=0; perf.renderAcc=0; perf.rn=0; }, hurt:(v)=>{ H.iframe=0; hurtHero(v,H.x+1,H.z); }, cpu:()=>({simMsPerStep:perf.simAcc/Math.max(1,perf.stepAcc),renderCpuMsPerFrame:perf.renderAcc/Math.max(1,perf.rn),steps:perf.stepAcc,frames:perf.rn}) };
window.__game.stepN=(n)=>{ for(let i=0;i<n;i++){ savePrev(); sim(STEP); } }; window.__game.STEP=STEP; window.__game.hitMelee=(e,a)=>damageEnemy(e,a,0,0,0,false,'hit'); window.__game.spawnAt=(type,x,z)=>spawnEnemy(type,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp,atk:FR.atk}); window.__game.Ep=Ep; window.__game.EP=EP; window.__game.pickPowers=pickPowers; window.__game.EP_IDS=EP_IDS; window.__game.setBestTab=(t)=>setBestTab(t); window.__game.Sk=Sk; window.__game.gainXP=(v)=>gainXP(v); window.__game.TREES=TREES; window.__game.NODE=NODE; window.__game.openSkills=openSkills; window.__game.cleanSk=cleanSk; window.__game.recalc=()=>recalc(); window.__game.hurtHero=(a,x,z)=>hurtHero(a,x,z); window.__game.Rn=Rn; window.__game.RUNES=RUNES; window.__game.RUNE_IDS=RUNE_IDS; window.__game.RCOST=RCOST; window.__game.rv=rv; window.__game.openRunes=openRunes; window.__game.closeRunes=closeRunes; window.__game.explode=(x,z)=>explode(x,z); window.__game.perfectDodge=()=>perfectDodge(); window.__game.doHit=(c)=>doHit(c); window.__game.cleanRunes=cleanRunes; window.__game.spawnPowered=(type,x,z,pw)=>spawnEnemy(type,x,z,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp,atk:FR.atk,elite:true,pw}); window.__game.dropShard=()=>dropMat(H.x+0.8,H.z+0.3,'shard',1);
window.__ready=true;

// ---------------- narrator voice (Deep Dungeon Narrator) ----------------
Voice.init(Audio);
function bossVoiceKey(kind){ const b2=(n)=>String(n).padStart(2,'0'); if(boss&&boss.kind==='warden') return kind+'_'+(boss.variant?'02':'01'); return kind+'_'+b2(Math.max(1,Math.min(LAST_FLOOR,bioN))); }
// video cutscenes carry their own recorded voice: narrate those moments only when the video did not play (cutscenes off) or was skipped early
const CUT_VOICE={intro:'intro_1',stairwell:'stairwell_1',victory:'victory_1',warden:'boss_01',drowned_warden:'boss_02'};
function voiceCutFallback(name){ const id=CUT_VOICE[name]; if(id) Voice.say(id,'high'); }
function refreshVoiceToggle(){ for(const b of document.querySelectorAll('.voice-toggle')) b.textContent='NARRATOR VOICE: '+(Voice.enabled?'ON':'OFF'); }
for(const b of document.querySelectorAll('.voice-toggle')) b.addEventListener('click',e=>{ e.stopPropagation(); Voice.setEnabled(!Voice.enabled); refreshVoiceToggle(); Audio.play('ui'); });
refreshVoiceToggle();
window.__game.Voice=Voice; window.__game.voiceState=()=>Voice.debug(); window.__game.voiceDuck=()=>Audio.voiceDuckLevel;
// cutscene settings toggle (pause menu) + debug hook
function refreshCsToggle(){ for(const b of document.querySelectorAll('.cs-toggle')) b.textContent='CUTSCENES: '+(Cutscene.enabled?'ON':'OFF'); }
for(const b of document.querySelectorAll('.cs-toggle')) b.addEventListener('click',e=>{ e.stopPropagation(); Cutscene.setEnabled(!Cutscene.enabled); refreshCsToggle(); Audio.play('ui'); });
refreshCsToggle();
window.__game.Cutscene=Cutscene; window.__game.cutsceneState=()=>({state,prev:csPrev,playing:Cutscene.playing,name:Cutscene.current,enabled:Cutscene.enabled,stairSceneShown});

// ================= GD-11 · SETTINGS (RUMBLE + QUICK-HEAL) =================
let setSel=0;
function settingsRows(){
  const c=Rumble.cfg, na=!PC&&Rumble.iphoneBlocked();
  const seg=(opts,cur,k)=>na?'<span class="set-tog">NOT AVAILABLE ON IPHONE</span>':'<div class="set-seg">'+opts.map(v=>'<button type="button" data-sk="'+k+'" data-sv="'+v+'" class="'+(cur===v?'on':'')+'">'+v.toUpperCase()+'</button>').join('')+'</div>';
  const tog=(on,k,dis)=>dis?'<span class="set-tog">NOT AVAILABLE ON IPHONE</span>':'<button type="button" class="set-tog'+(on?' on':'')+'" data-sk="'+k+'" data-sv="'+(on?'0':'1')+'">'+(on?'ON':'OFF')+'</button>';
  const rows=[];
  if(PC&&pcCfg){
    rows.push({sec:'DISPLAY',nm:'DISPLAY MODE',ds:'Fullscreen by default. F11 or Alt+Enter also toggles.',ctrl:'<div class="set-seg"><button type="button" data-pk="fullscreen" data-pv="1" class="'+(pcCfg.fullscreen?'on':'')+'">FULLSCREEN</button><button type="button" data-pk="fullscreen" data-pv="0" class="'+(!pcCfg.fullscreen?'on':'')+'">WINDOWED</button></div>',na:false,pk:'fullscreen'});
    rows.push({nm:'WINDOW RESOLUTION',ds:'Used in windowed mode. Layouts are checked at 1280×720, 1280×800, 1920×1080 and 2560×1440.',ctrl:'<div class="set-seg">'+PC_RES.map(r=>'<button type="button" data-pk="res" data-pv="'+r[0]+'x'+r[1]+'" class="'+(pcCfg.w===r[0]&&pcCfg.h===r[1]?'on':'')+'">'+r[0]+'×'+r[1]+'</button>').join('')+'</div>',na:false,pk:'res'});
    rows.push({sec:'GRAPHICS',nm:'GRAPHICS QUALITY',ds:'High keeps soft shadows, outlines and full resolution. Medium keeps soft shadows and outlines, and is the default on Steam Deck and integrated GPUs. Discrete Intel Arc stays on High. Low turns shadows and outlines off.',ctrl:'<div class="set-seg">'+PC_GFX.map(g=>'<button type="button" data-pk="gfx" data-pv="'+g+'" class="'+(pcCfg.gfx===g?'on':'')+'">'+g.toUpperCase()+'</button>').join('')+'</div>',na:false,pk:'gfx'});
  }
  rows.push(
    {sec:'RUMBLE',nm:'RUMBLE STRENGTH',ds:PC?'Works with controllers and Steam Deck':'Works on Android, Steam Deck and controllers',ctrl:seg(['off','low','full'],c.rumble,'rumble'),na},
    {nm:'RUMBLE ON HITS',ds:'When you strike, get hit, or dodge',ctrl:tog(c.rumbleHits,'rumbleHits',na),na},
    {nm:'RUMBLE ON EVENTS',ds:'Bombs, boss slams, pickups, level up, low health',ctrl:tog(c.rumbleEvents,'rumbleEvents',na),na},
    {sec:'QUICK-HEAL',nm:'POTION BUTTON MODE',ds:'Tap to drink (default) or hold 0.4 s to stop accidental taps. Glows red below 35% HP.',ctrl:'<div class="set-seg"><button type="button" data-sk="healMode" data-sv="tap" class="'+(c.healMode==='tap'?'on':'')+'">TAP</button><button type="button" data-sk="healMode" data-sv="hold" class="'+(c.healMode==='hold'?'on':'')+'">HOLD 0.4s</button></div>',na:false},
    {nm:'AUTO-DRINK (BELOW 25% HP)',ds:'Optional: drinks one potion by itself below 25% health. Off by default.',ctrl:tog(c.autoHeal,'autoHeal',false),na:false}
  );
  return rows;
}
function settingsRender(){
  const elS=$('settings'); if(!elS) return;
  const rows=settingsRows();
  let html='<div class="set-box"><div class="set-ttl">SETTINGS</div><div class="set-sub">'+(PC?'Display, graphics, rumble and quick-heal · saved automatically':'Rumble &amp; Quick-Heal · saved automatically')+'</div>';
  rows.forEach((r,i)=>{ if(r.sec) html+='<div class="set-sec">'+r.sec+'</div>'; html+='<div class="set-row'+(i===setSel?' sel':'')+(r.na?' na':'')+'" data-si="'+i+'"><div class="set-tx"><div class="set-nm">'+r.nm+'</div><div class="set-ds">'+r.ds+'</div></div>'+r.ctrl+'</div>'; });
  html+='<div class="set-note">'+(PC?'Keyboard, mouse and gamepad all work in menus.':'<b>iPhone:</b> Safari cannot vibrate, so rumble needs a connected controller.')+' <b>Quick-Heal:</b> same 45% heal and 1 s cooldown (E / Y / potion button).</div>';
  html+='<div class="set-foot"><button type="button" class="ub sm" data-stest="1">TEST RUMBLE</button><button type="button" class="ub sm" data-sclose="1">BACK</button></div></div>';
  elS.innerHTML=html;
}
function toggleSettings(force){
  const elS=$('settings'); if(!elS) return;
  const open=force!==undefined?!!force:!elS.classList.contains('show');
  if(open){ setSel=0; settingsRender(); elS.classList.add('show'); Audio.play('ui'); }
  else { elS.classList.remove('show'); Audio.play('ui'); }
}
function applyPcSetting(k,v){ if(!PC||!pcCfg) return; if(k==='fullscreen'){ pcCfg.fullscreen=v==='1'||v===true; } else if(k==='res'){ const p=String(v).split('x'); pcCfg.w=+p[0]; pcCfg.h=+p[1]; pcCfg.fullscreen=false; } else if(k==='gfx'&&PC_GFX.includes(v)){ pcCfg.gfx=v; applyPcGfx(); } savePcCfg(); applyPcDisplay(); }
function settingsApplyRow(i,dir){
  const rows=settingsRows(), row=rows[i]; if(!row) return;
  if(row.pk==='fullscreen'){ applyPcSetting('fullscreen', pcCfg.fullscreen?'0':'1'); }
  else if(row.pk==='res'){ const idx=Math.max(0,PC_RES.findIndex(r=>r[0]===pcCfg.w&&r[1]===pcCfg.h)); const n=PC_RES[(idx+(dir<0?PC_RES.length-1:1))%PC_RES.length]; applyPcSetting('res', n[0]+'x'+n[1]); }
  else if(row.pk==='gfx'){ const idx=Math.max(0,PC_GFX.indexOf(pcCfg.gfx)); pcCfg.gfx=PC_GFX[(idx+(dir<0?2:1))%3]; applyPcGfx(); savePcCfg(); }
  else {
    const c=Rumble.cfg, base=PC?3:0;
    if(i===base){ const o=['off','low','full']; const n=(o.indexOf(c.rumble)+(dir<0?2:1))%3; Rumble.set('rumble',o[n]); }
    else if(i===base+1) Rumble.set('rumbleHits',!c.rumbleHits);
    else if(i===base+2) Rumble.set('rumbleEvents',!c.rumbleEvents);
    else if(i===base+3) Rumble.set('healMode',c.healMode==='tap'?'hold':'tap');
    else if(i===base+4) Rumble.set('autoHeal',!c.autoHeal);
  }
  Audio.play('ui'); settingsRender();
}
function settingsKey(c){
  const n=settingsRows().length;
  if(c==='Escape'||c==='Pad1'){ toggleSettings(false); return true; }
  if(c==='ArrowUp'||c==='KeyW'||c==='Pad12'){ setSel=(setSel+n-1)%n; settingsRender(); Audio.play('ui'); return true; }
  if(c==='ArrowDown'||c==='KeyS'||c==='Pad13'){ setSel=(setSel+1)%n; settingsRender(); Audio.play('ui'); return true; }
  if(c==='ArrowLeft'||c==='KeyA'||c==='Pad14'){ settingsApplyRow(setSel,-1); return true; }
  if(c==='ArrowRight'||c==='KeyD'||c==='Pad15'||c==='Enter'||c==='Space'||c==='Pad0'){ settingsApplyRow(setSel,1); return true; }
  return false;
}
$('settings').addEventListener('click',e=>{
  const elS=$('settings'); if(!elS.classList.contains('show')) return;
  const b=e.target.closest&&e.target.closest('[data-sk],[data-pk],[data-stest],[data-sclose],[data-si]');
  if(!b){ if(e.target===elS) toggleSettings(false); return; }
  if(b.dataset.sclose){ toggleSettings(false); return; }
  if(b.dataset.stest){ Audio.play('ui'); if(!Rumble.play('test')) toast((!PC&&Rumble.iphoneBlocked())?'RUMBLE NOT AVAILABLE ON IPHONE':'RUMBLE TESTED',1.6); return; }
  if(b.dataset.pk){ applyPcSetting(b.dataset.pk, b.dataset.pv); Audio.play('ui'); settingsRender(); return; }
  if(b.dataset.sk){
    const k=b.dataset.sk, v=b.dataset.sv;
    Rumble.set(k,(k==='rumble'||k==='healMode')?v:(v==='1'));
    Audio.play('ui'); settingsRender(); return;
  }
  if(b.dataset.si!==undefined){ setSel=+b.dataset.si; settingsApplyRow(setSel,1); }
});
window.__game.Wk=Wk; window.__game.Ev=Ev; window.__game.Rumble=Rumble;
window.__game.toggleSettings=toggleSettings;
window.__game.spawnEvent=(id)=>Ev.spawn(depth,descent,()=>0.1,id);
window.__game.WICK_UPG=WICK_UPG; window.__game.EVENTS=EVENTS;
if(PC&&!(window.remnantDesktop&&window.remnantDesktop.qa)){ try{ delete window.__game; }catch(e){ window.__game=undefined; } }
const BENCH=Q.has('benchmark')||!!(window.remnantDesktop&&window.remnantDesktop.benchmark);
if(BENCH){
  runBenchmark({
    gpu:()=>gpuName(),
    preset:()=>PC&&pcCfg?pcCfg.gfx:'web',
    lowestScale:()=>adaptLow,
    state:()=>state,
    cutscenePlaying:()=>Cutscene.playing||state==='cutscene',
    cutsceneSrc:()=>{ const d=Cutscene.debug(); return d&&d.src||''; },
    cutsceneTime:()=>{ const d=Cutscene.debug(); return d&&d.t||0; },
    markIntroSeen:()=>storeSet('remnant.intro.seen','1'),
    startAudio:()=>{ try{ Audio.start(); }catch(e){} },
    unlockVoice:()=>{ try{ document.dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft',key:'Shift',bubbles:true})); Audio.start(); }catch(e){} },
    newRun:()=>newRun(),
    god:(v)=>{ H.god=!!v; },
    buildLevel:(n)=>buildLevel(n),
    setMove:(x,y)=>{ testMove=x==null?null:[x,y]; },
    attack:()=>edge.push('KeyJ'),
    activateBoss:()=>{ if(boss&&!boss.dead) activateBoss(); },
    spawnNear:()=>{ try{ spawnEnemy('skitter',H.x+1.4,H.z+0.6,{hp:FR.hp,dmg:FR.dmg,xp:FR.xp,atk:FR.atk}); }catch(e){} },
    say:(id)=>Voice.say(id,'high'),
    voice:()=>Voice.debug(),
    enableCutscenes:(v)=>Cutscene.setEnabled(!!v),
    playCut:(name,done)=>playCut(name,done),
    skipCut:()=>Cutscene.skip(),
    recoverPlay:()=>{ if(state==='levelup') closeLevel(); else if(state==='pause') resumeGame(); else if(state==='cutscene'||Cutscene.playing) Cutscene.skip(); },
    renderSize:()=>({w:innerWidth,h:innerHeight,dw:renderer.domElement.width,dh:renderer.domElement.height}),
    shadersReady:()=>shaderReady,
    gpuSnap:()=>{ const progs=renderer.info.programs||[]; let lights=0; if(scene) scene.traverseVisible(o=>{ if(o.isLight) lights++; }); return { programs:progs.length, textures:renderer.info.memory.textures, lights, names:progs.map(p=>String(p.id)+':'+(p.cacheKey||'').slice(0,72)) }; },
    finish:async(result)=>{
      const json=JSON.stringify(result);
      console.log('REMNANT_BENCH '+json);
      try{ if(window.remnantDesktop&&window.remnantDesktop.benchDone) window.remnantDesktop.benchDone(result); }catch(e){}
      try{ await fetch('/bench-result',{method:'POST',headers:{'content-type':'application/json'},body:json}); }catch(e){}
    }
  });
}
