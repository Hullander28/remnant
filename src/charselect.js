// GD-5: "CHOOSE YOUR REMNANT" character select (portraits, name, palette). Touch, keyboard and gamepad.
export const HEROES={
  m:{id:'m',name:'Flintlock',cls:'THE SCRAPPER · SAW-PIPE',img:'./media/chars/hero_cutscene.webp',chips:['Flintlock','Kindle','Tallow'],palettes:[['Classic','#8a2a26'],['Ash','#4a4e58'],['Bronze','#a8702e']]},
  f:{id:'f',name:'Vesper',cls:'THE LANTERN VIGIL · HARROW GLAIVE',img:'./media/chars/vesper_cutscene.webp',chips:['Vesper','Vigil','Solace'],palettes:[['Oxblood','#8e1f22'],['Ashen','#1d938c'],['Ember','#d8641c']]},
};
export const PAL_IDS=['oxblood','ashen','ember'];
export const cleanName=(s,hero)=>{ s=String(s||'').replace(/[^\p{L}\p{N} '\-.]/gu,'').replace(/\s+/g,' ').trim().slice(0,12); return s||HEROES[hero==='f'?'f':'m'].name; };

const CSS="#charsel{display:none;position:fixed;inset:0;z-index:40;color:#e8dcc4;font-family:Georgia,'Times New Roman',serif;background:radial-gradient(ellipse at 30% 50%,#23101c 0%,#100810 50%,#050303 100%);overflow:hidden}\n#charsel.show{display:block}\n#charsel *{box-sizing:border-box}\n#charsel .cs-top{position:absolute;left:16px;top:8px;right:16px;height:44px;display:flex;align-items:center}\n#charsel .cs-ttl{font-size:22px;letter-spacing:6px;color:#efe2c8;text-shadow:0 2px 8px #000;white-space:nowrap}\n#charsel .cs-ttl small{font-size:10px;letter-spacing:3px;color:#b0907a;margin-left:12px}\n#charsel .cs-back{margin-left:auto;height:44px;min-width:92px;border:1px solid #8a6a2a;background:rgba(12,8,8,.9);color:#e8c878;font:14px Georgia;letter-spacing:2px;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}\n#charsel .pad{font:bold 11px/1 sans-serif;background:#3a2c26;color:#f0e2c8;border-radius:50%;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center}\n#charsel .cs-cards{position:absolute;left:14px;top:56px;display:flex;gap:12px}\n#charsel .cs-card{position:relative;width:218px;height:302px;overflow:hidden;border:3px solid #3a2a26;background:#0c0808;box-shadow:0 8px 22px rgba(0,0,0,.7);cursor:pointer;padding:0;color:inherit;font:inherit}\n#charsel .cs-card img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 0%;filter:saturate(.75) brightness(.72);transition:filter .2s}\n#charsel .cs-card .plate{position:absolute;left:0;right:0;bottom:0;padding:26px 10px 8px;background:linear-gradient(180deg,rgba(6,3,4,0),rgba(6,3,4,.92) 45%);text-align:left}\n#charsel .cs-card .nm{display:block;font-size:21px;letter-spacing:4px;color:#f4e6c8;text-shadow:0 2px 6px #000;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#charsel .cs-card .cls{display:block;font:10.5px sans-serif;letter-spacing:2px;color:#d8b070;margin-top:2px}\n#charsel .cs-card.sel{border-color:#d8342e;box-shadow:0 0 0 2px rgba(216,52,46,.5),0 0 30px rgba(216,52,46,.55),0 8px 22px rgba(0,0,0,.7)}\n#charsel .cs-card.sel img{filter:none}\n#charsel .cs-card.foc{outline:2px dashed rgba(255,214,120,.9);outline-offset:4px}\n#charsel .cs-badge{display:none;position:absolute;left:0;top:10px;font:bold 10px sans-serif;letter-spacing:2px;color:#fff;background:#b8221e;padding:5px 9px;z-index:2;box-shadow:0 2px 6px #000}\n#charsel .cs-card.sel .cs-badge{display:block}\n#charsel .cs-side{position:absolute;right:14px;top:56px;width:354px;height:302px;border:1px solid #5a3e2a;background:rgba(12,7,7,.9);padding:12px 14px;box-shadow:0 8px 22px rgba(0,0,0,.6)}\n#charsel .cs-lbl{font:10.5px sans-serif;letter-spacing:3px;color:#b0907a}\n#charsel .cs-namebox{margin-top:6px;display:flex;gap:8px}\n#charsel input.cs-name{flex:1;min-width:0;height:50px;border:2px solid #6b4a2a;border-radius:4px;background:#0a0606;padding:0 12px;font:24px Georgia;letter-spacing:2px;color:#fff3dc;outline:none}\n#charsel input.cs-name:focus{border-color:#ffc81a;box-shadow:0 0 0 3px rgba(255,200,26,.15)}\n#charsel .cs-dice{width:50px;height:50px;border:1px solid #6b4a2a;border-radius:4px;background:#1c1210;color:#e8d8b8;font-size:22px;display:flex;align-items:center;justify-content:center;cursor:pointer}\n#charsel .cs-sugg{display:flex;gap:6px;margin-top:8px}\n#charsel .cs-chip{height:44px;padding:0 13px;border:1px solid #4a3528;border-radius:22px;background:#160e0c;font:15px Georgia;color:#dccbb0;display:flex;align-items:center;letter-spacing:1px;cursor:pointer}\n#charsel .cs-chip.on{border-color:#ffc81a;color:#fff}\n#charsel .cs-prow{display:flex;align-items:center;gap:6px;margin-top:8px}\n#charsel .cs-prow .cs-lbl{width:58px}\n#charsel .cs-dots{display:flex;gap:6px}\n#charsel .cs-dot{width:44px;height:44px;border-radius:50%;border:2px solid #3a2a22;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;background:none}\n#charsel .cs-dot i{width:28px;height:28px;border-radius:50%;display:block;box-shadow:inset 0 -4px 6px rgba(0,0,0,.4)}\n#charsel .cs-dot.on{border-color:#ffc81a;box-shadow:0 0 10px rgba(255,200,26,.5)}\n#charsel .cs-swn{font:11px sans-serif;color:#d8c8b0}\n#charsel .cs-go{margin-top:8px;width:100%;height:50px;border-radius:4px;background:linear-gradient(180deg,#c42a24,#8a1612);border:1px solid #e0584a;color:#fff4e6;font:18px Georgia;letter-spacing:4px;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 4px 14px rgba(196,42,36,.35);cursor:pointer}\n#charsel .cs-ctl{position:absolute;left:14px;right:14px;bottom:3px;font:10px/1.3 sans-serif;color:#9a8676;text-align:center}\n#charsel .cs-ctl b{color:#d8c8b0}\n@media (min-width:900px) and (min-height:560px){ #charsel .cs-wrap{transform:scale(1.35);transform-origin:50% 50%} }\n#charsel .cs-wrap{position:absolute;left:50%;top:50%;width:844px;height:390px;margin:-195px 0 0 -422px}\n@media (max-width:843px){ #charsel .cs-wrap{transform:scale(calc(100vw / 844px))} }";
export function createCharSelect(opts){
  const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  const root=document.createElement('div'); root.id='charsel';
  const card=(h)=>'<button type="button" class="cs-card" data-hero="'+h.id+'" aria-label="'+h.name+'"><span class="cs-badge">SELECTED</span><img src="'+h.img+'" alt="" draggable="false"><span class="plate"><span class="nm"></span><span class="cls">'+h.cls+'</span></span></button>';
  root.innerHTML='<div class="cs-wrap"><div class="cs-top"><div class="cs-ttl">CHOOSE YOUR REMNANT<small>TWO SURVIVORS. ONE WAY DOWN.</small></div><button type="button" class="cs-back"><span class="pad">B</span>BACK</button></div>'+
   '<div class="cs-cards">'+card(HEROES.m)+card(HEROES.f)+'</div>'+
   '<div class="cs-side"><div class="cs-lbl">NAME YOUR HERO</div>'+
   '<div class="cs-namebox"><input class="cs-name" maxlength="12" autocomplete="off" spellcheck="false" aria-label="Hero name"><button type="button" class="cs-dice" title="Random name" aria-label="Random name">&#9860;</button></div>'+
   '<div class="cs-sugg"></div>'+
   '<div class="cs-prow"><div class="cs-lbl">PALETTE</div><div class="cs-dots"></div><span class="cs-swn"></span></div>'+
   '<button type="button" class="cs-go"><span class="pad">A</span>ENTER THE DUNGEON</button></div>'+
   '<div class="cs-ctl"><b>&#9664; &#9654;</b> / D-pad / <b>&#8592; &#8594;</b> choose hero &nbsp;·&nbsp; <b>LB RB</b> / <b>Q E</b> palette &nbsp;·&nbsp; <span class="pad">Y</span> / <b>R</b> rename &nbsp;·&nbsp; <span class="pad">A</span> / <b>Enter</b> start &nbsp;·&nbsp; <span class="pad">B</span> / <b>Esc</b> back</div></div>';
  document.body.appendChild(root);
  const $=s=>root.querySelector(s);
  const input=$('input.cs-name');
  let cur={hero:'m',names:{m:'',f:''},pal:{m:0,f:0}}, open=false, mode=null;
  const cards=[...root.querySelectorAll('.cs-card')];
  const ui=()=>{ if(opts.ui) opts.ui(); };
  function refresh(){ const H=HEROES[cur.hero];
    cards.forEach(c=>{ const h=c.dataset.hero, on=h===cur.hero; c.classList.toggle('sel',on); c.classList.toggle('foc',on); c.querySelector('.nm').textContent=cleanName(cur.names[h]||HEROES[h].name,h); });
    if(document.activeElement!==input) input.value=cur.names[cur.hero]||H.name;
    const sg=$('.cs-sugg'); sg.innerHTML=''; for(const n of H.chips){ const b=document.createElement('button'); b.type='button'; b.className='cs-chip'+(cleanName(input.value,cur.hero)===n?' on':''); b.textContent=n; b.onclick=()=>{ cur.names[cur.hero]=n; input.value=n; refresh(); ui(); }; sg.appendChild(b); }
    const dots=$('.cs-dots'); dots.innerHTML=''; H.palettes.forEach(([nm,col],i)=>{ const b=document.createElement('button'); b.type='button'; b.className='cs-dot'+(i===cur.pal[cur.hero]?' on':''); b.setAttribute('aria-label',nm); const d=document.createElement('i'); d.style.background=col; b.appendChild(d); b.onclick=()=>{ cur.pal[cur.hero]=i; refresh(); ui(); }; dots.appendChild(b); });
    $('.cs-swn').textContent=H.palettes[cur.pal[cur.hero]][0]; }
  function pick(h){ if(h!==cur.hero){ cur.hero=h; input.value=cur.names[h]||HEROES[h].name; } refresh(); ui(); }
  cards.forEach(c=>c.addEventListener('click',e=>{ e.stopPropagation(); pick(c.dataset.hero); }));
  root.addEventListener('mousedown',e=>e.stopPropagation()); root.addEventListener('pointerdown',e=>e.stopPropagation()); root.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  input.addEventListener('input',()=>{ if(input.value.length>12) input.value=input.value.slice(0,12); cur.names[cur.hero]=input.value; cards.forEach(c=>{ if(c.dataset.hero===cur.hero) c.querySelector('.nm').textContent=cleanName(input.value,cur.hero); }); root.querySelectorAll('.cs-chip').forEach(b=>b.classList.toggle('on',b.textContent===input.value.trim())); });
  input.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter'||e.key==='Escape') input.blur(); });
  input.addEventListener('keyup',e=>e.stopPropagation());
  input.addEventListener('blur',()=>{ input.value=cleanName(input.value,cur.hero); cur.names[cur.hero]=input.value; refresh(); });
  $('.cs-dice').onclick=()=>{ const H=HEROES[cur.hero]; const pool=H.chips.concat(cur.hero==='m'?['Cinder','Rook','Ashby']:['Lumen','Maren','Nocturne']); let n; do n=pool[(Math.random()*pool.length)|0]; while(n===input.value&&pool.length>1); input.value=n; cur.names[cur.hero]=n; refresh(); ui(); };
  const result=()=>({hero:cur.hero,name:cleanName(input.value,cur.hero),pal:cur.pal[cur.hero],names:{...cur.names},pals:{...cur.pal}});
  function close(){ open=false; root.classList.remove('show'); input.blur(); }
  const start=()=>{ const r=result(); close(); if(opts.onStart) opts.onStart(r,mode); };
  const back=()=>{ close(); if(opts.onBack) opts.onBack(mode); };
  $('.cs-back').onclick=e=>{ e.stopPropagation(); back(); };
  $('.cs-go').onclick=e=>{ e.stopPropagation(); start(); };
  return {
    get open(){ return open; }, get mode(){ return mode; }, state:()=>({...result(),open}), root,
    show(m,init){ mode=m; init=init||{}; cur={hero:init.hero==='f'?'f':'m',names:{m:(init.names&&init.names.m)||'',f:(init.names&&init.names.f)||''},pal:{m:((init.pals&&init.pals.m)|0)%3,f:((init.pals&&init.pals.f)|0)%3}}; input.value=cur.names[cur.hero]||HEROES[cur.hero].name; open=true; root.classList.add('show'); refresh(); },
    hide:close, pick, start, back,
    key(c){ if(!open) return false; if(document.activeElement===input){ if(c==='Escape'||c==='Enter'||c==='Pad0'||c==='Pad1') input.blur(); return true; }
      if(['ArrowLeft','KeyA','Pad14'].includes(c)) pick('m');
      else if(['ArrowRight','KeyD','Pad15'].includes(c)) pick('f');
      else if(['KeyQ','Pad4','KeyE','Pad5'].includes(c)){ const d=(c==='KeyQ'||c==='Pad4')?-1:1; cur.pal[cur.hero]=(cur.pal[cur.hero]+d+3)%3; refresh(); ui(); }
      else if(c==='KeyR'||c==='Pad3'){ input.focus(); if(input.select) input.select(); }
      else if(['Enter','Space','Pad0','Pad9'].includes(c)) start();
      else if(['Escape','Pad1','Pad8','Backspace'].includes(c)) back();
      return true; },
  };
}
