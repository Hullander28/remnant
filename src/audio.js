// WebAudio: synthesized SFX + original procedural dungeon music. Starts on first user gesture; M toggles mute.
// All sounds are generated here (no samples, no copyrighted tunes). Everything stops/suspends when the page is hidden.
import { storeGet, storeSet } from './store.js?v=20261230a';
let ctx=null, master=null, comp=null, sfx=null, amb=null, musBus=null, duck=null, vduck=null, muted=false, noiseBuf=null, offline=false;
const live=new Set();            // every oscillator / buffer source we start, so nothing can outlive a suspend
let mode='none', cur=null, drone=null, sleeping=false;
const KEY='remnant.audio.v1';
const vol=(()=>{ let v={music:0.6,sfx:0.8}; try{ const j=JSON.parse(storeGet(KEY)||'null'); if(j){ if(typeof j.music==='number') v.music=Math.min(1,Math.max(0,j.music)); if(typeof j.sfx==='number') v.sfx=Math.min(1,Math.max(0,j.sfx)); } }catch(e){} return v; })();
function saveVol(){ storeSet(KEY,JSON.stringify(vol)); }
function src(n){ if(!offline){ live.add(n); n.addEventListener('ended',()=>live.delete(n)); } return n; }
function osc(){ return src(ctx.createOscillator()); }
function bsrc(){ return src(ctx.createBufferSource()); }
function stopAll(){ for(const n of live){ try{ n.stop(); }catch(e){} try{ n.disconnect(); }catch(e){} } live.clear(); }

export const Audio={
  get liveN(){ return live.size; }, get modeNow(){ return mode; },
  get started(){ return !!ctx; }, get muted(){ return muted; },
  context(){ return ctx; }, voiceOut(){ return master; },
  // narrator: smoothly duck only the music bus while a voice line plays (level 1 = restore)
  duckMusicForVoice(level){ if(!ctx||!vduck) return; const t=ctx.currentTime; vduck.gain.cancelScheduledValues(t); vduck.gain.setTargetAtTime(level,t,level<1?0.12:0.45); },
  get voiceDuckLevel(){ return vduck?vduck.gain.value:1; },
  get musicVol(){ return vol.music; }, get sfxVol(){ return vol.sfx; },
  setMusicVol(v){ vol.music=Math.min(1,Math.max(0,+v||0)); saveVol(); if(musBus) musBus.gain.setTargetAtTime(vol.music*1.0,ctx.currentTime,0.03); },
  setSfxVol(v){ vol.sfx=Math.min(1,Math.max(0,+v||0)); saveVol(); if(sfx) sfx.gain.setTargetAtTime(vol.sfx*0.9,ctx.currentTime,0.03); },
  start(){ if(!ctx&&!build()) return; if(document.hidden) return; if(sleeping||ctx.state!=='running'||(mode!=='none'&&!cur)) wake(); },
  suspend(){ sleep(); },
  toggleMute(){ muted=!muted; if(master) master.gain.setTargetAtTime(muted?0:0.85,ctx.currentTime,0.05); return muted; },
  play(name,k=1){ if(!ctx||muted||sleeping||ctx.state!=='running') return; const fn=S[name]; if(!fn) return; fn(ctx.currentTime,k); if(name!=='ui'&&name!=='pickup'&&name!=='gold'&&name!=='swing') duckMusic(name==='bomb'||name==='roar'||name==='heavy'?0.35:0.62,name==='roar'?1.2:0.22); },
  // Music: 'none' | 'safe' | 'floor1' | 'floor2' | 'boss'. Called by the game whenever the situation changes.
  setMode(m){ if(m===mode) return; mode=m; if(ctx&&!sleeping) applyMode(); },
  get mode(){ return mode; },
  sting(name){ if(!ctx||sleeping||muted||ctx.state!=='running') return; const t=ctx.currentTime+0.05; STING[name]&&STING[name](t,sfx); duckMusic(0.2,name==='death'?4:3); },
  // test / diagnostics
  debug(){ return { state:ctx?ctx.state:'none', live:live.size, mode, sleeping, drone:!!drone, track:cur?cur.name:null, music:vol.music, sfx:vol.sfx }; },
  // Offline render of a track/sting for sample export: returns {sampleRate, channels:[Float32Array,Float32Array]}
  async renderOffline(name,seconds,sr=32000){ const keep={ctx,master,comp,sfx,amb,musBus,duck,vduck,noiseBuf,offline};
    const oc=new OfflineAudioContext(2,Math.ceil(seconds*sr),sr); ctx=oc; offline=true; const prm=Math.random; let seed=12345; Math.random=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }; makeGraph(true);
    try{ if(TR[name]){ const tk=mkTrack(name); const bd=tk.beat*4; let b=0; for(let t=0.1;t<seconds;t+=bd,b++) scheduleBar(tk,b%tk.bars,t); } else if(STING[name]){ STING[name](0.3,sfx); } else throw new Error('unknown '+name);
    } finally { Math.random=prm; ({ctx,master,comp,sfx,amb,musBus,duck,vduck,noiseBuf,offline}=keep); }
    const buf=await oc.startRendering(); return { sampleRate:sr, channels:[buf.getChannelData(0).slice(),buf.getChannelData(1).slice()], loopSeconds:TR[name]?TR[name].bars*60/TR[name].bpm*4:0 }; }
};

