// GD-10 SKILL TREES: Flintlock TEETH/TINDER/TEMPER, Vesper HARROW/VIGIL/SOLACE (18 nodes each), signature = held attack. Hero sheet SKILLS tab.
import * as THREE from 'three';
const S=(d,x)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" '+(x||'')+'>'+d+'</svg>';
const IC={
 blade:'<path d="M5 19L17 5l2 1-1 3L7 20z"/><path d="M4 20l3-3"/>',
 saw:'<circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
 chev:'<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>',
 burst:'<circle cx="12" cy="12" r="2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
 drop:'<path d="M12 3C12 3 5.5 10.5 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10.5 12 3 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
 spin:'<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5v5h-5"/><circle cx="12" cy="12" r="1.5"/>',
 skull:'<path d="M5.5 12a6.5 6.5 0 1 1 13 0v3.5h-13z"/><path d="M9 15.5V19M12 15.5V19M15 15.5V19"/><circle cx="9.3" cy="11.5" r="1.3"/><circle cx="14.7" cy="11.5" r="1.3"/>',
 bomb:'<circle cx="10.5" cy="14" r="6"/><path d="M15 9.5l3-3M18 6.5l2.2-.8M18 6.5l.2 2.4"/>',
 radius:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="2.2 2.4"/>',
 flame:'<path d="M12 2.8c.8 4 5.2 5.4 5.2 10.4a5.2 5.2 0 0 1-10.4 0c0-2.2 1.1-3.6 2.3-4.6.1 2 .9 3 1.9 3.3.2-3.4-.2-6 1-9.1z"/>',
 embers:'<path d="M12 5c.5 2.6 3.6 3.6 3.6 7a3.6 3.6 0 0 1-7.2 0c0-1.5.8-2.5 1.6-3.2.1 1.4.6 2 1.2 2.3.2-2.4-.1-4.2.8-6.1z"/><circle cx="5" cy="19" r="1"/><circle cx="12" cy="20.5" r="1"/><circle cx="19" cy="19" r="1"/>',
 cluster:'<circle cx="8" cy="9" r="3.4"/><circle cx="16.5" cy="9.5" r="3.4"/><circle cx="12" cy="17" r="3.4"/>',
 spark:'<path d="M12 2l1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7z"/><path d="M19 17l.6 2 2 .6-2 .6-.6 2-.6-2-2-.6 2-.6z"/>',
 shield:'<path d="M12 3l7.5 3v5.3c0 4.6-3.2 8-7.5 9.7-4.3-1.700-7.5-5.100-7.5-9.700V6z"/>',
 shieldx:'<path d="M12 3l7.5 3v5.3c0 4.6-3.2 8-7.5 9.7-4.3-1.7-7.5-5.1-7.5-9.7V6z"/><path d="M12 7.5v8M8.5 11.5h7"/>',
 flask:'<path d="M9.5 3h5M10.5 3v5.5L5.8 17a2.3 2.3 0 0 0 2 3.400h8.400a2.300 2.300 0 0 0 2-3.400L13.500 8.500V3"/><path d="M8.200 14h7.600"/>',
 grit:'<path d="M12 3l7.5 3v5.3c0 4.6-3.2 8-7.5 9.7-4.3-1.7-7.5-5.1-7.5-9.7V6z"/><path d="M12 7l-2 4 3 2-1.500 4"/>',
 roll:'<path d="M4 15.5C6 8.500 14 6.500 20 11.500"/><path d="M20 11.500l-4.500-.8M20 11.500l-1.300 4.300"/>',
 quench:'<path d="M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-4 3-6 6-10z"/><path d="M9 14.500c1.500 2 4.500 2 6 0"/>',
 straw:'<path d="M12 3v18M7 7l5 3 5-3M6 12l6 3.500 6-3.500M8 18l4 2.500 4-2.500"/>',
 reach:'<path d="M3 12h15M13.500 7.500L18 12l-4.500 4.500"/><circle cx="20.500" cy="12" r=".8"/>',
 point:'<path d="M12 3l5 9-5 9-5-9z"/><path d="M12 8v8"/>',
 moon:'<path d="M15.500 3.500a8.500 8.500 0 1 0 5 12.500 7 7 0 0 1-5-12.500z"/>',
 wave:'<path d="M4 17C4 9 10 4 20 4c-3 3-4 6-4 9 0 2-1 4-3 5.500C10 20 6 20 4 17z"/>',
 gleam:'<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
 fullmoon:'<circle cx="12" cy="12" r="8.500"/><path d="M8 9c1-1.500 3-2 4.500-1.500M7.500 14c1.500 1.800 4 2.500 6.500 1.500"/>',
 glaive:'<path d="M5 20L16 7"/><path d="M16 7c1.500-3 4-4 5-4 0 1.500-1 4-4 6.500"/><path d="M4 21l2-2"/>',
 lantern:'<path d="M9.500 2.500h5M12 2.500V5M8.500 5h7l1.500 3.500v8a2.500 2.500 0 0 1-2.500 2.500h-5A2.500 2.500 0 0 1 7 16.500v-8z"/><path d="M12 10c1.500 2 2.500 3.500 0 6-2.500-2.500-1.500-4 0-6z"/>',
 eye:'<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
 candle:'<path d="M12 3c1.500 2 2 3 0 5-2-2-1.500-3 0-5z"/><rect x="9" y="9" width="6" height="12" rx="1"/><path d="M9 13h6"/>',
 paw:'<ellipse cx="12" cy="16" rx="4.500" ry="3.500"/><circle cx="5.500" cy="11" r="1.800"/><circle cx="9.500" cy="6.500" r="1.800"/><circle cx="14.500" cy="6.500" r="1.800"/><circle cx="18.500" cy="11" r="1.800"/>',
 flash:'<path d="M13 2L5 13.500h6L10 22l9-12h-6z"/>',
 beacon:'<circle cx="12" cy="12" r="3.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2 2M16.700 16.700l2 2M18.700 5.300l-2 2M7.300 16.700l-2 2"/>',
 plus:'<path d="M12 4v16M4 12h16"/><circle cx="12" cy="12" r="9"/>',
 urn:'<path d="M8 3h8M9 3v2.500C5.500 7 5 11 6.500 14.500 7.500 17 9 19 9.500 21h5c.5-2 2-4 3-6.500C19 11 18.500 7 15 5.500V3"/>',
 heart:'<path d="M12 20S3.500 14.500 3.500 8.800A4.600 4.600 0 0 1 12 6.500a4.600 4.600 0 0 1 8.500 2.300C20.500 14.500 12 20 12 20z"/>',
 halo:'<ellipse cx="12" cy="17" rx="8" ry="3.500"/><ellipse cx="12" cy="17" rx="4" ry="1.700"/><path d="M12 3.500l1.100 3.400 3.400 1.100-3.400 1.100L12 12.500l-1.100-3.400L7.500 8l3.400-1.100z"/>',
 song:'<path d="M9 18V5l10-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
 sandglass:'<path d="M6 3h12M6 21h12M7 3c0 6 5 6 5 9s-5 3-5 9M17 3c0 6-5 6-5 9s5 3 5 9"/>',
 bell:'<path d="M6 17c1.500-1.500 2-4 2-7a4 4 0 0 1 8 0c0 3 .5 5.500 2 7zM10 20a2 2 0 0 0 4 0"/>',
 chain:'<rect x="3" y="9" width="10" height="6" rx="3"/><rect x="11" y="9" width="10" height="6" rx="3"/>',
 pull:'<path d="M4 12h9M9 8l4 4-4 4"/><circle cx="19" cy="12" r="2.200"/><circle cx="19" cy="12" r="5" stroke-dasharray="1.800 2.200"/>',
 coin:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v10M9.300 9.300c0-1.500 5.400-1.500 5.400 0S9.300 12 9.300 14.700s5.400 1.500 5.400 0"/>',
 cut:'<path d="M4 20L20 4"/><path d="M8 16l-4 4M12 12l2 5M16 8l5 2"/>',
 triple:'<circle cx="12" cy="6.500" r="2.500"/><circle cx="6" cy="17" r="2.500"/><circle cx="18" cy="17" r="2.500"/><path d="M12 9v3M9 15l-1 0M15 15h1" stroke-dasharray="1 2"/>',
 mark:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>',
 snow:'<path d="M12 2.500v19M3.800 7.250l16.400 9.500M3.800 16.750l16.400-9.500M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>',
 thorn:'<path d="M12 3l2.500 7L21 12l-6.500 2L12 21l-2.500-7L3 12l6.500-2z"/><circle cx="12" cy="12" r="2.200"/>',
 quill:'<path d="M20 4C12 4 6 9 5 17l-1.500 3.500L7 19c8-1 12-7 13-15z"/><path d="M5 17C9 13 13 10 16 8"/>',
 egg:'<path d="M12 3c3.500 0 6 5 6 9.500A6 6 0 0 1 12 19a6 6 0 0 1-6-6.500C6 8 8.500 3 12 3z"/><path d="M7 12l2.500 1.500L12 11.500l2.500 2L17 12"/>',
 play:'<path d="M7 4l13 8-13 8z"/>',
 hex:'<path d="M12 2.500l8.200 4.750v9.500L12 21.500l-8.200-4.750v-9.500z"/>'
};
const ico=(k)=>S(IC[k]||IC.hex);
const N=(id,name,tier,icon,txt,v,x)=>Object.assign({id,name,tier,icon,txt,v:v||[],max:(tier==='key'||tier==='cap')?1:3},x||{});
export const TREES={
 m:{name:'FLINTLOCK',cls:'THE SCRAPPER',img:'media/chars/hero_cutscene.webp',
  sig:'A Cut Above', lvl:16,
  branches:[
   {id:'teeth',name:'TEETH',sub:'the saw',col:'#c9ced4',nodes:[
     N('keen','Keen Edge','t1','blade','+{v}% saw damage per rank',[4,8,12]),
     N('rev','Rev Up','t1','chev','+{v}% attack speed',[3,6,9]),
     N('sawtooth','Sawtooth','t2','burst','The 3rd combo hit throws a ring of scrap shards for {v}% damage',[20,35,50]),
     N('gristle','Gristle','t2','drop','Hits have a {v}% chance to cause Bleed',[6,12,18]),
     N('cut','A Cut Above','key','spin','HOLD attack to rev the saw, release for a spinning sweep: 220% damage, 6 s cooldown.'),
     N('sawbones','Sawbones','cap','skull','The 3rd hit always crits bleeding enemies. Kills refund 1 s of A Cut Above.')],
    ranks:{keen:3,rev:3,sawtooth:2,gristle:1}},
   {id:'tinder',name:'TINDER',sub:'the bombs',col:'#ff9a3c',nodes:[
     N('keg','Powder Keg','t1','bomb','+{v}% bomb damage',[12,24,36]),
     N('fuse','Short Fuse','t1','radius','+{v}% bomb radius',[8,16,24]),
     N('burn','Slow Burn','t2','embers','Bombs leave embers for {v} s',[2,3,4]),
     N('lode','Mother Lode','t2','cluster','Bombs split into {v} bomblets at 25% damage each',[2,3,4]),
     N('flash','Flashpoint','key','flame','Bombs that land on burning foes detonate for +60%. Saw hits ignite foes at weapon Lv7+.'),
     N('burnc','Controlled Burn','cap','shieldx','Immune to your own bomb fire. Burning foes take +15% damage. +1 bomb every 25 s.')],
    ranks:{keg:2,fuse:2,burn:1}},
   {id:'temper',name:'TEMPER',sub:'the hide',col:'#d89a62',nodes:[
     N('skin','Thick Skin','t1','shield','+{v} armor',[2,4,6]),
     N('scab','Scab Over','t1','flask','Potions heal +{v}%',[10,20,30]),
     N('grit','Grit','t2','grit','Below 35% HP, take {v}% less damage',[6,12,18]),
     N('stone','Rolling Stone','t2','roll','+0.0{v} s roll i-frames, 3% shorter cooldown',[3,6,9]),
     N('quench','Quenched','key','quench','A perfect dodge douses burn and slow and grants +25% damage for 2 s.'),
     N('straw','Last Straw','cap','straw','Once per floor a killing blow leaves you at 1 HP, invulnerable 1.5 s, with a shockwave.')],
    ranks:{skin:2,scab:2}}],
  sel:'cut'},
 f:{name:'VESPER',cls:'THE LANTERN VIGIL',img:'media/chars/vesper_cutscene.webp',
  sig:'Harrowing', lvl:13,
  branches:[
   {id:'harrow',name:'HARROW',sub:'the glaive',col:'#e0556a',nodes:[
     N('reach','Far Reach','t1','reach','+{v}% glaive reach',[4,8,12]),
     N('fine','Fine Point','t1','point','+{v}% damage',[4,8,12]),
     N('cresc','Crescendo','t2','wave','The finisher throws a crescent wave 5 tiles for {v}% damage',[35,55,75]),
     N('glean','Gleaning','t2','gleam','Kills add a Gleam (+2% damage, lasts 8 s). Stacks up to {v}.',[3,4,5]),
     N('harrowing','Harrowing','key','glaive','SIGNATURE. HOLD attack to throw the glaive: it bores through foes and returns for 180% per pass. 6 s cooldown.'),
     N('moon','Full Moon','cap','fullmoon','At 5 Gleam the next Harrowing is a Full Moon: twice as wide, hits everything in line.')],
    ranks:{reach:3,fine:2,cresc:1}},
   {id:'vigil',name:'VIGIL',sub:'the lantern',col:'#f2d27a',nodes:[
     N('flame','Steady Flame','t1','lantern','+{v}% light radius',[10,20,30]),
     N('eye','Trained Eye','t1','eye','+0.0{v} s perfect-dodge window',[2,4,6]),
     N('candle','Candlelight','t2','candle','Enemies in your light move {v}% slower',[6,10,14]),
     N('hound','Hound\'s Vigil','t2','paw','Wick\'s bite +{v}%',[20,40,60]),
     N('watch','Night Watch','key','flash','A perfect dodge flashes the lantern and staggers foes in your light. 10 s cooldown.'),
     N('beacon','Beacon','cap','beacon','Foes in your light take +12% damage and Covenant tethers snap inside it.')],
    ranks:{flame:3,eye:2,candle:1,hound:1}},
   {id:'solace',name:'SOLACE',sub:'the keeping',col:'#6fd6c4',nodes:[
     N('balm','Balm','t1','plus','Potions heal +{v}%',[8,16,24]),
     N('vessel','Vessel','t1','urn','+{v}% max HP',[4,8,12]),
     N('bene','Benediction','t2','heart','Killing an elite heals {v}% max HP',[5,8,12]),
     N('draught','Slow Draught','t2','flask','Potions heal over 4 s for +{v}%, and being hit does not interrupt it',[20,40,60]),
     N('hallow','Hallowed Ground','key','halo','A dodge leaves a lantern ring for 3 s: heals 1.5% per second, foes inside deal 20% less.'),
     N('even','Evensong','cap','song','Every 60 s of fighting your lantern sings: heal 20% over 6 s and cleanse slow and burn.')],
    ranks:{balm:2,vessel:1}}],
  sel:'candle'}
};

