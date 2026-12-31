// Hero attack animation: wind-up anticipation, accelerating cubic-in arc, contact hold, overshoot follow-through,
// step-in lunge, hip/torso coil, squash on impact, and 360 finisher spin.
// Timing (atkDur / atkHit / atkChain) is untouched, so attack rate and DPS stay identical.
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const outC = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const inC = x => Math.pow(clamp(x, 0, 1), 3);
const inOutC = x => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
      const u = (t - t0) / Math.max(1e-5, t1 - t0);
      const f = e === 'in' ? inC(u) : e === 'out' ? outC(u) : e === 'io' ? inOutC(u) : u;
      return lerp(v0, v1, f);
    }
  }
  return keys[keys.length - 1][1];
}

// Returns { aw: pose weight (0..1), s: swing phase (-1 full coil .. +1 contact .. +1.3 follow-through .. 0 recover) }
export function atkCurve(c, t, dur, hit, v2) {
  if (!v2) {
    const aw = t < dur * 0.75 ? smooth(0, 0.05, t) : 1 - smooth(dur * 0.75, dur, t);
    const s = t < hit ? -0.25 * smooth(0, hit, t) : smooth(hit - 0.02, hit + 0.07, t);
    return { aw, s };
  }
  const aw = t < dur * 0.84 ? smooth(0, Math.min(0.03, dur * 0.09), t) : 1 - smooth(dur * 0.84, dur, t);
  const k = dur / (c === 2 ? 0.5 : 0.34);
  const s = c !== 2
    ? track([[0, 0], [0.035 * k, -0.45, 'out'], [hit * 0.68, -1.0, 'io'], [hit, 1.0, 'in'], [hit + 0.045 * k, 1.0], [hit + 0.105 * k, 1.3, 'out'], [dur, 0, 'io']], t)
    : track([[0, 0], [0.06 * k, -0.5, 'out'], [hit * 0.7, -1.0, 'io'], [hit, 1.0, 'in'], [hit + 0.07 * k, 1.0], [hit + 0.16 * k, 1.3, 'out'], [dur, 0, 'io']], t);
  return { aw, s };
}

// Impact pulse (0..1) right after the hit frame, used for squash + flash
export const impactPulse = (t, hit) => {
  const d = (t - hit - 0.012) / 0.032;
  return Math.exp(-d * d);
};