function makeGraph(off){
  master=ctx.createGain(); master.gain.value=0.85; comp=ctx.createDynamicsCompressor(); comp.threshold.value=-10; comp.knee.value=12; comp.ratio.value=6; comp.attack.value=0.004; comp.release.value=0.2; master.connect(comp); comp.connect(ctx.destination);
  sfx=ctx.createGain(); sfx.gain.value=off?0.8:vol.sfx*0.9; sfx.connect(master);
  amb=ctx.createGain(); amb.gain.value=0; amb.connect(master);
  duck=ctx.createGain(); duck.gain.value=1; duck.connect(master); vduck=ctx.createGain(); vduck.gain.value=1; vduck.connect(duck); musBus=ctx.createGain(); musBus.gain.value=off?0.6:vol.music*1.0; musBus.connect(vduck);
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
}
function build(){
  try{ ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'}); }catch(e){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e2){ ctx=null; return false; } }
  makeGraph(false);
  try{ const sb=ctx.createBuffer(1,1,22050), ss=ctx.createBufferSource(); ss.buffer=sb; ss.connect(ctx.destination); ss.start(0); }catch(e){}
  if(muted) master.gain.value=0;
  return true;
}
// ---- suspend / wake -------------------------------------------------------------------------------------------
function sleep(){ if(!ctx) return; sleeping=true; killMusic(true); killDrone(true); stopAll(); try{ if(ctx.state==='running'||ctx.state==='interrupted') ctx.suspend(); }catch(e){} }
function wake(){ if(!ctx) return; const was=sleeping; sleeping=false;
  if(ctx.state!=='running'){ try{ ctx.resume(); }catch(e){} }
  if(was||(mode!=='none'&&!cur)) applyMode(); }
function wakeIfActive(){ if(!ctx||document.hidden) return; if(mode!=='none') wake(); }  // only resume when gameplay is active; menus stay silent until the next input
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) sleep(); else wakeIfActive(); });
  window.addEventListener('pagehide',sleep); window.addEventListener('blur',sleep);
  window.addEventListener('focus',wakeIfActive); window.addEventListener('pageshow',wakeIfActive);
}
// ---- mode -> ambient drone + music track ------------------------------------------------------------------------
function applyMode(){ if(!ctx||sleeping) return;
  if(mode==='none'){ killMusic(false); killDrone(false); return; }
  startDrone(); playTrack(TR[mode]?mode:'floor1'); }
function duckMusic(level,secs){ if(!ctx||!duck) return; const t=ctx.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(level,t,0.015); duck.gain.setTargetAtTime(1,t+Math.min(secs,0.6)*0.5+0.05,secs*0.45); }
function startDrone(){ if(drone) { drone.g.gain.cancelScheduledValues(ctx.currentTime); drone.g.gain.setTargetAtTime(0.5,ctx.currentTime,1.5); return; }
  const g=ctx.createGain(); g.gain.value=0; g.connect(amb); amb.gain.value=1; const nodes=[];
  const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=180; lp.Q.value=4; lp.connect(g);
  for(const [f,dt] of [[55,-7],[55.4,5],[82.4,0]]){ const o=osc(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=dt; const og=ctx.createGain(); og.gain.value=0.05; o.connect(og); og.connect(lp); o.start(); nodes.push(o); }
  const lfo=osc(); lfo.frequency.value=0.07; const lg=ctx.createGain(); lg.gain.value=90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); nodes.push(lfo);
  const n=bsrc(); n.buffer=noiseBuf; n.loop=true; const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=400; bp.Q.value=0.6; const ng=ctx.createGain(); ng.gain.value=0.03; n.connect(bp); bp.connect(ng); ng.connect(g); n.start(); nodes.push(n);
  g.gain.setTargetAtTime(0.5,ctx.currentTime,2.5); drone={g,nodes}; }