export const GOLD={t1:30,t2:60,key:110,cap:200}, PTS={t1:1,t2:1,key:3,cap:4}, NEED={t1:0,t2:4,key:9,cap:13};
export const RESPEC=40;
export const NODE={}; for(const h in TREES) for(const br of TREES[h].branches) for(const n of br.nodes){ n.br=br.id; n.hero=h; NODE[n.id]=n; }
export function cleanSk(o,hero){ const out={}; if(!o||typeof o!=='object') return out; const T=TREES[hero]||TREES.m; for(const br of T.branches) for(const n of br.nodes){ const v=o[n.id]; if(isFinite(v)&&v>=1) out[n.id]=Math.min(n.max,v|0); }
  // drop anything whose requirement no longer holds (corrupt saves)
  for(const br of T.branches){ let sp=spentBr(br,out); for(let pass=0;pass<3;pass++) for(const n of br.nodes){ if(!out[n.id]) continue; if(!reqOk(br,n,out,true)){ delete out[n.id]; } } }
  return out; }
export function spentBr(br,sk){ let s=0; for(const n of br.nodes) s+=(sk[n.id]||0)*PTS[n.tier]; return s; }
export function spentAll(hero,sk){ return TREES[hero].branches.reduce((a,b)=>a+spentBr(b,sk),0); }
function reqOk(br,n,sk,excl){ let sp=spentBr(br,sk); if(excl) sp-=(sk[n.id]||0)*PTS[n.tier]; if(n.tier==='t1') return true; if(n.tier==='cap') return sp>=NEED.cap&&(sk[br.nodes[4].id]||0)>0; return sp>=NEED[n.tier]; }
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const fillv=(txt,v)=>txt.replace('{v}','<em>'+v+'</em>');

