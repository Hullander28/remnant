// GD-10 WEAPON RUNES: ten runes socketed into the weapon (open at weapon Lv 1/4/8), ranks 1-5, Hero sheet RUNES tab.
import * as THREE from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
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

// ---------- rune data ----------
const R=(id,name,type,col,icon,txt,a,b,mean,unit)=>({id,name,type,col,icon,txt,a,b,mean,unit:unit||'%'});
export const RUNES=[
 R('reprise','Reprise','STRIKE','#e8c060','cut','Every 3rd hit echoes once more for {v}% of its damage.',30,60,'to take up again; a musical repeat'),
 R('gravamen','Gravamen','CONTROL','#a98aff','pull','The combo finisher drags enemies {v} tiles toward you.',1.5,3,'the core of a grievance; also gravity',''),
 R('severance','Severance','STRIKE','#e8c060','spin','+{v}% damage to bleeding, burning or slowed enemies.',15,35,'cutting ties, and the pay that ends them'),
 R('quorum','Quorum','STRIKE','#e8c060','triple','A swing that hits 3+ enemies deals +{v}% damage and heals 1% max HP.',20,40,'the number needed to act'),
 R('tenebrae','Tenebrae','DARK','#8a7acb','candle','Each kill within 4 s snuffs a candle. At 5, a dark nova: {v}% damage, radius 4.',150,250,'candles put out one by one'),
 R('lien','Lien','MARK','#7fd0ff','chain','Your first hit marks a foe for 6 s. Damage to it splashes {v}% to foes within 3 tiles.',20,40,'a claim held until a debt is paid'),
 R('reprieve','Reprieve','FLOW','#7fe0b0','roll','A perfect dodge makes your next attack within 2 s deal +{v}% and refunds 25% of the roll cooldown.',30,60,'a stay of execution'),
 R('kindling','Kindling','FIRE','#ff8a3a','flame','{v}% chance to ignite. Burning foes spread fire to neighbours.',8,20,'small fuel; little ones'),
 R('carillon','Carillon','BOMB','#ffb050','bell','Bombs ring: a second blast follows 0.7 s later for {v}% damage.',40,70,'a bell tower playing many bells'),
 R('windfall','Windfall','ECONOMY','#e0b04a','coin','+{v}% gold. Powered elites drop 1 extra Rune Shard.',6,14,'fruit blown down; unexpected fortune')
];
export const RUNE_IDS=RUNES.map(r=>r.id);
export const RUNE_BY=Object.fromEntries(RUNES.map(r=>[r.id,r]));
export const RCOST=[null,[40,3],[90,6],[170,10],[300,16]];
export const rv=(id,k)=>{ const r=RUNE_BY[id]; return r.a+(r.b-r.a)*(clamp(k,1,5)-1)/4; };
export const rvs=(id,k)=>(Math.round(rv(id,k)*10)/10).toString().replace(/\.0$/,'');
export const sockOpen=wl=>wl>=8?3:wl>=4?2:1;
export const SOCK_LV=[1,4,8];
export function cleanRunes(o){ const out={own:{},sock:[null,null,null],boss:{}}; if(!o||typeof o!=='object') return out;
  if(o.own&&typeof o.own==='object') for(const id of RUNE_IDS){ const v=o.own[id]; if(isFinite(v)&&v>=1) out.own[id]=clamp(v|0,1,5); }
  if(Array.isArray(o.sock)) for(let i=0;i<3;i++){ const id=o.sock[i]; if(typeof id==='string'&&out.own[id]&&!out.sock.includes(id)) out.sock[i]=id; }
  if(o.boss&&typeof o.boss==='object') for(const k in o.boss){ const n=k|0; if(n>=1&&n<=999) out.boss[n]=1; }
  return out; }
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const fill=(txt,v)=>txt.replace('{v}','<em>'+v+'</em>');
function hexsvg(){ return '<svg class="hx" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 1.8l9 5.1v10.2L12 22.2 3 17.1V6.9z"/><path d="M12 4.6l6.6 3.8v7.2L12 19.4 5.4 15.6V8.4z" stroke-width=".7" opacity=".6"/></svg>'; }