function killDrone(now){ if(!drone) return; const d=drone; drone=null; const t=ctx.currentTime; if(now){ for(const n of d.nodes){ try{ n.stop(); }catch(e){} try{ n.disconnect(); }catch(e){} live.delete(n); } return; }
  d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(0,t,0.25); for(const n of d.nodes){ try{ n.stop(t+1.4); }catch(e){} } }
function killMusic(now){ if(!cur) return; const c=cur; cur=null; clearInterval(c.timer); const t=ctx.currentTime; c.bus.gain.cancelScheduledValues(t);
  if(now){ c.bus.gain.value=0; try{ c.bus.disconnect(); }catch(e){} return; }
  c.bus.gain.setValueAtTime(c.bus.gain.value,t); c.bus.gain.linearRampToValueAtTime(0,t+1.2); setTimeout(()=>{ try{ c.bus.disconnect(); c.fb.disconnect(); }catch(e){} },2600); }
function playTrack(name){ if(cur&&cur.name===name) return; const old=cur; if(old){ cur=null; clearInterval(old.timer); const t=ctx.currentTime; old.bus.gain.cancelScheduledValues(t); old.bus.gain.setValueAtTime(old.bus.gain.value,t); old.bus.gain.linearRampToValueAtTime(0,t+2.4); setTimeout(()=>{ try{ old.bus.disconnect(); old.fb.disconnect(); }catch(e){} },4200); }
  const tk=mkTrack(name); tk.bus.gain.setValueAtTime(0.0001,ctx.currentTime); tk.bus.gain.linearRampToValueAtTime(1,ctx.currentTime+(old?2.4:1.5)); cur=tk; tk.next=ctx.currentTime+0.12; tk.bar=0;
  const pump=()=>{ if(cur!==tk||!ctx||sleeping) return; const bd=tk.beat*4; while(tk.next<ctx.currentTime+1.4){ scheduleBar(tk,tk.bar%tk.bars,tk.next); tk.bar++; tk.next+=bd; } };
  pump(); tk.timer=setInterval(pump,220); }

// ---- instruments -----------------------------------------------------------------------------------------------------
const MID=m=>440*Math.pow(2,(m-69)/12);
function env(g,t,a,d,peak){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
function tone(t,type,f0,f1,a,d,peak,dest){ const o=osc(), g=ctx.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+a+d); env(g,t,a,d,peak); o.connect(g); g.connect(dest||sfx); o.start(t); o.stop(t+a+d+0.05); }
function noise(t,type,f0,f1,q,a,d,peak,dest){ const s=bsrc(); s.buffer=noiseBuf; const f=ctx.createBiquadFilter(); f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+a+d); const g=ctx.createGain(); env(g,t,a,d,peak); s.connect(f); f.connect(g); g.connect(dest||sfx); s.start(t,Math.random()*0.5); s.stop(t+a+d+0.05); }
// music box: sine + inharmonic bell partials, fast pluck
function mbox(t,f,v,dest,len=1.5){ for(const [m,g,d] of [[1,1,len],[2.76,0.22,len*0.3],[5.4,0.07,len*0.12]]){ tone(t,'sine',f*m,f*m,0.003,d,0.2*v*g,dest); } }
// harpsichord: bright saw + square through a closing lowpass, plus a tiny click
function harp(t,f,v,dest){ const o=osc(),o2=osc(),lp=ctx.createBiquadFilter(),g=ctx.createGain(); o.type='sawtooth'; o2.type='square'; o.frequency.value=f; o2.frequency.value=f*2.004; lp.type='lowpass'; lp.Q.value=1.2; lp.frequency.setValueAtTime(Math.min(9000,f*8),t); lp.frequency.exponentialRampToValueAtTime(f*1.6,t+0.28);
  const g2=ctx.createGain(); g2.gain.value=0.35; env(g,t,0.003,0.34,0.13*v); o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o2.start(t); o.stop(t+0.42); o2.stop(t+0.42); }