export function createSkills(X){
  const H=X.H;
  let t=0, holdT=0, charging=false, sigCd=0, quenchT=0, gleam=[], watchCd=0, hallow=null, hot=0, hotRate=0, combatT=0, strawUsed=false, bombT=0, glaive=null, ring=null, hring=null;
  const hero=()=>X.heroId()==='f'?'f':'m';
  const sk=()=>{ if(!H.sk||typeof H.sk!=='object') H.sk={}; return H.sk; };
  const r=id=>{ const n=NODE[id]; if(!n||n.hero!==hero()) return 0; return sk()[id]||0; };
  const v=(id)=>{ const k=r(id); return k?NODE[id].v[k-1]:0; };
  const live=()=>X.enemies().filter(e=>!e.dead).concat(X.boss()&&!X.boss().dead&&X.boss().active?[X.boss()]:[]);
  const LIGHT0=5;
  const lightR=()=>LIGHT0*(1+v('flame')/100)*(1+0.25*((H.upg&&H.upg.lantern)||0));
  const inLight=e=>hero()==='f'&&Math.hypot(e.x-H.x,e.z-H.z)<lightR();
  function reset(){ holdT=0; charging=false; quenchT=0; hallow=null; glaive=null; strawUsed=false; if(ring) ring.visible=false; if(hring) hring.visible=false; if(glaive&&glaive.m) glaive.m.visible=false; }
  function mkRing(col,r0,th){ const m=new THREE.Mesh(new THREE.TorusGeometry(r0,th,4,40),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(2),transparent:true,opacity:0.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); m.rotation.x=Math.PI/2; m.userData.keep=true; m.geometry.userData.keep=true; m.material.userData.keep=true; m.visible=false; return m; }
  function attach(m){ if(m.parent!==X.scene()) X.scene().add(m); }
  // ---------- passive multipliers ----------
  const gleamN=()=>gleam.length;
  function meleeMul(){ let m=1+(v('keen')+v('fine'))/100; m*=1+0.02*gleamN(); if(quenchT>0) m*=1.25; return m; }
  const atkSpdMul=()=>1+v('rev')/100;
  const reachMul=()=>1+v('reach')/100;
  const bombMul=()=>1+v('keg')/100;
  const bombRad=()=>1+v('fuse')/100;
  const armor=()=>v('skin');
  const potMul=()=>1+(v('scab')+v('balm'))/100;
  const hpMul=()=>1+v('vessel')/100;
  const rollCdMul=()=>1-0.03*r('stone');
  const iExtra=()=>0.03*r('stone');
  const pdExtra=()=>0.02*r('eye');
  const petMul=()=>1+v('hound')/100;
  const lightMul=()=>1+v('flame')/100;
  function hurtMul(fx,fz){ let m=1; if(r('grit')&&H.hp<H.maxHp*0.35) m*=1-v('grit')/100; if(hallow&&fx!==undefined&&Math.hypot(fx-hallow.x,fz-hallow.z)<2.6) m*=0.8; return m; }
  function forceCrit(e,c){ return c===2&&r('sawbones')&&e.bleed>0; }
  function dmgMul(e,src){ let m=1; if(src==='bomb'&&r('flash')&&e.burnT>0) m*=1.6; if(r('burnc')&&e.burnT>0&&src!=='trap') m*=1.15; if(r('beacon')&&src!=='trap'&&inLight(e)){ m*=1.12; if(e.tb) m*=2; } return m; }
  function enemySlow(e){ if(!r('candle')||!inLight(e)) return 1; return 1-v('candle')/100; }
  // ---------- events ----------
  function onHit(e,amt,c,base){ if(e.dead) return; const wl=(H.weapon&&H.weapon.lvl)||1;
    if(r('gristle')&&Math.random()<v('gristle')/100){ e.bleed=3; e.bleedT=e.bleedT>0?e.bleedT:0.5; e.bleedDps=Math.max(e.bleedDps||0,base*0.16); }
    if(r('flash')&&wl>=7) X.ignite(e,base*0.15,3); }
  function onSwing(c,base){ if(c!==2) return;
    if(r('sawtooth')){ const d=base*v('sawtooth')/100; X.burst(H.x,0.7,H.z,0xc9ced4,2.6,0.25); for(const o of live()){ const dd=Math.hypot(o.x-H.x,o.z-H.z); if(dd<2.8+(o.r||0.5)) X.damageEnemy(o,d,(o.x-H.x)/(dd||1),(o.z-H.z)/(dd||1),2,false,'skill'); } }
    if(r('cresc')){ const d=base*v('cresc')/100; const ax=H.aimX, az=H.aimZ; X.burst(H.x+ax*2.5,0.8,H.z+az*2.5,0xe0556a,1.6,0.3); X.burst(H.x+ax*4.5,0.8,H.z+az*4.5,0xe0556a,1.2,0.3);
      for(const o of live()){ const dx=o.x-H.x, dz=o.z-H.z; const along=dx*ax+dz*az, side=Math.abs(-dx*az+dz*ax); if(along>0.3&&along<5.2&&side<1.3+(o.r||0.5)) X.damageEnemy(o,d,ax,az,3,false,'skill'); } } }
  function onKill(e,src){ if(r('glean')){ gleam.push(8); while(gleam.length>v('glean')) gleam.shift(); }
    if(r('sawbones')&&sigCd>0) sigCd=Math.max(0,sigCd-1);
    if(r('bene')&&e.elite){ H.hp=Math.min(H.maxHp,H.hp+H.maxHp*v('bene')/100); X.dmgNum(H.x,2.6,H.z,'BENEDICTION','rune'); } }
  function onDodge(){ if(r('hallow')){ hallow={x:H.x,z:H.z,t:3}; } }
  function onPerfect(){ if(r('quench')){ quenchT=2; X.clearSlow(); X.dmgNum(H.x,2.9,H.z,'QUENCHED','rune'); }
    if(r('watch')&&watchCd<=0){ watchCd=10; X.burst(H.x,1.4,H.z,0xf2d27a,lightR(),0.35); for(const o of live()){ if(o!==X.boss()&&inLight(o)){ o.st='hurt'; o.t=0.9; if(o.tele) o.tele.g.visible=false; } } X.dmgNum(H.x,3.1,H.z,'NIGHT WATCH','rune'); } }
  function onExplode(x,z,echo,mul){ if(echo) return; const sb=v('burn'); if(sb){ for(const o of live()){ if(Math.hypot(o.x-x,o.z-z)<2.8*bombRad()+(o.r||0.5)) X.ignite(o,X.baseDmg()*0.12,sb); } }
    const lo=v('lode'); if(lo){ for(let k=0;k<lo;k++){ const a=k/lo*Math.PI*2+0.4; q.push({t:0.22+k*0.08,x:x+Math.cos(a)*1.6,z:z+Math.sin(a)*1.6}); } } }
  let q=[];
  function potion(amount){ // returns the instant part; Slow Draught spreads it over 4 s
    const a=amount*potMul(); if(r('draught')){ hot+=a*(1+v('draught')/100); hotRate=hot/4; return 0; } return a; }
  function saveLethal(){ if(!r('straw')||strawUsed) return false; strawUsed=true; H.hp=1; H.strawT=1.5; X.burst(H.x,0.8,H.z,0xd89a62,3,0.4); X.addShake(0.6); for(const o of live()){ const d=Math.hypot(o.x-H.x,o.z-H.z); if(d<3.2) X.damageEnemy(o,X.baseDmg()*1.2,(o.x-H.x)/(d||1),(o.z-H.z)/(d||1),10,false,'skill'); } X.toast('LAST STRAW',1.6); return true; }
  function floorStart(){ strawUsed=false; }
  // ---------- signature (held attack) ----------
  const sigId=()=>hero()==='f'?'harrowing':'cut';
  const hasSig=()=>r(sigId())>0;
  function sim(dt,held,canAct){ t+=dt; if(sigCd>0) sigCd-=dt; if(quenchT>0) quenchT-=dt; if(watchCd>0) watchCd-=dt; for(let i=gleam.length-1;i>=0;i--){ gleam[i]-=dt; if(gleam[i]<=0) gleam.splice(i,1); }
    if(H.strawT>0){ H.strawT-=dt; H.iframe=Math.max(H.iframe,0.05); }
    if(hot>0){ const h=Math.min(hot,hotRate*dt); hot-=h; H.hp=Math.min(H.maxHp,H.hp+h); }
    if(hallow){ hallow.t-=dt; if(Math.hypot(H.x-hallow.x,H.z-hallow.z)<2.6) H.hp=Math.min(H.maxHp,H.hp+H.maxHp*0.015*dt); if(hallow.t<=0) hallow=null; }
    if(r('burnc')){ bombT+=dt; if(bombT>=25){ bombT=0; if(H.bombs<H.bombMax){ H.bombs++; X.dmgNum(H.x,2.4,H.z,'+1 BOMB','rune'); } } }
    if(r('even')&&!X.inSafe()){ const fight=live().some(o=>o.awake&&Math.hypot(o.x-H.x,o.z-H.z)<12); if(fight) combatT+=dt; if(combatT>=60){ combatT=0; hot+=H.maxHp*0.2; hotRate=hot/6; X.clearSlow(); X.burst(H.x,1.6,H.z,0x6fd6c4,2.4,0.6); X.dmgNum(H.x,3,H.z,'EVENSONG','rune'); } }
    for(let i=q.length-1;i>=0;i--){ q[i].t-=dt; if(q[i].t<=0){ const b=q[i]; q.splice(i,1); X.explode(b.x,b.z,0.25,true); } }
    // glaive in flight
    if(glaive){ const g=glaive; g.t+=dt; const out=g.t<g.T/2; const u=out?g.t/(g.T/2):1-(g.t-g.T/2)/(g.T/2); const px=g.x0+g.ax*g.L*u, pz=g.z0+g.az*g.L*u; if(!out){ g.x0=H.x; g.z0=H.z; } if(out!==g.out){ g.out=out; g.hit=new Set(); }
      for(const o of live()){ if(g.hit.has(o)) continue; if(Math.hypot(o.x-px,o.z-pz)<g.w+(o.r||0.5)){ g.hit.add(o); X.damageEnemy(o,g.dmg,g.ax,g.az,3,false,'skill'); } }
      g.px=px; g.pz=pz; if(g.t>=g.T) glaive=null; }
    // hold-to-charge
    if(!hasSig()||sigCd>0||!canAct){ if(charging&&!held) charging=false; if(!held) holdT=0; if(!hasSig()||sigCd>0){ charging=false; } return; }
    if(held){ holdT+=dt; if(holdT>=0.45&&!charging){ charging=true; X.Audio.play('ui'); } }
    else { if(charging){ fireSig(); } charging=false; holdT=0; } }
  function fireSig(){ const base=X.baseDmg()*meleeMul(); sigCd=6; X.addShake(0.4);
    if(sigId()==='cut'){ X.burst(H.x,0.6,H.z,0xfff0c0,2.0,0.16); X.burst(H.x,0.9,H.z,0xc9ced4,1.5,0.2); X.Audio.play('heavy'); for(const o of live()){ const d=Math.hypot(o.x-H.x,o.z-H.z); if(d<3+(o.r||0.5)) X.damageEnemy(o,base*2.2,(o.x-H.x)/(d||1),(o.z-H.z)/(d||1),8,false,'skill'); } X.dmgNum(H.x,3,H.z,'A CUT ABOVE','crit'); }
    else { const moon=r('moon')&&gleamN()>=5; if(moon) gleam=[]; X.aim(); glaive={x0:H.x,z0:H.z,ax:H.aimX,az:H.aimZ,L:7,T:0.9,t:0,out:true,hit:new Set(),w:moon?1.6:0.8,dmg:base*1.8,moon,px:H.x,pz:H.z}; X.Audio.play('throw'); X.dmgNum(H.x,3,H.z,moon?'FULL MOON':'HARROWING','crit'); } }
  function render(){ if(charging){ if(!ring) ring=mkRing(hero()==='f'?0xe0556a:0xfff0c0,0.9,0.05); attach(ring); ring.visible=true; ring.position.set(H.x,0.1,H.z); const s=1+0.12*Math.sin(t*14); ring.scale.set(s,s,s); } else if(ring) ring.visible=false;
    if(hallow){ if(!hring) hring=mkRing(0x6fd6c4,2.6,0.06); attach(hring); hring.visible=true; hring.position.set(hallow.x,0.08,hallow.z); hring.material.opacity=0.4+0.4*Math.min(1,hallow.t); } else if(hring) hring.visible=false;
    if(glaive){ if(!glaive.m){ if(!X._gm){ X._gm=mkRing(0xe0556a,0.5,0.09); } glaive.m=X._gm; } attach(glaive.m); glaive.m.visible=true; glaive.m.position.set(glaive.px,1.0,glaive.pz); glaive.m.rotation.z=t*20; const s=glaive.moon?2:1; glaive.m.scale.set(s,s,s); } else if(X._gm) X._gm.visible=false; }
  // ---------- points ----------
  function earn(n,why){ H.sp=(H.sp|0)+n; X.dmgNum(H.x,3.2,H.z,'+'+n+' SKILL POINT','rune'); }
  function learn(id){ const n=NODE[id]; if(!n||n.hero!==hero()) return 'none'; const s=sk(); const k=s[id]||0; if(k>=n.max) return 'max'; const br=TREES[hero()].branches.find(b=>b.id===n.br); if(!reqOk(br,n,s,false)) return 'locked'; const p=PTS[n.tier], g=p*GOLD[n.tier]; if((H.sp|0)<p) return 'nopts'; if(H.gold<g) return 'poor'; H.sp-=p; H.gold-=g; s[id]=k+1; X.Audio.play('levelup'); X.changed(); return 'ok'; }
  function refund(id){ const n=NODE[id]; if(!n||n.hero!==hero()) return 'none'; const s=sk(); const k=s[id]||0; if(!k) return 'empty'; const p=PTS[n.tier], fee=p*RESPEC; const br=TREES[hero()].branches.find(b=>b.id===n.br);
    const test={...s}; test[id]=k-1; if(!test[id]) delete test[id]; for(const m of br.nodes){ if(test[m.id]&&!reqOk(br,m,test,true)) return 'needed'; }
    if(H.gold<fee) return 'poor';
    H.gold-=fee; H.sp=(H.sp|0)+p; if(test[id]) s[id]=test[id]; else delete s[id]; X.Audio.play('ui'); X.changed(); return 'ok'; }
  // ---------- UI (Hero sheet › SKILLS) ----------
  let root=null, cur={b:0,i:0}, msg='';
  const LAY=[[0,1],[2,3],[4],[5]];
  function nodeState(br,n,s){ const k=s[n.id]||0; return {k,ok:reqOk(br,n,s,false)}; }
  function html(){ const P=innerHeight<=520||innerWidth<=900; const T=TREES[hero()], s=sk(); const pts=H.sp|0;
    const cols=T.branches.map((br,bi)=>{ const sp=spentBr(br,s);
      const cell=(n,ni)=>{ const st=nodeState(br,n,s); const key=n.tier==='key', cap=n.tier==='cap'; const cls=['nd9']; if(key) cls.push('key'); if(cap) cls.push('cap'); if(st.k>0) cls.push('on'); if(st.k>=n.max) cls.push('max'); if(!st.ok&&!st.k) cls.push('lk'); else if(!st.k) cls.push('av'); if(cur.b===bi&&cur.i===ni) cls.push('sel');
        const pips=Array.from({length:n.max},(_,i)=>'<span class="pip'+(i<st.k?' f':'')+'"></span>').join('');
        const tag=key?'<div class="tag9">'+(n.id==='cut'||n.id==='harrowing'?'SIGNATURE':'KEYSTONE')+'</div>':cap?'<div class="tag9">CAPSTONE</div>':'';
        return '<div class="cell9 '+(key?'key-wrap':cap?'cap-wrap':'')+'" data-key="SkSel'+bi+'_'+ni+'"><div class="'+cls.join(' ')+'">'+ico(n.icon)+'</div><div class="pips9">'+pips+'</div><div class="nm9'+(st.k?' on':'')+'">'+esc(n.name)+'</div>'+tag+'</div>'; };
      const N=br.nodes; const lk=on=>'<div class="lnk'+(on?' on':'')+'"></div>';
      return '<div class="br9 panel9" style="--bc:'+br.col+'"><div class="hd">'+br.name+'</div><div class="sb">'+br.sub+'</div><div class="spent">'+sp+' / 19 PTS</div><div class="row9">'+cell(N[0],0)+cell(N[1],1)+'</div>'+lk(sp>=1)+'<div class="row9">'+cell(N[2],2)+cell(N[3],3)+'</div>'+lk(sp>=9)+cell(N[4],4)+lk((s[N[4].id]||0)>0&&sp>=13)+cell(N[5],5)+'</div>'; }).join('');
    const br=T.branches[cur.b], n=br.nodes[cur.i], sp=spentBr(br,s), st=nodeState(br,n,s), k=st.k;
    const p=PTS[n.tier], g=p*GOLD[n.tier]; const hasV=n.v&&n.v.length;
    const type=n.tier==='key'?(n.id==='cut'||n.id==='harrowing'?'SIGNATURE · HOLD ATTACK':'KEYSTONE'):n.tier==='cap'?'CAPSTONE':'PASSIVE · RANK '+k+' / '+n.max;
    const nowTxt=k>0?(hasV?fillv(n.txt,n.v[k-1]):n.txt):'Not learned yet.'; const nextTxt=k<n.max?(hasV?fillv(n.txt,n.v[k]):n.txt):null;
    const need=n.tier==='t1'?null:[NEED[n.tier],sp];
    const can=st.ok&&k<n.max&&pts>=p&&H.gold>=g; const kb=P?'':'<span class="k">ENTER</span> ';
    const earned=pts+spentAll(hero(),s), spent=spentAll(hero(),s);
    const det='<div class="g9-det panel9" style="--bc:'+br.col+'"><div class="det-h"><div class="det-ic">'+ico(n.icon)+'</div><div><div class="det-n">'+esc(n.name)+'</div><div class="det-t">'+type+'</div></div></div>'+
      (hasV||k?'<div class="det-r">RANK <b>'+k+' / '+n.max+'</b></div>':'<div class="det-r"></div>')+
      (k>0&&hasV?'<div class="det-box"><small>NOW</small>'+nowTxt+'</div>':'')+
      (nextTxt?'<div class="det-box nx"><small>'+(hasV?'NEXT RANK':'EFFECT')+'</small>'+nextTxt+'</div>':'<div class="det-box"><small>MAXED</small>'+nowTxt+'</div>')+
      (need?'<div class="det-req">REQUIRES '+need[0]+' PTS IN '+br.name+(n.tier==='cap'?' + '+esc(br.nodes[4].name.toUpperCase()):'')+' <span class="'+(st.ok?'ok':'no')+'">'+(st.ok?'✓':'')+' ('+need[1]+'/'+need[0]+')</span></div>':'')+
      (k<n.max?'<div class="det-cost"><span class="'+(pts<p?'bad':'')+'">COST <b>'+p+' PT</b></span><span class="'+(H.gold<g?'bad':'')+'"><b>'+g+' G</b></span></div>':'')+
      (P?'':'<div class="det-box bld"><small>YOUR BUILD</small><em>'+earned+'</em> points earned, <em>'+spent+'</em> spent, <em>'+pts+'</em> left<div class="bar9"><i style="width:'+Math.round(100*spent/57)+'%"></i></div><div class="s">Full tree: 57 points, 5,010 G. Refund: '+RESPEC+' G per point.</div></div>')+
      '<div class="ub9'+(can?'':' dim')+'" data-key="SkLearn">'+kb+'LEARN'+(P?'':' <span class="k">Ⓐ</span>')+'</div>'+
      '<div class="ub9 sm'+(k?'':' dim')+'" data-key="SkRefund">REFUND · '+(p*RESPEC)+' G'+(P?'':' <span class="k">X</span>')+'</div>'+(msg?'<div class="det-msg">'+msg+'</div>':'')+'</div>';
    const res='<span class="pt"><span>SKILL POINTS</span><b id="sk-pts">'+pts+'</b></span><span><span>GOLD</span><b id="sk-gold">'+(H.gold|0)+'</b></span>';
    const tabs='<div class="g9-tabs"><div class="g9-tab" data-key="HsStats"><span class="pad">LB</span>STATS</div><div class="g9-tab on" data-key="HsSkills">SKILLS</div><div class="g9-tab" data-key="HsRunes">RUNES<span class="pad">RB</span></div></div>';
    const top='<div class="g9-top"><div class="g9-title">HERO SHEET</div>'+tabs+'<div class="g9-res">'+res+'</div><div class="ub9 sm g9-x" data-key="Escape">'+(P?'✕':'BACK <span class="k">ESC</span>')+'</div></div><div class="g9-rule"></div>';
    const foot=P?'<span><b>TAP</b> a node · <b>LEARN</b> spends points + gold · <b>REFUND</b> '+RESPEC+' G per point</span><span><b>HOLD</b> attack for the signature</span>':
      '<span><span class="k">↑↓←→</span> move <span class="k">ENTER</span> learn <span class="k">X</span> refund <span class="k">TAB</span> next tab</span><span><span class="pd">D-pad</span> move <span class="pd">A</span> learn <span class="pd">X</span> refund <span class="pd">LB</span><span class="pd">RB</span> tabs <span class="pd">B</span> back</span><span>Refund: <b>'+RESPEC+' G</b> per point</span>';
    return {cls:(P?'p':'d')+' sk',h:top+'<div class="g9-body">'+'<div class="g9-tree">'+cols+'</div>'+det+'</div><div class="g9-foot">'+foot+'</div>'}; }
  function draw(){ if(!root) return; const o=html(); root.className=o.cls+' show'; root.innerHTML=o.h; }
  function openUI(){ root=document.getElementById('runes'); msg=''; draw(); }
  function closeUI(){ if(root){ root.className=''; root.innerHTML=''; } }
  const SAY={nopts:'Not enough skill points.',poor:'Not enough gold.',max:'Already maxed.',locked:'Spend more points in this branch first.',empty:'Nothing to refund.',needed:'Other learned nodes depend on this one.',none:''};
  function selNode(){ return TREES[hero()].branches[cur.b].nodes[cur.i]; }
  function key(c){ msg='';
    if(c==='Escape'||c==='Pad1'||c==='KeyL'||c==='Pad8') return 'close';
    if(c==='HsStats') return 'stats'; if(c==='HsRunes') return 'runes'; if(c==='HsSkills') return true;
    if(c==='Tab'||c==='Pad5') return 'next'; if(c==='Pad4'||c==='KeyQ') return 'prev';
    let m; if((m=/^SkSel(\d)_(\d)$/.exec(c))){ const b=+m[1], i=+m[2]; if(cur.b===b&&cur.i===i){ const rr=learn(selNode().id); msg=rr==='ok'?selNode().name+' learned.':SAY[rr]||''; } else cur={b,i}; draw(); return true; }
    if(c==='SkLearn'||c==='Enter'||c==='Pad0'||c==='Space'){ const rr=learn(selNode().id); msg=rr==='ok'?selNode().name+' learned.':SAY[rr]||''; draw(); return true; }
    if(c==='SkRefund'||c==='Backspace'||c==='KeyX'||c==='Pad2'||c==='Delete'){ const rr=refund(selNode().id); msg=rr==='ok'?'Refunded 1 rank of '+selNode().name+'.':SAY[rr]||''; draw(); return true; }
    const L=c==='ArrowLeft'||c==='KeyA'||c==='Pad14', Rt=c==='ArrowRight'||c==='KeyD'||c==='Pad15', U=c==='ArrowUp'||c==='KeyW'||c==='Pad12', D=c==='ArrowDown'||c==='KeyS'||c==='Pad13';
    if(L||Rt||U||D){ let row=LAY.findIndex(rw=>rw.includes(cur.i)), col=LAY[row].indexOf(cur.i);
      if(U&&row>0){ row--; col=Math.min(col,LAY[row].length-1); cur.i=LAY[row][col]; }
      else if(D&&row<3){ row++; col=Math.min(col,LAY[row].length-1); cur.i=LAY[row][col]; }
      else if(L){ if(col>0) cur.i=LAY[row][col-1]; else if(cur.b>0){ cur.b--; cur.i=LAY[row][LAY[row].length-1]; } }
      else if(Rt){ if(col<LAY[row].length-1) cur.i=LAY[row][col+1]; else if(cur.b<2){ cur.b++; cur.i=LAY[row][0]; } }
      draw(); return true; }
    return false; }
  return { reset, floorStart, sim, render, meleeMul, atkSpdMul, reachMul, bombMul, bombRad, armor, potMul, hpMul, rollCdMul, iExtra, pdExtra, petMul, lightMul, hurtMul, forceCrit, dmgMul, enemySlow, onHit, onSwing, onKill, onDodge, onPerfect, onExplode, potion, saveLethal, earn, learn, refund, openUI, closeUI, draw, key,
    charging:()=>charging, sigReady:()=>hasSig()&&sigCd<=0, cur:()=>cur, setCur:(b,i)=>{ cur={b,i}; draw(); }, info:()=>({holdT,charging,sigCd,quenchT,gleam:gleam.length,watchCd,hallow:!!hallow,hot,combatT,strawUsed,glaive:!!glaive,q:q.length,light:lightR()}), _set:(o)=>{ if('combatT' in o) combatT=o.combatT; if('sigCd' in o) sigCd=o.sigCd; if('bombT' in o) bombT=o.bombT; } };
}
