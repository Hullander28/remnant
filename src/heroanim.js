// GD-5 hero attack animation: v1 = the shipped swing, v2 = fuller wind-up, wider arc, overshoot + follow-through, body coil, lunge, squash on impact.
// Timing (atkDur / atkHit / atkChain) is untouched, so the attack rate and DPS stay exactly the same.
const PI=Math.PI, TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(e0,e1,x)=>{ const t=clamp((x-e0)/(e1-e0),0,1); return t*t*(3-2*t); };
const outC=x=>1-Math.pow(1-clamp(x,0,1),3), outQ=x=>1-Math.pow(1-clamp(x,0,1),2);
// returns {aw: pose weight, s: swing phase}. v1 s: -0.25 (coil) .. 1 ; v2 s: -0.6 (coil) .. 1.35 (overshoot) settling to 1.15
export function atkCurve(c,t,dur,hit,v2){
  if(!v2){ const aw=t<dur*0.75?smooth(0,0.05,t):1-smooth(dur*0.75,dur,t); const s=t<hit?-0.25*smooth(0,hit,t):smooth(hit-0.02,hit+0.07,t); return {aw,s}; }
  const aw=t<dur*0.8?smooth(0,0.035,t):1-smooth(dur*0.8,dur,t); const h0=hit-0.022; let s;
  if(t<h0) s=-0.6*outQ(t/h0);
  else { const u=(t-h0)/0.07; s=u<1?lerp(-0.6,1.35,outC(u)):lerp(1.35,1.15,smooth(0,1,(t-h0-0.07)/(dur*0.45))); }
  return {aw,s};
}
// impact pulse (0..1) right after the hit frame, used for squash + flash
export const impactPulse=(t,hit)=>{ const d=(t-hit-0.012)/0.035; return Math.exp(-d*d); };
// apply on top of the locomotion pose. o: {c,s,bw,t,hit,v2,attacking}
export function applyAtkPose(hero,rp,o){ const {c,s,bw,t,hit,v2,attacking}=o; if(bw<=0.001) return;
  const A=hero.arms[1].A, E=hero.arms[1].E, Lf=hero.arms[0].A, Le=hero.arms[0].E;
  if(!v2){ let ax,az,cy,ex; if(c===0){ ax=-1.5; az=lerp(1.4,-0.9,s+0.25); cy=lerp(0.7,-0.7,s+0.25); ex=-0.4; } else if(c===1){ ax=-1.4; az=lerp(-0.7,1.5,s+0.25); cy=lerp(-0.6,0.8,s+0.25); ex=-0.3; } else { ax=lerp(-2.9,0.2,s+0.25); az=0.2; cy=0; ex=lerp(-1.2,-0.1,s+0.25); }
    A.rotation.x=lerp(A.rotation.x,ax,bw); A.rotation.z=lerp(A.rotation.z,az,bw); E.rotation.x=lerp(E.rotation.x,ex,bw); hero.chest.rotation.y=lerp(hero.chest.rotation.y,cy,bw); Lf.rotation.x=lerp(Lf.rotation.x,-0.6,bw*0.6);
    if(c===2&&attacking) rp.rotation.y=-smooth(0.05,0.32,t)*TAU; return; }
  const k=clamp((s+0.6)/1.95,0,1.0), coil=clamp(-s/0.6,0,1), strike=smooth(hit-0.03,hit+0.03,t);
  let ax,az,cy,ex,lx,lz,dip,lean,lunge;
  if(c===0){ ax=-1.55-0.25*coil; az=lerp(2.05,-1.5,k); cy=lerp(1.1,-1.05,k); ex=lerp(-1.0,-0.22,k); lx=lerp(-1.0,0.35,k); lz=lerp(-0.2,-0.75,k); dip=-0.05*coil-0.07*strike; lean=lerp(-0.08,0.2,k); lunge=k; }
  else if(c===1){ ax=-1.45-0.2*coil; az=lerp(-1.3,2.05,k); cy=lerp(-1.05,1.1,k); ex=lerp(-0.95,-0.2,k); lx=lerp(0.3,-0.9,k); lz=lerp(-0.7,-0.25,k); dip=-0.05*coil-0.07*strike; lean=lerp(-0.06,0.18,k); lunge=k; }
  else { ax=lerp(-3.2,0.4,k); az=0.22; cy=lerp(0.45,0,k); ex=lerp(-1.45,-0.05,k); lx=lerp(-2.4,0.2,k); lz=-0.35; dip=0.1*Math.sin(clamp(t/hit,0,1)*PI)-0.12*strike; lean=lerp(-0.18,0.32,k); lunge=k*1.2; }
  A.rotation.x=lerp(A.rotation.x,ax,bw); A.rotation.z=lerp(A.rotation.z,az,bw); E.rotation.x=lerp(E.rotation.x,ex,bw);
  hero.chest.rotation.y=lerp(hero.chest.rotation.y,cy,bw); hero.chest.rotation.x=lerp(hero.chest.rotation.x,lean,bw);
  Lf.rotation.x=lerp(Lf.rotation.x,lx,bw*0.85); Lf.rotation.z=lerp(Lf.rotation.z,lz,bw*0.7); Le.rotation.x=lerp(Le.rotation.x,-0.7,bw*0.6);
  if(hero.hips){ hero.hips.position.y+=dip*bw; hero.hips.rotation.y=lerp(hero.hips.rotation.y,cy*0.35,bw); }
  if(hero.legs){ hero.legs[0].L.rotation.x=lerp(hero.legs[0].L.rotation.x,-0.45*lunge,bw); hero.legs[1].L.rotation.x=lerp(hero.legs[1].L.rotation.x,0.4*lunge,bw); hero.legs[0].K.rotation.x=lerp(hero.legs[0].K.rotation.x,0.35*lunge,bw); hero.legs[1].K.rotation.x=lerp(hero.legs[1].K.rotation.x,0.5*lunge,bw); }
  if(c===2&&attacking){ const u=smooth(0.03,0.29,t); rp.rotation.y=-(u<0.5?2*u*u:1-Math.pow(-2*u+2,2)/2)*TAU; }
  const p=attacking?impactPulse(t,hit)*bw:0; if(p>0.01) rp.scale.set(1+0.07*p,1-0.08*p,1+0.07*p); }