// slow pad: detuned triangle+saw through a lowpass, optional tremolo for the boss
function pad(t,notes,dur,dest,peak,cut,trem){ for(const n of notes){ for(const [ty,dt] of [['triangle',-6],['sawtooth',7]]){ const o=osc(),lp=ctx.createBiquadFilter(),g=ctx.createGain(); o.type=ty; o.frequency.value=MID(n); o.detune.value=dt; lp.type='lowpass'; lp.frequency.value=cut; lp.Q.value=0.7;
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak*(ty==='sawtooth'?0.45:1),t+Math.min(1.4,dur*0.35)); g.gain.setValueAtTime(peak*(ty==='sawtooth'?0.45:1),t+dur*0.6); g.gain.exponentialRampToValueAtTime(0.0001,t+dur+1.3);
      o.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+1.4);
      if(trem&&ty==='triangle'){ const l=osc(),lg=ctx.createGain(); l.frequency.value=trem; lg.gain.value=peak*0.5; l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t+dur+1.4); } } } }
function bass(t,m,d,v,dest){ tone(t,'triangle',MID(m),MID(m),0.01,d,0.28*v,dest); tone(t,'sine',MID(m)*0.5,MID(m)*0.5,0.01,d,0.2*v,dest); }
function kick(t,v,dest){ tone(t,'sine',120,44,0.002,0.26,0.5*v,dest); }
function tom(t,v,dest,f=95){ tone(t,'sine',f*1.5,f*0.7,0.002,0.4,0.5*v,dest); noise(t,'lowpass',700,150,0.8,0.002,0.12,0.15*v,dest); }
function hat(t,v,dest){ noise(t,'highpass',6500,8000,0.6,0.001,0.045,0.07*v,dest); }

// ---- tracks (original compositions; modal harmony, handwritten motifs) -------------------------------------------
const PHR=[0,1,3,5,7,8,10], AEO=[0,2,3,5,7,8,10];
const deg=(root,sc,d)=>root+sc[((d%7)+7)%7]+12*Math.floor(d/7);
const TR={
  // Dungeon, floor 1: D Phrygian, creeping music-box melody over low pads and a soft heartbeat
  floor1:{ bpm:84,bars:8,root:62,sc:PHR,lead:'box',oct:12,perc:'soft',padPeak:0.075,cut:850,wet:0.34,
    chords:[[50,57,65],[51,58,67],[50,57,65],[48,55,63],[46,53,62],[51,58,67],[48,55,63],[45,52,61]], bassR:[38,39,38,36,34,39,36,33],
    mel:[[4,-1,3,-1,2,-1,1,-1],[0,-1,1,2,1,-1,-1,-1],[4,-1,5,4,3,-1,2,-1],[1,-1,2,-1,0,-1,-1,-1],[5,-1,4,-1,3,2,3,-1],[4,-1,2,-1,1,-1,0,-1],[2,3,4,-1,6,5,4,-1],[4,-1,-1,-1,1,-1,-1,-1]] },
  // Floor 2: darker -- C Phrygian, slower, lower lead, dissonant pad, sparse harpsichord answers
  floor2:{ bpm:72,bars:8,root:60,sc:PHR,lead:'box',oct:0,perc:'sparse',padPeak:0.085,cut:650,wet:0.42,
    chords:[[48,55,63],[49,56,65],[48,54,63],[53,60,68],[49,56,65],[46,53,61],[49,55,64],[43,50,59]], bassR:[36,37,36,41,37,34,37,31],
    mel:[[0,-1,-1,1,-1,0,-1,-1],[4,-1,3,-1,1,-1,-1,-1],[0,-1,2,1,0,-1,-1,-1],[3,-1,-1,4,3,-1,1,-1],[1,-1,0,-1,-2,-1,-1,-1],[0,-1,1,-1,2,-1,1,-1],[3,-1,2,-1,1,-1,0,-1],[-1,4,-1,3,-1,1,-1,-1]],
    answer:true },
  // Safe house / shop: calm A aeolian, slow music-box arpeggios and a warm pad, no percussion
  safe:{ bpm:64,bars:8,root:69,sc:AEO,lead:'box',oct:0,perc:'none',padPeak:0.06,cut:1200,wet:0.46,arp:true,
    chords:[[45,52,60],[53,57,60],[48,55,64],[55,59,62],[45,52,60],[53,57,60],[50,57,65],[40,56,59]], bassR:[33,29,36,31,33,29,26,28],
    mel:[[4,-1,-1,-1,2,-1,-1,-1],[3,-1,-1,-1,1,-1,-1,-1],[2,-1,-1,-1,4,-1,-1,-1],[1,-1,-1,-1,0,-1,-1,-1],[4,-1,-1,5,4,-1,-1,-1],[3,-1,-1,4,3,-1,-1,-1],[2,-1,3,-1,2,-1,1,-1],[0,-1,-1,-1,-1,-1,-1,-1]] },
  // Boss: D Phrygian, harpsichord ostinato, tremolo strings, driving kick and toms
  boss:{ bpm:124,bars:8,root:62,sc:PHR,lead:'harp',oct:12,perc:'boss',padPeak:0.09,cut:1100,wet:0.28,trem:5.5,osti:true,
    chords:[[50,57,65],[51,58,67],[50,57,65],[51,58,67],[50,57,65],[48,55,63],[51,58,67],[45,52,61]], bassR:[38,39,38,39,38,36,39,33],
    mel:[[4,-1,-1,4,5,-1,4,-1],[5,-1,-1,5,6,-1,5,-1],[4,-1,-1,4,5,-1,7,-1],[8,-1,6,-1,5,-1,4,-1],[4,-1,-1,4,5,-1,4,-1],[6,-1,-1,6,5,-1,3,-1],[8,-1,7,-1,6,5,4,-1],[4,3,4,3,1,-1,0,-1]] } };