// Apply on top of the locomotion pose. o: { c, s, bw, t, hit, dur, v2, attacking }
// Returns { step } (forward visual step-in offset in local facing units)
export function applyAtkPose(hero, rp, o) {
  const { c, s, bw, t, hit, v2, attacking } = o;
  const dur = o.dur || (c === 2 ? 0.5 : 0.34);
  if (bw <= 0.001) return { step: 0 };
  const A = hero.arms[1].A, E = hero.arms[1].E, Lf = hero.arms[0].A, Le = hero.arms[0].E;
  if (!v2) {
    let ax, az, cy, ex;
    if (c === 0) { ax = -1.5; az = lerp(1.4, -0.9, s + 0.25); cy = lerp(0.7, -0.7, s + 0.25); ex = -0.4; }
    else if (c === 1) { ax = -1.4; az = lerp(-0.7, 1.5, s + 0.25); cy = lerp(-0.6, 0.8, s + 0.25); ex = -0.3; }
    else { ax = lerp(-2.9, 0.2, s + 0.25); az = 0.2; cy = 0; ex = lerp(-1.2, -0.1, s + 0.25); }
    A.rotation.x = lerp(A.rotation.x, ax, bw); A.rotation.z = lerp(A.rotation.z, az, bw);
    E.rotation.x = lerp(E.rotation.x, ex, bw); hero.chest.rotation.y = lerp(hero.chest.rotation.y, cy, bw);
    Lf.rotation.x = lerp(Lf.rotation.x, -0.6, bw * 0.6);
    if (c === 2 && attacking) rp.rotation.y = -smooth(0.05, 0.32, t) * TAU;
    return { step: 0 };
  }

  const coil = clamp(-s, 0, 1);
  const fwd = clamp(s, 0, 1.3);
  let ax, az, ex, cy, lean, step, dip;
  if (c !== 2) {
    const dir = c === 0 ? 1 : -1;
    az = dir * (coil > 0 ? lerp(0.1, 2.3, coil) : lerp(0.1, -1.8, fwd / 1.3));
    ax = -1.5 - 0.3 * coil + 0.05 * fwd;
    ex = coil > 0 ? lerp(-0.35, -1.25, coil) : lerp(-0.35, -0.12, Math.min(1, fwd));
    cy = dir * (coil > 0 ? 1.2 * coil : -1.25 * (fwd / 1.3) * 1.15);
    lean = coil > 0 ? -0.12 * coil : 0.26 * (fwd / 1.3);
    step = coil > 0 ? -0.07 * coil : 0.18 * Math.min(1, fwd);
    dip = -0.05 * coil - 0.05 * smooth(hit - 0.01, hit + 0.02, t) * (1 - smooth(dur * 0.65, dur, t));
  } else {
    ax = coil > 0 ? lerp(-1.5, -3.35, coil) : lerp(-1.5, 0.6, Math.min(1.15, fwd));
    az = 0.22;
    ex = coil > 0 ? lerp(-0.6, -1.6, coil) : lerp(-0.6, -0.05, Math.min(1, fwd));
    cy = coil > 0 ? 0.5 * coil : -0.15 * fwd;
    lean = coil > 0 ? -0.22 * coil : 0.38 * Math.min(1.15, fwd);
    step = coil > 0 ? -0.05 * coil : 0.22 * Math.min(1, fwd);
    dip = 0.05 * coil - 0.13 * smooth(hit - 0.01, hit + 0.02, t) * (1 - smooth(dur * 0.68, dur, t));
  }

  A.rotation.x = lerp(A.rotation.x, ax, bw);
  A.rotation.z = lerp(A.rotation.z, az, bw);
  E.rotation.x = lerp(E.rotation.x, ex, bw);
  hero.chest.rotation.y = lerp(hero.chest.rotation.y, cy, bw);
  hero.chest.rotation.x = lerp(hero.chest.rotation.x, lean, bw);
  hero.chest.rotation.z = lerp(hero.chest.rotation.z, -cy * 0.1, bw);

  const lfx = coil > 0 ? -0.2 - 0.8 * coil : -0.2 + 0.55 * fwd;
  const lfz = -0.2 - 0.45 * fwd;
  Lf.rotation.x = lerp(Lf.rotation.x, lfx, bw * 0.88);
  Lf.rotation.z = lerp(Lf.rotation.z, lfz, bw * 0.75);
  Le.rotation.x = lerp(Le.rotation.x, -0.8, bw * 0.65);

  if (hero.hips) {
    hero.hips.position.y += dip * bw;
    hero.hips.rotation.y = lerp(hero.hips.rotation.y, cy * 0.4, bw);
  }
  if (hero.legs) {
    const f1 = step / 0.18;
    hero.legs[0].L.rotation.x = lerp(hero.legs[0].L.rotation.x, -0.45 * f1, bw);
    hero.legs[1].L.rotation.x = lerp(hero.legs[1].L.rotation.x, 0.38 * f1, bw);
    hero.legs[0].K.rotation.x = lerp(hero.legs[0].K.rotation.x, 0.08 + Math.max(0, f1) * 0.3, bw);
    hero.legs[1].K.rotation.x = lerp(hero.legs[1].K.rotation.x, 0.08 + Math.max(0, -f1) * 0.35 + Math.max(0, f1) * 0.25, bw);
  }
  if (c === 2 && attacking) {
    const u = smooth(dur * 0.1, dur * 0.84, t);
    rp.rotation.y = -(u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2) * TAU;
  }
  const p = attacking ? impactPulse(t, hit) * bw : 0;
  if (p > 0.01) rp.scale.set(1 + 0.07 * p, 1 - 0.08 * p, 1 + 0.07 * p);
  return { step: step * bw };
}
