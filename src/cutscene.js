// Cutscene playback: lazy-loaded MP4s, skip button, timeout fallback, volume follows music volume.
import { storeGet, storeSet } from './store.js?v=20261230a';
const NAMES=['intro','warden','drowned_warden','stairwell','death','victory'];
const KEY='remnant.cutscenes.v1';
let enabled=(()=>{ try{ return storeGet(KEY)!=='off'; }catch(e){ return true; } })();
let cur=null;
// 720p for phones / small screens (short side under 600px); 1080p for desktop, Steam Deck, and the PC edition.
const pcEdition=()=>!!(typeof window!=='undefined'&&window.remnantDesktop&&window.remnantDesktop.pc);
const small=()=>!pcEdition()&&Math.min(innerWidth,innerHeight)<600;
const url=(n,tier)=>'./media/cutscenes/'+(tier||(small()?'720p':'1080p'))+'/'+n+'.mp4';

let root=null, vid=null, skipBtn=null, card=null;
function build(){ if(root) return;
  root=document.createElement('div'); root.id='cutscene';
  vid=document.createElement('video'); vid.id='cs-video'; vid.setAttribute('playsinline',''); vid.setAttribute('webkit-playsinline',''); vid.preload='auto'; vid.controls=false; vid.disablePictureInPicture=true;
  skipBtn=document.createElement('button'); skipBtn.id='cs-skip'; skipBtn.type='button'; skipBtn.textContent='SKIP ▸';
  card=document.createElement('div'); card.id='cs-card'; root.append(vid,card,skipBtn); document.body.appendChild(root);
  skipBtn.addEventListener('click',e=>{ e.stopPropagation(); e.preventDefault(); finish('skip'); });
  skipBtn.addEventListener('pointerdown',e=>e.stopPropagation());
  vid.addEventListener('ended',()=>finish('ended'));
  vid.addEventListener('error',()=>{
    if(cur&&!cur.card&&!cur.fellBack&&/\/720p\//.test(vid.getAttribute('src')||'')){
      cur.fellBack=true; vid.src=url(cur.name,'1080p'); vid.load();
      const p=vid.play(); if(p&&p.catch) p.catch(()=>finish('error'));
      return;
    }
    finish('error');
  });
  // if playback stalls / never starts, don't soft-lock
  vid.addEventListener('playing',()=>{ if(cur){ cur.started=true; cur.stallAt=performance.now(); cur.stallT=vid.currentTime; } });
  vid.addEventListener('timeupdate',()=>{ if(cur){ cur.stallAt=performance.now(); cur.stallT=vid.currentTime; } });
  // GD-8: an OS pause (notification shade, app switch, audio focus) must not strand the clip on a frozen frame
  const resume=()=>{ if(cur&&!cur.card&&vid.paused&&!vid.ended&&!document.hidden){ const p=vid.play(); if(p&&p.catch) p.catch(()=>{}); } };
  vid.addEventListener('pause',()=>setTimeout(resume,250));
  document.addEventListener('visibilitychange',resume); addEventListener('pageshow',resume); addEventListener('focus',resume);
}
export const Cutscene={
  get enabled(){ return enabled; },
  setEnabled(v){ enabled=!!v; storeSet(KEY,enabled?'on':'off'); },
  get playing(){ return !!cur; },
  get current(){ return cur?cur.name:null; },
  skip(){ finish('skip'); },
  // preload hint (lazy: only when about to be needed)
  preload(n){ if(!enabled||!NAMES.includes(n)) return; try{ const l=document.createElement('link'); l.rel='preload'; l.as='video'; l.href=url(n); document.head.appendChild(l); }catch(e){} },
  play(name,done,opts={}){
    if(!enabled||(!opts.card&&!NAMES.includes(name))||cur){ done&&done('skipped'); return false; }
    build();
    if(opts.card){ // Host card: a skippable title card (same skip paths as the videos); the game is paused while it shows
      const k=opts.card; card.textContent=''; for(const [cls,txt] of [['cc-k',k.k],['cc-t',k.t],['cc-s',k.s],['cc-q',k.q?'“'+k.q+'”':'']]){ const d=document.createElement('div'); d.className=cls; d.textContent=txt||''; card.appendChild(d); }
      cur={name,done,started:true,t0:performance.now(),card:true}; root.classList.add('show','card'); document.body.classList.add('cutscene');
      cur.hardTimer=setTimeout(()=>finish('ended'),opts.ms||4200); return true; }
    cur={name,done,started:false,t0:performance.now()};
    root.classList.add('show'); document.body.classList.add('cutscene');
    vid.volume=Math.max(0,Math.min(1,opts.volume==null?1:opts.volume)); vid.muted=!!opts.muted;
    vid.src=url(name); vid.load();
    const p=vid.play(); if(p&&p.catch) p.catch(()=>{ // autoplay with sound refused: try muted so the scene still shows, else bail out
      if(!cur) return; vid.muted=true; const q=vid.play(); if(q&&q.catch) q.catch(()=>finish('blocked')); });
    cur.startTimer=setTimeout(()=>{ if(cur&&!cur.started&&vid.readyState<3) finish('timeout'); },opts.startTimeout||7000);
    cur.hardTimer=setTimeout(()=>finish('timeout'),opts.maxMs||180000);
    cur.stallAt=performance.now(); cur.stallT=0;
    cur.stallTimer=setInterval(()=>{ if(!cur||cur.card||!cur.started) return; if(vid.paused||document.hidden) { cur.stallAt=performance.now(); return; } if(performance.now()-(cur.stallAt||0)>8000) finish('timeout'); },1000);
    return true; },
  debug(){ return {enabled,playing:!!cur,name:cur?cur.name:null,src:vid?vid.getAttribute('src'):null,t:vid?vid.currentTime:0,muted:vid?vid.muted:null,volume:vid?vid.volume:null}; },
};
function finish(why){ if(!cur) return; window.__csEndedAt=performance.now(); const c=cur; cur=null; clearTimeout(c.startTimer); clearTimeout(c.hardTimer); clearInterval(c.stallTimer);
  try{ vid.pause(); }catch(e){} vid.removeAttribute('src'); try{ vid.load(); }catch(e){}
  root.classList.remove('show','card'); document.body.classList.remove('cutscene');
  try{ c.done&&c.done(why); }catch(e){ console.error(e); } }