// Floors 3-5: variations on the dungeon themes (transposed harmony, new tempo, lead and percussion)
{ const sh=(arr,k)=>arr.map(c=>Array.isArray(c)?c.map(n=>n+k):c+k); const rot=(m,k)=>m.map((_,i)=>m[(i+k)%m.length]);
  TR.floor3={ ...TR.floor1, bpm:66, root:64, sc:AEO, lead:'box', oct:12, perc:'none', padPeak:0.08, cut:1000, wet:0.5, arp:true, chords:sh(TR.floor1.chords,2), bassR:sh(TR.floor1.bassR,2), mel:rot(TR.floor1.mel,4) };
  TR.floor4={ ...TR.floor2, bpm:94, root:57, sc:PHR, lead:'harp', oct:0, perc:'soft', padPeak:0.08, cut:720, wet:0.3, answer:false, chords:sh(TR.floor2.chords,-3), bassR:sh(TR.floor2.bassR,-3), mel:rot(TR.floor2.mel,2) };
  TR.floor5={ ...TR.floor2, bpm:70, root:59, sc:PHR, lead:'harp', oct:12, perc:'sparse', padPeak:0.095, cut:900, wet:0.44, answer:true, trem:4.0, chords:sh(TR.floor2.chords,-1), bassR:sh(TR.floor2.bassR,-1), mel:rot(TR.floor1.mel,6) };
  // Floors 6-8
  TR.floor6={ ...TR.floor1, bpm:76, root:62, sc:AEO, lead:'box', oct:0, perc:'soft', padPeak:0.085, cut:820, wet:0.42, arp:false, chords:sh(TR.floor1.chords,-2), bassR:sh(TR.floor1.bassR,-2), mel:rot(TR.floor2.mel,5) };
  TR.floor7={ ...TR.floor1, bpm:60, root:66, sc:AEO, lead:'harp', oct:12, perc:'none', padPeak:0.09, cut:1300, wet:0.58, arp:true, chords:sh(TR.floor1.chords,4), bassR:sh(TR.floor1.bassR,4), mel:rot(TR.floor1.mel,3) };
  TR.floor8={ ...TR.floor2, bpm:72, root:61, sc:PHR, lead:'box', oct:12, perc:'sparse', padPeak:0.095, cut:1000, wet:0.5, answer:true, trem:3.2, chords:sh(TR.floor2.chords,1), bassR:sh(TR.floor2.bassR,1), mel:rot(TR.floor2.mel,6) };
  TR.floor9={ ...TR.floor1, bpm:64, root:60, sc:AEO, lead:'harp', oct:12, perc:'none', padPeak:0.09, cut:900, wet:0.62, arp:true, chords:sh(TR.floor1.chords,0), bassR:sh(TR.floor1.bassR,0), mel:rot(TR.floor2.mel,3) };
  TR.floor10={ ...TR.floor2, bpm:100, root:58, sc:PHR, lead:'box', oct:0, perc:'soft', padPeak:0.09, cut:780, wet:0.32, answer:true, trem:5.0, chords:sh(TR.floor2.chords,-2), bassR:sh(TR.floor2.bassR,-2), mel:rot(TR.floor1.mel,2) }; }
