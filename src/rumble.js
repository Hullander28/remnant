// GD-11: Rumble (phone navigator.vibrate + Gamepad API dual-rumble) & Quick-Heal settings.
import { storeGet, storeSet } from './store.js?v=20261230a';
const KEY = 'remnant.settings.v1';
const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
const canPhone = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && !isIOS;

const DEFAULTS = {
  rumble: 'full',       // 'off' | 'low' | 'full'
  rumbleHits: true,     // strikes, getting hit, roll / perfect dodge
  rumbleEvents: true,   // bombs, boss slams/roars, pickups, level up, low-hp pulse
  healMode: 'tap',      // 'tap' | 'hold'
  autoHeal: false       // auto-drink below 25% HP (off by default)
};

function load() {
  const d = { ...DEFAULTS };
  try {
    const j = JSON.parse(storeGet(KEY) || 'null');
    if (j && typeof j === 'object') {
      if (j.rumble === 'off' || j.rumble === 'low' || j.rumble === 'full') d.rumble = j.rumble;
      if (typeof j.rumbleHits === 'boolean') d.rumbleHits = j.rumbleHits;
      if (typeof j.rumbleEvents === 'boolean') d.rumbleEvents = j.rumbleEvents;
      if (j.healMode === 'tap' || j.healMode === 'hold') d.healMode = j.healMode;
      if (typeof j.autoHeal === 'boolean') d.autoHeal = j.autoHeal;
    }
  } catch (e) {}
  return d;
}

const cfg = load();
let lastLowHp = -99;
let padRumbleOk = false;

function save() {
  storeSet(KEY, JSON.stringify(cfg));
}

function activePads() {
  const out = [];
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (p && p.connected && p.vibrationActuator && typeof p.vibrationActuator.playEffect === 'function') {
        out.push(p);
      }
    }
  } catch (e) {}
  padRumbleOk = out.length > 0;
  return out;
}

const PATTERNS = {
  hit:      { cat: 'hits',   v: 14,                  pad: { d: 45,  w: 0.25, s: 0.08 } },
  finisher: { cat: 'hits',   v: 32,                  pad: { d: 80,  w: 0.50, s: 0.25 } },
  hurt:     { cat: 'hits',   v: 45,                  pad: { d: 120, w: 0.40, s: 0.55 } },
  dodge:    { cat: 'hits',   v: 10,                  pad: { d: 35,  w: 0.20, s: 0.05 } },
  perfect:  { cat: 'hits',   v: [20, 30, 60],        pad: { d: 140, w: 0.70, s: 0.35 } },
  bomb:     { cat: 'events', v: 70,                  pad: { d: 200, w: 0.60, s: 0.90 } },
  boss:     { cat: 'events', v: 80,                  pad: { d: 240, w: 0.70, s: 1.00 } },
  lowhp:    { cat: 'events', v: [18, 60, 18],        pad: { d: 90,  w: 0.25, s: 0.15 } },
  pickup:   { cat: 'events', v: 12,                  pad: { d: 30,  w: 0.20, s: 0.05 } },
  levelup:  { cat: 'events', v: [30, 40, 30, 40, 70],pad: { d: 220, w: 0.60, s: 0.60 } },
  test:     { cat: 'test',   v: [35, 45, 65],        pad: { d: 180, w: 0.50, s: 0.60 } }
};

function scaleVib(v, mul) {
  if (Array.isArray(v)) return v.map((ms, i) => i % 2 === 0 ? Math.max(8, Math.round(ms * mul)) : ms);
  return Math.max(8, Math.round(v * mul));
}

export const Rumble = {
  get cfg() { return cfg; },
  get isIOS() { return isIOS; },
  get canPhone() { return canPhone; },
  canAny() { return canPhone || activePads().length > 0; },
  iphoneBlocked() { return isIOS && activePads().length === 0; },
  set(k, v) {
    if (!(k in DEFAULTS)) return;
    cfg[k] = v;
    save();
  },
  play(kind, nowSec) {
    if (cfg.rumble === 'off') return false;
    const pat = PATTERNS[kind];
    if (!pat) return false;
    if (pat.cat === 'hits' && !cfg.rumbleHits) return false;
    if (pat.cat === 'events' && !cfg.rumbleEvents) return false;
    if (kind === 'lowhp') {
      const t = nowSec !== undefined ? nowSec : performance.now() / 1000;
      if (t - lastLowHp < 6) return false;
      lastLowHp = t;
    }
    const mul = cfg.rumble === 'low' ? 0.48 : 1.0;
    let fired = false;
    if (canPhone) {
      try { navigator.vibrate(scaleVib(pat.v, mul)); fired = true; } catch (e) {}
    }
    const pads = activePads();
    for (const p of pads) {
      try {
        p.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.round(pat.pad.d * (cfg.rumble === 'low' ? 0.75 : 1)),
          weakMagnitude: Math.min(1, pat.pad.w * mul),
          strongMagnitude: Math.min(1, pat.pad.s * mul)
        });
        fired = true;
      } catch (e) {}
    }
    return fired;
  },
  raw(p) {
    if (cfg.rumble === 'off' || !canPhone) return;
    const mul = cfg.rumble === 'low' ? 0.48 : 1.0;
    try { navigator.vibrate(scaleVib(p, mul)); } catch (e) {}
  }
};
