// Remnant narrator voice (Deep Dungeon Narrator). Lazy-loaded MP3 clips in ./media/voice/.
// Rules: one line at a time (never overlap); high-priority lines (cutscene moments, floor intros, boss intros/kills)
// interrupt low-priority ambient callouts; ambient callouts (low HP, timer, sponsor, boss phase) share a cooldown.
// Music ducks while the narrator speaks. Setting persisted in localStorage 'remnant.voice.v1' (default ON).
import { storeGet, storeSet } from './store.js?v=20261230a';
const KEY='remnant.voice.v1';
const BASE='./media/voice/';
const CLIPS=['floor_01','floor_02','floor_03','floor_04','floor_05','floor_06','floor_07','floor_08','floor_09','floor_10','floor_11','floor_12','floor_13','floor_14','floor_15','floor_16','floor_17','floor_18','floor_19','floor_20','floor_21','floor_22','floor_23','floor_24','floor_25',
 'rem_1','rem_2','rem_3','rem_4',
 'boss_01','boss_02','boss_03','boss_04','boss_05','boss_06','boss_07','boss_08','boss_09','boss_10','boss_11','boss_12','boss_13','boss_14','boss_15','boss_16','boss_17','boss_18','boss_19','boss_20','boss_21','boss_22','boss_23','boss_24','boss_25',
 'dead_01','dead_02','dead_03','dead_04','dead_05','dead_06','dead_07','dead_08','dead_09','dead_10','dead_11','dead_12','dead_13','dead_14','dead_15','dead_16','dead_17','dead_18','dead_19','dead_20','dead_21','dead_22','dead_23','dead_24','dead_25',
 'phase_01','phase_02','sponsor_1','sponsor_2','lowhp_1','lowhp_2','timer_1','timer_2','death_1','death_2','sealed_1','sealed_2','intro_1','stairwell_1','victory_1'];
const HAVE=new Set(CLIPS);
let enabled=(()=>{ try{ return storeGet(KEY)!=='off'; }catch(e){ return true; } })();
let A=null;                       // game Audio module (mute state + music ducking)
let unlocked=false, cur=null, queue=[], lastAmbient=-1e9, clock=()=>performance.now()/1000;
const bufs=new Map();             // id -> Promise<AudioBuffer|null>  (Web Audio path)
const els=new Map();              // id -> HTMLAudioElement          (fallback path)
let vctx=null, vgain=null;        // fallback context when the game audio has no context yet
const log=[];                     // recent playback events (debug)
const AMBIENT_COOLDOWN=15;        // seconds between ambient callouts
const DUCK=0.38;

function useWA(){ return !!(A&&A.context&&A.context()); }
function ctx(){ if(useWA()) return A.context(); if(!vctx){ try{ vctx=new (window.AudioContext||window.webkitAudioContext)(); vgain=vctx.createGain(); vgain.connect(vctx.destination); }catch(e){ vctx=null; } } return vctx; }
function out(){ if(useWA()&&A.voiceOut) { const o=A.voiceOut(); if(o) return o; } return vgain; }
function loadBuf(id){ if(bufs.has(id)) return bufs.get(id); const c=ctx(); if(!c) return Promise.resolve(null);
  const p=fetch(BASE+id+'.mp3').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.arrayBuffer(); })
    .then(ab=>new Promise((res,rej)=>{ const q=c.decodeAudioData(ab,res,rej); if(q&&q.then) q.then(res,rej); }))
    .catch(e=>{ bufs.delete(id); note('loadfail',id,String(e&&e.message||e)); return null; });
  bufs.set(id,p); return p; }
function el(id){ if(els.has(id)) return els.get(id); const a=new window.Audio(); a.preload='auto'; a.src=BASE+id+'.mp3'; els.set(id,a); return a; }
function note(ev,id,extra){ log.push({t:+clock().toFixed(2),ev,id,...(extra||{})}); if(log.length>60) log.shift(); }
function mutedNow(){ return !!(A&&A.muted); }
function canSpeak(){ return enabled&&!mutedNow(); }

function duck(on){ try{ A&&A.duckMusicForVoice&&A.duckMusicForVoice(on?DUCK:1); }catch(e){} }

function stopCur(why){ if(!cur) return; const c=cur; cur=null; clearTimeout(c.timer);
  try{ if(c.src){ c.src.onended=null; c.src.stop(); } }catch(e){}
  try{ if(c.el){ c.el.pause(); c.el.currentTime=0; } }catch(e){}
  note(why||'end',c.id); if(!cur) duck(false); }