function mkTrack(name){ const d=TR[name]; const tk=Object.assign({name,beat:60/d.bpm},d);
  const bus=ctx.createGain(); bus.gain.value=1; const dry=ctx.createGain(); dry.gain.value=1; bus.connect(dry); dry.connect(musBus);
  const dl=ctx.createDelay(1.2); dl.delayTime.value=60/d.bpm*0.75; const fbg=ctx.createGain(); fbg.gain.value=0.36; const fl=ctx.createBiquadFilter(); fl.type='lowpass'; fl.frequency.value=2200; const wet=ctx.createGain(); wet.gain.value=d.wet;
  bus.connect(dl); dl.connect(fl); fl.connect(fbg); fbg.connect(dl); fl.connect(wet); wet.connect(musBus);
  tk.bus=bus; tk.fb=fbg; return tk; }
function scheduleBar(tk,bar,t0){ const b=tk.beat, st=b/2, dest=tk.bus, ch=tk.chords[bar];
  pad(t0,ch,b*4,dest,tk.padPeak,tk.cut,tk.trem);
  const br=tk.bassR[bar];
  if(tk.perc==='boss'){ for(let i=0;i<8;i++) bass(t0+i*st,br,st*0.9,i%2?0.55:0.9,dest); }
  else if(tk.perc!=='none'){ bass(t0,br,b*1.8,1,dest); bass(t0+b*2,br+(tk.sc===PHR&&bar%2?7:0),b*1.8,0.8,dest); }
  else bass(t0,br,b*3.4,0.8,dest);
  // melody
  const m=tk.mel[bar]; for(let i=0;i<8;i++){ const d=m[i]; if(d===-1) continue; const f=MID(deg(tk.root,tk.sc,d)+tk.oct); const v=(i%2?0.6:1); if(tk.lead==='harp') harp(t0+i*st,f,v,dest); else mbox(t0+i*st,f,v,dest,tk.name==='safe'?2.2:1.6); }
  if(tk.arp){ for(let i=0;i<8;i++){ const n=ch[i%3]+12+(i>=3&&i<6?12:0); if(i%2===0) mbox(t0+i*st+st*0.5,MID(n),0.32,dest,1.8); } }
  if(tk.answer&&bar%2===1){ harp(t0+b*3.5,MID(ch[1]+24),0.35,dest); harp(t0+b*3.75,MID(ch[0]+25),0.28,dest); }
  if(tk.osti){ const P=[0,0,1,0,0,2,0,1,0,0,1,0,3,1,0,-1]; for(let s=0;s<16;s++){ const k=P[s]; if(k<0) continue; const n=k===3?ch[0]+25:ch[k]+24; harp(t0+s*b/4,MID(n),0.32+(s%4===0?0.18:0),dest); } }
  // percussion
  if(tk.perc==='soft'){ kick(t0,0.55,dest); kick(t0+b*0.5,0.3,dest); hat(t0+b*1.5,0.5,dest); hat(t0+b*3.5,0.5,dest); if(bar%2) tom(t0+b*2.5,0.25,dest,80); }
  else if(tk.perc==='sparse'){ kick(t0,0.5,dest); kick(t0+b*0.6,0.28,dest); if(bar%4===3) tom(t0+b*3,0.3,dest,70); }
  else if(tk.perc==='boss'){ for(let i=0;i<4;i++){ kick(t0+i*b,i%2?0.5:0.8,dest); } for(let i=0;i<8;i++) hat(t0+i*st+st/2,0.6,dest); tom(t0+b*1.5,0.5,dest,90); tom(t0+b*3.5,0.55,dest,75); if(bar%4===3){ for(let i=0;i<4;i++) tom(t0+b*3+i*b/4,0.35+i*0.1,dest,100-i*8); } } }