// ---------- gameplay + UI ----------
export function createRunes(X){
  const H=X.H;
  let q=[];          // delayed effects (echo hits, bell blasts)
  let hitN=0, candles=0, lastKill=-99, reprT=0, lien=null, lienT=0, burnVis=0, t=0;
  let ring=null;
  const st=()=>{ if(!H.runes) H.runes=cleanRunes(null); return H.runes; };
  const open=()=>sockOpen((H.weapon&&H.weapon.lvl)||1);
  function rank(id){ const s=st(); const n=open(); for(let i=0;i<n;i++) if(s.sock[i]===id) return s.own[id]||0; return 0; }
  function reset(){ q=[]; hitN=0; candles=0; lastKill=-99; reprT=0; lien=null; lienT=0; if(ring){ ring.visible=false; } }
  function ensureRing(){ if(ring&&ring.parent===X.scene()) return; if(!ring){ ring=new THREE.Mesh(new THREE.TorusGeometry(0.75,0.05,4,32),new THREE.MeshBasicMaterial({color:new THREE.Color(0x7fd0ff).multiplyScalar(2),transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); ring.rotation.x=Math.PI/2; ring.userData.keep=true; ring.geometry.userData.keep=true; ring.material.userData.keep=true; } X.scene().add(ring); ring.visible=false; }
  const live=()=>X.enemies().filter(e=>!e.dead).concat(X.boss()&&!X.boss().dead&&X.boss().active?[X.boss()]:[]);
  // multiplier for a whole swing (called before damage is dealt)
  function swingMul(c,targets){ let m=1; const qr=rank('quorum'); if(qr&&targets>=3){ m*=1+rv('quorum',qr)/100; H.hp=Math.min(H.maxHp,H.hp+H.maxHp*0.01); X.dmgNum(H.x,2.6,H.z,'QUORUM','rune'); }
    const rp=rank('reprieve'); if(rp&&reprT>0){ m*=1+rv('reprieve',rp)/100; reprT=0; X.dmgNum(H.x,2.8,H.z,'REPRIEVE','rune'); } return m; }
  // per enemy hit by a melee swing
  function onHit(e,amt,c,base){ if(!e) return;
    const re=rank('reprise'); if(re){ hitN++; if(hitN%3===0) q.push({k:'echo',t:0.14,e,amt:amt*rv('reprise',re)/100}); }
    const li=rank('lien'); if(li&&!e.dead&&(!lien||lien.dead||lienT<=0)){ lien=e; lienT=6; }
    const ki=rank('kindling'); if(ki&&!e.dead&&Math.random()<rv('kindling',ki)/100) ignite(e,base*0.15,3,0);
    const gr=rank('gravamen'); if(gr&&c===2&&!e.dead&&e!==X.boss()) pull(e,rv('gravamen',gr)*(e.type==='brute'?0.5:1)); }
  function ignite(e,dps,dur,gen){ if(e.dead) return; const was=e.burnT>0; e.burnT=Math.max(e.burnT||0,dur); e.burnDps=Math.max(e.burnDps||0,dps); e.burnGen=was?Math.min(e.burnGen|0,gen):gen; if(e.burnTick===undefined||!was) e.burnTick=0.5; e.burnSp=1; if(!was) X.burst(e.x,1.0,e.z,0xff7a20,0.7,0.22); }
  function pull(e,dist){ const dx=H.x-e.x, dz=H.z-e.z, d=Math.hypot(dx,dz)||1; const go=Math.min(dist,Math.max(0,d-1.1)); const ux=dx/d, uz=dz/d; let moved=0; while(moved+0.2<=go){ const nx=e.x+ux*0.2, nz=e.z+uz*0.2; if(!X.cellFree(nx,nz)) break; e.x=nx; e.z=nz; moved+=0.2; } if(moved>0){ e.px=e.x; e.pz=e.z; e.vx=0; e.vz=0; } }
  // damage multiplier inside damageEnemy for hero sources
  const HERO_SRC=new Set(['hit','combo2','bomb','echo','nova','lien','dot']);
  function dmgMul(e,src){ if(!HERO_SRC.has(src)) return 1; const sv=rank('severance'); if(sv&&(e.bleed>0||e.burnT>0||e.slowT>0||e.chillT>0)) return 1+rv('severance',sv)/100; return 1; }
  function afterDmg(e,amt,src){ if(src==='lien'||src==='trap'||!HERO_SRC.has(src)) return; const li=rank('lien'); if(!li||e!==lien||lienT<=0) return; const sp=amt*rv('lien',li)/100; if(sp<0.5) return; for(const o of live()){ if(o===e) continue; if(Math.hypot(o.x-e.x,o.z-e.z)<3+(o.r||0.5)) X.damageEnemy(o,sp,0,0,0,false,'lien'); } }
  function onKill(e,src){ const tb=src==="nova"?0:rank("tenebrae"); if(tb){ const now=t; candles=(now-lastKill<=4)?candles+1:1; lastKill=now; if(candles>=5){ candles=0; nova(rv('tenebrae',tb)/100); } else X.dmgNum(H.x,3.0,H.z,'CANDLE '+candles+' / 5','rune'); }
    if(e===lien) lien=null; }
  function nova(mul){ const dmg=X.baseDmg()*mul; X.burst(H.x,0.8,H.z,0x6a4ad8,4,0.45); X.burst(H.x,1.2,H.z,0x2a1440,3,0.35); X.addShake(0.4); X.Audio.play('heavy'); X.dmgNum(H.x,3.2,H.z,'TENEBRAE','crit');
    for(const o of live()){ const d=Math.hypot(o.x-H.x,o.z-H.z); if(d<4+(o.r||0.5)) X.damageEnemy(o,dmg,(o.x-H.x)/(d||1),(o.z-H.z)/(d||1),6,false,'nova'); } }
  function onPerfect(){ const rp=rank('reprieve'); if(!rp) return; reprT=2; H.dodgeCD*=0.75; }
  function onExplode(x,z,echo){ const ca=rank('carillon'); if(ca&&!echo) q.push({k:'bell',t:0.7,x,z,mul:rv('carillon',ca)/100}); }
  const goldMul=()=>{ const w=rank('windfall'); return w?1+rv('windfall',w)/100:1; };
  const shardBonus=()=>rank('windfall')?1:0;
  function tick(dt){ t+=dt; if(reprT>0) reprT-=dt; if(lienT>0){ lienT-=dt; if(lienT<=0||(lien&&lien.dead)) lien=null; }
    for(let i=q.length-1;i>=0;i--){ const it=q[i]; it.t-=dt; if(it.t>0) continue; q.splice(i,1);
      if(it.k==='echo'){ if(!it.e.dead){ X.burst(it.e.x,1.1,it.e.z,0xffe090,0.55,0.16); X.damageEnemy(it.e,it.amt,0,0,0,false,'echo'); } }
      else if(it.k==='bell'){ X.explode(it.x,it.z,it.mul,true); } }
    // burning (Kindling)
    burnVis-=dt; let shown=0;
    for(const e of live()){ if(!(e.burnT>0)) continue; e.burnT-=dt; e.burnTick-=dt; if(e.burnTick<=0){ e.burnTick=0.5; X.damageEnemy(e,e.burnDps*0.5,0,0,0,false,'dot'); if(e.dead) continue; if(burnVis<=0&&shown<4){ shown++; X.burst(e.x,1.0+Math.random()*0.4,e.z,0xff7a20,0.45,0.2); } }
      e.burnSp-=dt; if(e.burnSp<=0){ e.burnSp=1; if((e.burnGen|0)<3){ let best=null,bd=1.9; for(const o of live()){ if(o===e||o.burnT>0||o===X.boss()) continue; const d=Math.hypot(o.x-e.x,o.z-e.z); if(d<bd){ bd=d; best=o; } } if(best) ignite(best,e.burnDps,2.5,(e.burnGen|0)+1); } }
      if(e.burnT<=0){ e.burnT=0; e.burnDps=0; } }
    if(burnVis<=0) burnVis=0.4; }
  function render(){ if(lien&&!lien.dead&&lienT>0&&rank('lien')){ ensureRing(); ring.visible=true; ring.position.set(lien.x,0.08,lien.z); const s=(lien.r||0.5)*1.6+0.12*Math.sin(t*6); ring.scale.set(s,s,s); ring.material.opacity=0.55+0.3*Math.min(1,lienT); } else if(ring) ring.visible=false; }
  // ---------- rewards ----------
  function grant(id,why){ const s=st(); if(!id||!RUNE_BY[id]) return; if(s.own[id]){ H.shards=(H.shards|0)+5; X.toast('DUPLICATE RUNE · '+RUNE_BY[id].name.toUpperCase()+' BECOMES 5 RUNE SHARDS',2.6); X.dmgNum(H.x,2.4,H.z,'+5 RUNE SHARDS','mat m-shard'); return 'dup'; }
    s.own[id]=1; const n=open(); let put=-1; for(let i=0;i<n;i++) if(!s.sock[i]){ s.sock[i]=id; put=i; break; }
    X.toast('RUNE FOUND · '+RUNE_BY[id].name.toUpperCase()+(put>=0?' · SOCKETED':'')+' · HERO SHEET (L) › RUNES',3.2); X.dmgNum(H.x,2.8,H.z,'RUNE: '+RUNE_BY[id].name.toUpperCase(),'crit'); X.burst(H.x,1.2,H.z,0xb48cff,1.2,0.4); X.Audio.play('levelup'); return 'new'; }
  function pickNew(rnd){ const s=st(); const un=RUNE_IDS.filter(id=>!s.own[id]); const pool=un.length?un:RUNE_IDS; return pool[Math.floor(rnd()*pool.length)%pool.length]; }
  function bossReward(depth,rnd){ const s=st(); if(depth<2||s.boss[depth]) return null; s.boss[depth]=1; return grant(pickNew(rnd||Math.random),'boss'); }
  function eliteReward(e){ const ch=e.pw&&e.pw.length>1?0.12:0.06; if(Math.random()<ch) return grant(pickNew(Math.random),'elite'); return null; }
  function eventReward(){ return grant(pickNew(Math.random),'event'); }
  // ---------- economy actions ----------
  function rankUp(id){ const s=st(); const k=s.own[id]; if(!k) return 'none'; if(k>=5) return 'max'; const [g,sh]=RCOST[k]; if(H.gold<g||(H.shards|0)<sh) return 'poor'; H.gold-=g; H.shards-=sh; s.own[id]=k+1; X.Audio.play('levelup'); return 'ok'; }
  function socket(id,slot){ const s=st(); if(!s.own[id]) return 'none'; const n=open(); if(slot===undefined){ if(s.sock.includes(id)&&s.sock.indexOf(id)<n) return 'already'; slot=-1; for(let i=0;i<n;i++) if(!s.sock[i]){ slot=i; break; } if(slot<0) return 'full'; }
    if(slot>=n) return 'locked'; const cur=s.sock[slot]; if(cur===id) return 'already'; if(cur){ const fee=15*(s.own[cur]||1); if(H.gold<fee) return 'poor'; H.gold-=fee; }
    const old=s.sock.indexOf(id); if(old>=0) s.sock[old]=null; s.sock[slot]=id; X.Audio.play('ui'); return 'ok'; }
  function unsocket(slot){ const s=st(); const id=s.sock[slot]; if(!id) return 'empty'; const fee=15*(s.own[id]||1); if(H.gold<fee) return 'poor'; H.gold-=fee; s.sock[slot]=null; X.Audio.play('ui'); return 'ok'; }

  // ---------- UI (Hero sheet › RUNES) ----------
  let root=null, sel={z:'g',i:0}, msg='';
  function selId(){ const s=st(); return sel.z==='g'?RUNE_IDS[sel.i]:s.sock[sel.i]; }
  function sawArt(){ const cx=60,cy=54,R1=46,R0=39,n=20; let d=''; for(let i=0;i<n;i++){ const a0=(i/n)*Math.PI*2, a1=a0+Math.PI*2/n*.55, a2=a0+Math.PI*2/n; const p=(a,r)=>(cx+Math.cos(a)*r).toFixed(1)+' '+(cy+Math.sin(a)*r).toFixed(1); d+=(i?'L':'M')+p(a0,R0)+'L'+p(a0+0.02,R1)+'L'+p(a1,R0)+'L'+p(a2,R0); } d+='Z';
    return '<svg class="big" viewBox="0 0 120 330" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="rgp" x1="0" x2="1"><stop offset="0" stop-color="#2a2623"/><stop offset=".35" stop-color="#8a8f96"/><stop offset=".6" stop-color="#4a4d52"/><stop offset="1" stop-color="#1c1a19"/></linearGradient><radialGradient id="rgs" cx=".4" cy=".35"><stop offset="0" stop-color="#d8dce0"/><stop offset=".7" stop-color="#7a7f86"/><stop offset="1" stop-color="#34373b"/></radialGradient></defs>'+
    '<rect x="52" y="96" width="16" height="226" rx="8" fill="url(#rgp)" stroke="#0a0807" stroke-width="1.5"/><path d="M52 120h16M52 190h16M52 260h16" stroke="#6e5232" stroke-width="3"/><rect x="50" y="300" width="20" height="26" rx="6" fill="#4a2a1a" stroke="#0a0807"/>'+
    '<path d="'+d+'" fill="url(#rgs)" stroke="#0a0807" stroke-width="1.5"/><circle cx="60" cy="54" r="28" fill="none" stroke="#2a2d31" stroke-width="3"/><circle cx="60" cy="54" r="14" fill="#7a1418" stroke="#0a0807" stroke-width="2"/><circle cx="60" cy="54" r="5" fill="#d8a83a" stroke="#0a0807"/></svg>'; }
  function html(){ const s=st(), P=innerHeight<=520||innerWidth<=900; const wl=(H.weapon&&H.weapon.lvl)||1, n=open(); const id=selId(), r=id&&RUNE_BY[id], k=id?s.own[id]||0:0;
    const ys=P?[46,66,86]:[30,56,82];
    const sock=[0,1,2].map(i=>{ const rid=s.sock[i], rr=rid&&RUNE_BY[rid]; const lk=i>=n; const cls=['sock']; if(rr) cls.push('f'); if(lk) cls.push('lk'); if(!rr&&!lk) cls.push('emp'); if(sel.z==='s'&&sel.i===i) cls.push('sel'); if(rr&&lk) cls.push('off');
      const gl=rr?'<span class="gl">'+ico(rr.icon)+'</span>':'';
      const lbl=rr?'<span class="lbl"><b>'+rr.name+'</b>'+(lk?'NEEDS WEAPON LV '+SOCK_LV[i]:'RANK '+s.own[rid])+'</span>':lk?'<span class="lbl"><b>LOCKED</b>WEAPON LV '+SOCK_LV[i]+'</span>':'<span class="lbl"><b>EMPTY</b>'+(P?'TAP A RUNE':'PICK A RUNE')+'</span>';
      return '<div class="'+cls.join(' ')+'" data-key="RuneSock'+i+'" style="top:'+ys[i]+'%;--rc:'+(rr?rr.col:'#4a3626')+';margin-top:-'+(P?18:31)+'px;left:26%">'+hexsvg()+gl+lbl+'</div>'; }).join('');
    const perks=[[3,'Bleed'],[5,'Wide Spin'],[7,'Fire Edge'],[10,'Chain Shock']].map(([l,t])=>'<span class="'+(wl>=l?'ok':'no')+'">'+(wl>=l?'&#10003;':'&#9675;')+' Lv'+l+' '+t+'</span>').join(' &middot; ');
    const wname=(H.weapon&&H.weapon.name)||'Saw-Pipe';
    const wpn='<div class="g9-wpn panel9"><div class="wpn-n">'+esc(P?wname.replace(/^Trusty /,''):wname)+'</div><div class="wpn-s">LV '+wl+' · '+s.sock.slice(0,n).filter(Boolean).length+' / '+n+' SOCKETS</div><div class="wpn-art"><div style="position:absolute;left:0;top:0;bottom:0;width:'+(P?'52':'48')+'%;display:flex">'+sawArt()+'</div>'+sock+'</div><div class="wpn-info"><b>BUILT-IN WEAPON PERKS</b>'+perks+'<b>SOCKETS OPEN AT</b>Weapon Lv 1 &middot; 4 &middot; 8</div></div>';
    const grid=RUNES.map((rr,i)=>{ const o=s.own[rr.id]; const un=!o; const cls=['rc']; if(un) cls.push('un'); if(sel.z==='g'&&sel.i===i) cls.push('sel'); const si=s.sock.indexOf(rr.id);
      return '<div class="'+cls.join(' ')+'" data-key="RuneSel'+i+'" style="--rc:'+rr.col+'">'+(si>=0?'<span class="eq">'+(si<n?'SOCKETED':'IDLE')+'</span>':'')+'<div class="hxw">'+hexsvg()+'<span class="gl">'+ico(un?'hex':rr.icon)+'</span></div><div class="rn">'+(un?'? ? ?':rr.name)+'</div>'+(un?'<div class="un-t">not found yet</div>':'<div class="rt">'+rr.type+'</div><div class="rk">'+[1,2,3,4,5].map(j=>'<i class="'+(j<=o?'f':'')+'"></i>').join('')+'</div>')+'</div>'; }).join('');
    let det;
    if(!r||!k){ const lockedSock=sel.z==='s'&&sel.i>=n; det='<div class="g9-det panel9"><div class="det-h"><div class="det-ic">'+ico('hex')+'</div><div><div class="det-n">'+(sel.z==='s'?(lockedSock?'Locked socket':'Empty socket'):'Unknown rune')+'</div><div class="det-t">'+(sel.z==='s'?(lockedSock?'OPENS AT WEAPON LV '+SOCK_LV[sel.i]:'PICK A RUNE FROM THE SATCHEL'):'NOT FOUND YET')+'</div></div></div>'+
      '<div class="det-box">'+(sel.z==='s'?(lockedSock?'Level your weapon at the Workbench to open this socket.':'Select a found rune, then press SOCKET (or tap this socket while a rune is selected).'):'Runes come from the first kill of each boss (Floors 2 to 15) and, rarely, from powered elites.')+'</div>'+(msg?'<div class="det-msg">'+msg+'</div>':'')+'</div>'; }
    else { const si=s.sock.indexOf(id), on=si>=0&&si<n; const track=[1,2,3,4,5].map(j=>'<div class="'+(j===k?'c':j===k+1?'n':'')+'">'+rvs(id,j)+r.unit+'<small>R'+j+'</small></div>').join('');
      const c=RCOST[k]; const can=c&&H.gold>=c[0]&&(H.shards|0)>=c[1]; const kb=P?'':'<span class="k">ENTER</span> ';
      const fee=15*k;
      det='<div class="g9-det panel9" style="--bc:'+r.col+';--rc:'+r.col+'"><div class="det-h"><div class="det-ic">'+ico(r.icon)+'</div><div><div class="det-n">'+r.name+'</div><div class="det-t">'+r.type+' RUNE · RANK '+k+' / 5</div></div></div><div class="mean">'+r.name.toLowerCase()+': '+r.mean+'</div>'+
       '<div class="rtrack">'+track+'</div>'+
       '<div class="det-box"><small>NOW · RANK '+k+(on?'':' · NOT SOCKETED')+'</small>'+fill(r.txt,rvs(id,k))+'</div>'+(k<5?'<div class="det-box nx"><small>NEXT · RANK '+(k+1)+'</small>'+fill(r.txt,rvs(id,k+1))+'</div>':'<div class="det-box nx"><small>MAX RANK</small>This rune is fully ranked.</div>')+
       (c?'<div class="det-cost"><span class="'+(H.gold<c[0]?'bad':'')+'">COST <b>'+c[0]+' G</b></span><span class="ss'+((H.shards|0)<c[1]?' bad':'')+'"><b>'+c[1]+' SHARDS</b></span></div>':'')+
       '<div class="btn-row"><div class="ub9'+(can?'':' dim')+'" data-key="RuneUp">'+(on?kb:'')+(k>=5?'MAX RANK':'RANK UP')+(P?'':' <span class="k">R</span>')+'</div></div>'+
       '<div class="btn-row">'+(si>=0?'<div class="ub9 sm'+(H.gold<fee?' dim':'')+'" data-key="RuneUnsock">UNSOCKET · '+fee+' G'+(P?'':' <span class="k">X</span>')+'</div>':'<div class="ub9 sm" data-key="RuneSock">'+(P?'':'<span class="k">ENTER</span> ')+'SOCKET</div>')+'</div>'+(msg?'<div class="det-msg">'+msg+'</div>':'')+'</div>'; }
    const inv='<div class="g9-inv panel9"><div class="inv-h"><span>RUNE SATCHEL</span><i>'+Object.keys(s.own).length+' / 10 FOUND</i></div><div class="rgrid">'+grid+'</div><div class="src"><div><b>BOSS FIRST-CLEAR</b>Floors 2 to 15 each give one rune. Duplicates turn into 5 shards.</div><div><b>POWERED ELITES</b>Drop Rune Shards (2 if double-powered) and rarely a whole rune.</div><div><b>RANK UP</b>Rank 1 to 5 costs 600 G and 35 shards per rune. Swapping costs 15 G x rank.</div></div></div>';
    const res='<span class="sh"><span>RUNE SHARDS</span><b id="rs-shards">'+(H.shards|0)+'</b></span><span><span>GOLD</span><b id="rs-gold">'+(H.gold|0)+'</b></span>';
    const tabs='<div class="g9-tabs"><div class="g9-tab" data-key="HsStats"><span class="pad">LB</span>STATS</div><div class="g9-tab" data-key="HsSkills">SKILLS</div><div class="g9-tab on" data-key="HsRunes">RUNES<span class="pad">RB</span></div></div>';
    const top='<div class="g9-top"><div class="g9-title">HERO SHEET</div>'+tabs+'<div class="g9-res">'+res+'</div><div class="ub9 sm g9-x" data-key="Escape">'+(P?'✕':'BACK <span class="k">ESC</span>')+'</div></div><div class="g9-rule"></div>';
    const foot=P?'<span><b>TAP</b> a rune · <b>TAP</b> a socket to place it · <b>RANK UP</b> costs gold + shards</span><span>Swap fee: <b>15 G</b> x rank</span>':
     '<span><span class="k">↑↓←→</span> move <span class="k">ENTER</span> socket / rank up <span class="k">X</span> unsocket <span class="k">TAB</span> next tab</span><span><span class="pd">D-pad</span> move <span class="pd">A</span> socket / rank up <span class="pd">Y</span> rank up <span class="pd">X</span> unsocket <span class="pd">LB</span><span class="pd">RB</span> tabs <span class="pd">B</span> back</span>';
    return {cls:P?'p':'d',h:top+'<div class="g9-body">'+wpn+inv+det+'</div><div class="g9-foot">'+foot+'</div>'}; }
  function draw(){ if(!root) return; const o=html(); root.className=o.cls+' show'; root.innerHTML=o.h; }
  function openUI(){ if(!root){ root=document.getElementById('runes'); } msg=''; const s=st(); if(sel.z==='g'&&!s.own[RUNE_IDS[sel.i]]){ const f=RUNE_IDS.findIndex(id=>s.own[id]); if(f>=0) sel={z:'g',i:f}; } draw(); }
  function closeUI(){ if(root){ root.className=''; root.innerHTML=''; } }
  const SAY={poor:'Not enough gold or Rune Shards.',max:'Already at rank 5.',none:'You have not found this rune yet.',full:'All open sockets are full. Unsocket one first (X).',locked:'That socket opens at a higher weapon level.',already:'Already socketed.',empty:'That socket is empty.'};
  function primary(){ const s=st(), id=selId(); if(sel.z==='s'&&!id){ msg=sel.i>=open()?SAY.locked:'Pick a rune in the satchel, then SOCKET it.'; return; }
    if(!id||!s.own[id]){ msg=SAY.none; return; } const si=s.sock.indexOf(id); if(si>=0&&si<open()) doRank(); else doSock(); }
  function doRank(){ const id=selId(); if(!id){ msg=SAY.none; return; } const r=rankUp(id); msg=r==='ok'?RUNE_BY[id].name+' is now rank '+st().own[id]+'.':SAY[r]||''; }
  function doSock(slot){ const id=selId(); if(!id){ msg=SAY.none; return; } const r=socket(id,slot); msg=r==='ok'?RUNE_BY[id].name+' socketed.':SAY[r]||''; }
  function doUnsock(){ const s=st(); const slot=sel.z==='s'?sel.i:s.sock.indexOf(selId()); if(slot<0){ msg='That rune is not socketed.'; return; } const id=s.sock[slot]; const r=unsocket(slot); msg=r==='ok'?RUNE_BY[id].name+' returned to the satchel.':SAY[r]||''; }
  // returns 'stats' | 'close' | true (handled) | false
  function key(c){ msg=msg&&false; const s=st();
    if(c==='Escape'||c==='Pad1'||c==='KeyL'||c==='Pad8') return 'close';
    if(c==='Tab'||c==='Pad5'||c==='HsStats') return 'stats';
    if(c==='Pad4'||c==='KeyQ'||c==='HsSkills') return 'skills';
    if(c==='HsRunes') return true;
    let m;
    if((m=/^RuneSel(\d)$/.exec(c))){ const i=+m[1]; if(sel.z==='g'&&sel.i===i) primary(); else { sel={z:'g',i}; msg=''; } draw(); return true; }
    if((m=/^RuneSock(\d)$/.exec(c))){ const i=+m[1]; const gid=sel.z==='g'?RUNE_IDS[sel.i]:null; if(gid&&s.own[gid]&&s.sock[i]!==gid&&i<open()&&s.sock.indexOf(gid)<0){ doSock(i); sel={z:'s',i}; } else if(sel.z==='s'&&sel.i===i) primary(); else { sel={z:'s',i}; msg=''; } draw(); return true; }
    if(c==='RuneUp'||c==='KeyR'||c==='Pad3'){ doRank(); draw(); return true; }
    if(c==='RuneSock'){ doSock(); draw(); return true; }
    if(c==='RuneUnsock'||c==='Backspace'||c==='KeyX'||c==='Pad2'||c==='Delete'){ doUnsock(); draw(); return true; }
    if(c==='Enter'||c==='Pad0'||c==='Space'){ primary(); draw(); return true; }
    const L=c==='ArrowLeft'||c==='KeyA'||c==='Pad14', Rt=c==='ArrowRight'||c==='KeyD'||c==='Pad15', U=c==='ArrowUp'||c==='KeyW'||c==='Pad12', D=c==='ArrowDown'||c==='KeyS'||c==='Pad13';
    if(L||Rt||U||D){ msg='';
      if(sel.z==='s'){ if(U) sel.i=(sel.i+2)%3; else if(D) sel.i=(sel.i+1)%3; else if(Rt) sel={z:'g',i:Math.min(1,sel.i)*5}; }
      else { const col=sel.i%5, row=(sel.i/5)|0; if(L){ if(col===0) sel={z:'s',i:row}; else sel.i--; } if(Rt&&col<4) sel.i++; if(U&&row>0) sel.i-=5; if(D&&row<1) sel.i+=5; }
      draw(); return true; }
    return false; }
  return { ignite, reset, tick, render, swingMul, onHit, dmgMul, afterDmg, onKill, onPerfect, onExplode, goldMul, shardBonus, rank, grant, bossReward, eliteReward, eventReward, rankUp, socket, unsocket, openUI, closeUI, draw, key, sel:()=>sel, setSel:(z,i)=>{ sel={z,i}; draw(); }, info:()=>({candles,reprT,lien:!!lien,lienT,q:q.length}) };
}
