// WebAudio-synthesized SFX + ambient drone. Starts on first input; M toggles mute.
let ctx=null, master=null, sfx=null, amb=null, muted=false, noiseBuf=null;
export const Audio={ get started(){ return !!ctx; }, get muted(){ return muted; },
  start(){ if(ctx) { if(ctx.state!=='running') ctx.resume(); return; } try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return; }
    try{ const sb=ctx.createBuffer(1,1,22050), ss=ctx.createBufferSource(); ss.buffer=sb; ss.connect(ctx.destination); ss.start(0); if(ctx.state!=='running') ctx.resume(); }catch(e){}
    master=ctx.createGain(); master.gain.value=muted?0:0.8; master.connect(ctx.destination); sfx=ctx.createGain(); sfx.gain.value=0.7; sfx.connect(master); amb=ctx.createGain(); amb.gain.value=0.0; amb.connect(master);
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    // ambient drone: two detuned saws through a slow-swept lowpass + filtered noise wind
    const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=180; lp.Q.value=4; lp.connect(amb);
    for(const [f,dt] of [[55,-7],[55.4,5],[82.4,0]]){ const o=ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=dt; const g=ctx.createGain(); g.gain.value=0.05; o.connect(g); g.connect(lp); o.start(); }
    const lfo=ctx.createOscillator(); lfo.frequency.value=0.07; const lg=ctx.createGain(); lg.gain.value=90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    const n=ctx.createBufferSource(); n.buffer=noiseBuf; n.loop=true; const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=400; bp.Q.value=0.6; const ng=ctx.createGain(); ng.gain.value=0.03; n.connect(bp); bp.connect(ng); ng.connect(amb); n.start();
    amb.gain.setTargetAtTime(0.9,ctx.currentTime,2.5); },
  toggleMute(){ muted=!muted; if(master) master.gain.setTargetAtTime(muted?0:0.8,ctx.currentTime,0.05); return muted; },
  play(name,k=1){ if(!ctx||muted) return; const fn=S[name]; if(fn) fn(ctx.currentTime,k); } };
function env(g,t,a,d,peak){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
function tone(t,type,f0,f1,a,d,peak,dest){ const o=ctx.createOscillator(), g=ctx.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+a+d); env(g,t,a,d,peak); o.connect(g); g.connect(dest||sfx); o.start(t); o.stop(t+a+d+0.05); }
function noise(t,type,f0,f1,q,a,d,peak){ const s=ctx.createBufferSource(); s.buffer=noiseBuf; const f=ctx.createBiquadFilter(); f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+a+d); const g=ctx.createGain(); env(g,t,a,d,peak); s.connect(f); f.connect(g); g.connect(sfx); s.start(t,Math.random()*0.5); s.stop(t+a+d+0.05); }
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