// ---- stings ---------------------------------------------------------------------------------------------------------
const STING={
  clear:(t,d)=>{ const dest=d||sfx; [74,78,81,86].forEach((m,i)=>mbox(t+i*0.16,MID(m),0.9,dest,2.4)); pad(t,[50,57,66],2.2,dest,0.08,1400); tone(t+0.64,'triangle',MID(50),MID(50),0.02,1.6,0.25,dest); },
  death:(t,d)=>{ const dest=d||sfx; [74,70,69,65,62].forEach((m,i)=>mbox(t+i*0.38,MID(m),0.8,dest,2.4)); pad(t,[38,45,50],3,dest,0.09,500); tom(t,0.9,dest,70); tom(t+1.9,0.6,dest,55); tone(t,'sawtooth',MID(50),MID(26),0.02,3.2,0.1,dest); } };

const S={
  swing:(t,k)=>{ noise(t,'bandpass',900+k*300,2600,1.2,0.01,0.14,0.35); tone(t,'sawtooth',220,110,0.005,0.08,0.05); },
  hit:(t,k)=>{ noise(t,'lowpass',2400,300,0.8,0.002,0.12,0.6*k); tone(t,'square',160,50,0.002,0.12,0.25*k); tone(t,'triangle',1800,900,0.001,0.05,0.08); },
  heavy:(t)=>{ noise(t,'lowpass',1200,80,0.7,0.005,0.45,0.8); tone(t,'sine',90,30,0.005,0.5,0.7); },
  dodge:(t)=>{ noise(t,'bandpass',500,1800,2,0.02,0.2,0.3); },
  pickup:(t)=>{ tone(t,'triangle',660,660,0.005,0.08,0.18); tone(t+0.07,'triangle',990,990,0.005,0.12,0.18); },
  gold:(t)=>{ tone(t,'square',1320,1320,0.002,0.05,0.06); tone(t+0.05,'square',1760,1760,0.002,0.08,0.06); },
  levelup:(t)=>{ [523,659,784,1047].forEach((f,i)=>tone(t+i*0.09,'triangle',f,f,0.01,0.35,0.16)); noise(t+0.3,'highpass',3000,6000,0.5,0.05,0.6,0.08); },
  death:(t)=>{ tone(t,'sawtooth',300,40,0.01,0.45,0.18); noise(t,'lowpass',900,100,1,0.01,0.4,0.3); },
  hurt:(t)=>{ tone(t,'square',220,80,0.005,0.18,0.2); noise(t,'bandpass',700,300,1,0.005,0.15,0.3); },
  cheer:(t)=>{ for(let i=0;i<4;i++) noise(t+i*0.04,'bandpass',900+Math.random()*900,1500+Math.random()*900,0.9,0.15,1.0,0.12); tone(t,'triangle',784,784,0.01,0.3,0.06); },
  bomb:(t)=>{ noise(t,'lowpass',3000,60,0.6,0.003,0.8,1.0); tone(t,'sine',120,25,0.003,0.7,0.8); },
  throw:(t)=>{ noise(t,'bandpass',600,1200,1.5,0.02,0.15,0.2); },
  telegraph:(t)=>{ tone(t,'sawtooth',90,140,0.05,0.35,0.12); },
  crate:(t)=>{ noise(t,'lowpass',1800,200,1,0.002,0.25,0.5); tone(t+0.05,'triangle',880,1320,0.01,0.3,0.12); },
  bite:(t)=>{ noise(t,'highpass',1500,3000,1,0.002,0.06,0.3); },
  ui:(t)=>{ tone(t,'triangle',880,880,0.002,0.05,0.08); },
  stairs:(t)=>{ [392,523,659].forEach((f,i)=>tone(t+i*0.15,'sine',f,f,0.05,0.8,0.15)); },
  roar:(t)=>{ tone(t,'sawtooth',70,45,0.1,1.2,0.3); noise(t,'lowpass',500,120,1,0.1,1.2,0.4); } };