function start(item){
  const id=item.id; cur={id,pri:item.pri,kind:item.kind,t0:clock(),started:false};
  const mine=cur;
  const fail=(why)=>{ if(cur===mine){ note('fail',id,{why}); cur=null; duck(false); next(); } };
  if(useWA()){
    loadBuf(id).then(b=>{ if(cur!==mine) return; if(!b){ fail('load'); return; }
      const c=ctx(); try{ if(c.state==='suspended') c.resume(); }catch(e){}
      const s=c.createBufferSource(); s.buffer=b; const g=c.createGain(); g.gain.value=1; s.connect(g); g.connect(out());
      mine.src=s; mine.dur=b.duration; mine.started=true;
      s.onended=()=>{ if(cur===mine){ stopCur('end'); next(); } };
      try{ s.start(0); }catch(e){ fail('start'); return; }
      duck(true); note('play',id,{pri:item.pri});
      mine.timer=setTimeout(()=>{ if(cur===mine){ stopCur('end'); next(); } },(b.duration+1.5)*1000);
    });
  } else {
    const a=el(id); mine.el=a; a.volume=1; a.muted=false;
    a.onended=()=>{ if(cur===mine){ stopCur('end'); next(); } };
    a.onerror=()=>fail('media');
    const p=a.play(); if(p&&p.then) p.then(()=>{ if(cur===mine){ mine.started=true; duck(true); note('play',id,{pri:item.pri}); } }).catch(()=>fail('blocked'));
    else { mine.started=true; duck(true); note('play',id,{pri:item.pri}); }
  }
}
function next(){ if(cur) return; const it=queue.shift(); if(!it) return; if(!canSpeak()){ queue.length=0; return; } if(it.expires&&clock()>it.expires){ next(); return; } start(it); }

let pollT=0;
function unlock(){ if(unlocked) return; try{ if(A&&!A.started&&A.start) A.start(); }catch(e){}
  if(!(A&&A.started)) return; unlocked=true;
  try{ const c=ctx(); if(c&&c.state==='suspended') c.resume();
    // play a silent 1-sample buffer inside the gesture so iOS unlocks Web Audio output
    if(c){ const b=c.createBuffer(1,1,22050), s=c.createBufferSource(); s.buffer=b; s.connect(out()||c.destination); s.start(0); } }catch(e){}
  pump();
  // a line requested before audio existed (e.g. a cutscene skipped right after load) waits here until audio starts
  if(!unlocked&&!pollT) pollT=setInterval(()=>{ unlock(); if(unlocked){ clearInterval(pollT); pollT=0; } },250);
}

let pendingUnlock=[];
function pump(){ if(!unlocked) return; const p=pendingUnlock; pendingUnlock=[]; for(const f of p) f(); next(); }

export const Voice={
  clips:CLIPS,
  init(audio,opts={}){ A=audio; if(opts.clock) clock=opts.clock;
    const u=()=>unlock();
    for(const ev of ['pointerdown','touchend','mousedown','keydown']) document.addEventListener(ev,u,{passive:true,capture:true});
    return Voice; },
  get enabled(){ return enabled; },
  get unlocked(){ return unlocked; },
  setEnabled(v){ enabled=!!v; storeSet(KEY,enabled?'on':'off'); if(!enabled){ queue.length=0; stopCur('disabled'); } },
  // kind: 'high' (cutscene / floor intro / boss) or 'ambient'
  say(id,kind='high',opts={}){
    if(!HAVE.has(id)){ note('unknown',id); return false; }
    if(!canSpeak()){ note('skip-off',id); return false; }
    const pri=kind==='ambient'?1:2;
    if(kind==='ambient'){
      if(clock()-lastAmbient<AMBIENT_COOLDOWN){ note('skip-cooldown',id); return false; }
      if(cur||queue.length){ note('skip-busy',id); return false; }
      lastAmbient=clock();
    } else {
      // high priority: drop queued ambient lines; interrupt a playing ambient line; queue behind another high line
      queue=queue.filter(q=>q.pri>=2);
      if(cur&&cur.pri>=2){ if(queue.length>=2) queue.shift(); queue.push({id,pri,kind}); note('queued',id); if(!unlocked) return true; return true; }
      if(cur&&cur.pri<2) stopCur('interrupted');
    }
    const item={id,pri,kind,expires:kind==='ambient'?clock()+8:0};
    if(cur){ queue.push(item); return true; }
    if(!unlocked){ // wait for the first gesture instead of failing autoplay
      queue.push(item); note('wait-unlock',id); return true; }
    start(item); return true; },
  sayAny(ids,kind='high',opts={}){ const a=ids.filter(i=>HAVE.has(i)); if(!a.length) return false; return Voice.say(a[(Math.random()*a.length)|0],kind,opts); },
  stop(why){ queue.length=0; stopCur(why||'stop'); },
  // pause menu / hidden tab: hold the current line, resume after
  pause(){ if(!cur) return; try{ if(cur.src&&ctx()) ctx().suspend(); }catch(e){} try{ if(cur.el) cur.el.pause(); }catch(e){} cur.held=true; },
  resume(){ if(!cur||!cur.held) return; cur.held=false; try{ if(cur.src&&ctx()&&!document.hidden) ctx().resume(); }catch(e){} try{ if(cur.el){ const p=cur.el.play(); if(p&&p.catch) p.catch(()=>{}); } }catch(e){} },
  onMuteChanged(){ if(mutedNow()){ queue.length=0; stopCur('muted'); } },
  preload(ids){ if(!canSpeak()) return; for(const id of ids){ if(!HAVE.has(id)) continue; if(unlocked||useWA()){ if(useWA()&&ctx()) loadBuf(id); } } },
  debug(){ return { enabled, unlocked, muted:mutedNow(), speaking:!!cur, current:cur?cur.id:null, started:cur?!!cur.started:false, queue:queue.map(q=>q.id), clipCount:CLIPS.length,
    loaded:bufs.size, webAudio:useWA(), lastAmbientAgo:+(clock()-lastAmbient).toFixed(1), cooldown:AMBIENT_COOLDOWN, log:log.slice(-20) }; },
};
