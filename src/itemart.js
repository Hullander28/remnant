// GD-13 · itemart.js — safe house preview portraits (shop / workbench / Wick).
// Pure 2D Canvas API, zero dependencies, zero 3D/WebGL work: nothing here touches the renderer,
// so phone draw calls are unchanged. Portraits are drawn once per (spec, size, dpr) and cached.
//
// Coordinates: every painter works in a 0..100 square ("art space"); the canvas transform maps it
// to the requested CSS pixel size times devicePixelRatio.
//
// Main entry points
//   portraitCanvas(spec, cssPx, dpr?)  -> cached canvas (HTMLCanvasElement | OffscreenCanvas)
//   portraitURL(spec, cssPx, dpr?)     -> cached PNG data-URL (falls back to '' if unsupported)
//   thumbImg(spec, cssPx, cls?)        -> '<img ...>' HTML for a row thumbnail
//   specForItem(item)                  -> spec for a gear item {kind, rarity, name, lvl, unique}
//   wickSpec(id, rank)                 -> spec for Wick at a given upgrade rank
//   STAGED for GD-13. Drop into src/ as src/itemart.js once the current publish is done.

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY_COLOR = { common: '#b9b0a4', uncommon: '#5fd08a', rare: '#4f9bff', epic: '#b45cff', legendary: '#ffa31a' };
export const RARITY_LABEL = { common: 'COMMON', uncommon: 'UNCOMMON', rare: 'RARE', epic: 'EPIC', legendary: 'RELIC' };

// weapon level milestones from content.js WEAPON.fx: 3 Bleed, 5 Wide Spin, 7 Fire Edge, 10 Chain Shock
export const WEAPON_MILESTONES = { 3: 'Bleed', 5: 'Wide Spin', 7: 'Fire Edge', 10: 'Chain Shock' };

const INK = '#0b0706';

// ---------------------------------------------------------------- colours
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgb2hex(r, g, b) { const f = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }
export function shade(h, k) { const [r, g, b] = hex2rgb(h); return rgb2hex(r * k, g * k, b * k); }
export function mixc(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }

// cel-shaded material ramps: shadow / base / light / specular
const MAT = {
  rust:    { sh: '#3a2218', bs: '#6e4630', lt: '#9a6a48', sp: '#c99a70' },
  iron:    { sh: '#23262c', bs: '#474d57', lt: '#7d8693', sp: '#c9d2dc' },
  steel:   { sh: '#2a2f38', bs: '#5a6270', lt: '#98a3b3', sp: '#e6edf5' },
  bright:  { sh: '#343a46', bs: '#6c7686', lt: '#b4bfce', sp: '#ffffff' },
  brass:   { sh: '#5a3c10', bs: '#a87a24', lt: '#e0b24a', sp: '#fff0b0' },
  gold:    { sh: '#6a4810', bs: '#c89a30', lt: '#f2cc5e', sp: '#fff6c8' },
  leather: { sh: '#241410', bs: '#4a2c20', lt: '#70462e', sp: '#9a6a44' },
  cloth:   { sh: '#2a2230', bs: '#4a3c52', lt: '#6e5c78', sp: '#9a88a4' },
  wood:    { sh: '#2c1a10', bs: '#54341e', lt: '#7c5230', sp: '#a8784a' },
  bone:    { sh: '#6a5e48', bs: '#b8aa88', lt: '#e0d4b0', sp: '#fff6dc' },
  slate:   { sh: '#2c2a30', bs: '#54505a', lt: '#807a86', sp: '#b0aab4' },
  glass:   { sh: '#3a0a0c', bs: '#8a1a1e', lt: '#d8342e', sp: '#ff9a80' },
  green:   { sh: '#16301e', bs: '#2f5e38', lt: '#4f8a52', sp: '#9ad09a' },
};
function tint(m, col, t) { return { sh: mixc(m.sh, col, t * 0.6), bs: mixc(m.bs, col, t), lt: mixc(m.lt, col, t * 0.8), sp: m.sp }; }

// ---------------------------------------------------------------- geometry helpers
function bez(p0, p1, p2, p3, n = 24) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]); } return o; }
function smooth(P, n = 10) { const o = [], m = P.length; for (let i = 0; i < m; i++) { const p0 = P[(i-1+m)%m], p1 = P[i], p2 = P[(i+1)%m], p3 = P[(i+2)%m]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t*t, t3 = t2*t; o.push([0.5*((2*p1[0]) + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3), 0.5*((2*p1[1]) + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]); } } return o; }
function chaikin(pts, it = 2) { for (let k = 0; k < it; k++) { const o = [], n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i+1)%n]; o.push([0.8*p[0]+0.2*q[0], 0.8*p[1]+0.2*q[1]], [0.2*p[0]+0.8*q[0], 0.2*p[1]+0.8*q[1]]); } pts = o; } return pts; }
function ellipsePts(cx, cy, rx, ry, n = 40) { const o = []; for (let i = 0; i < n; i++) { const t = i * 2 * Math.PI / n; o.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } return o; }
function rotFn(angDeg, cx = 50, cy = 50) { const a = angDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts => pts.map(([x, y]) => [cx + (x-cx)*c - (y-cy)*s, cy + (x-cx)*s + (y-cy)*c]); }
function mulberry(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- pen: thin drawing wrapper in art space
class Pen {
  constructor(ctx) { this.x = ctx; }
  path(pts, close = true) { const c = this.x; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (close) c.closePath(); }
  poly(pts, fill, outline, ow = 1.6) {
    const c = this.x;
    if (outline) { this.path(pts); c.strokeStyle = outline; c.lineWidth = ow * 2; c.lineJoin = 'round'; c.stroke(); }
    if (fill) { this.path(pts); c.fillStyle = fill; c.fill(); }
  }
  shape(pts, fill, ow = 1.6) { this.poly(pts, fill, INK, ow); }
  line(pts, col, w = 1) { const c = this.x; this.path(pts, false); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
  ell(cx, cy, rx, ry, fill, outline, ow = 1) { const c = this.x; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (outline) { c.strokeStyle = outline; c.lineWidth = ow; c.stroke(); } }
  circ(cx, cy, r, fill, outline, ow = 1) { this.ell(cx, cy, r, r, fill, outline, ow); }
  arc(cx, cy, rx, ry, a0, a1, col, w = 1) { const c = this.x; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, a0 * Math.PI / 180, a1 * Math.PI / 180); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
  rrect(x0, y0, x1, y1, r, fill, outline, ow = 1) { const c = this.x; c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, r); if (fill) { c.fillStyle = fill; c.fill(); } if (outline) { c.strokeStyle = outline; c.lineWidth = ow; c.stroke(); } }
  clip(pts, fn) { const c = this.x; c.save(); this.path(pts); c.clip(); fn(this); c.restore(); }
  rect(x0, y0, x1, y1, fill) { const c = this.x; c.fillStyle = fill; c.fillRect(x0, y0, x1 - x0, y1 - y0); }
  band(pts, m, ow = 1.6, o = {}) {
    const side = o.light || 'left', lf = o.lf ?? 0.3, sf = o.sf ?? 0.28;
    if (o.outline !== false) { const c = this.x; this.path(pts); c.strokeStyle = INK; c.lineWidth = ow * 2; c.lineJoin = 'round'; c.stroke(); }
    this.poly(pts, m.bs);
    let x0 = 1e9, x1 = -1e9; for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; }
    const w = x1 - x0;
    this.clip(pts, p => {
      if (side === 'left') { p.rect(x0 - 1, -5, x0 + w * lf, 105, m.lt); p.rect(x1 - w * sf, -5, x1 + 1, 105, m.sh); }
      else { p.rect(x1 - w * lf, -5, x1 + 1, 105, m.lt); p.rect(x0 - 1, -5, x0 + w * sf, 105, m.sh); }
    });
  }
  glowDot(cx, cy, r, col, a = 0.8) {
    const c = this.x; const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  }
}

// ---------------------------------------------------------------- rarity styling
// Game tiers: common / rare / epic / legendary (=RELIC). 'uncommon' is accepted and styled between common and rare.
const RAR_STYLE = {
  common:    { metal: 'rust',   trim: 'iron',  glow: null,      glowA: 0,    rays: 0,  runes: 0, filigree: 0 },
  uncommon:  { metal: 'iron',   trim: 'iron',  glow: '#5fd08a', glowA: 0.22, rays: 0,  runes: 0, filigree: 0 },
  rare:      { metal: 'iron',   trim: 'brass', glow: '#4f9bff', glowA: 0.38, rays: 6,  runes: 0, filigree: 0 },
  epic:      { metal: 'bright', trim: 'gold',  glow: '#b45cff', glowA: 0.6,  rays: 12, runes: 3, filigree: 1 },
  legendary: { metal: 'bright', trim: 'gold',  glow: '#ffa31a', glowA: 0.75, rays: 16, runes: 3, filigree: 2 },
};
const rarStyle = r => RAR_STYLE[r] || RAR_STYLE.common;

function aura(p, col, a, rays, cx = 50, cy = 50, r = 46, seed = 7) {
  if (!col || a <= 0) return;
  const c = p.x;
  const g = c.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
  g.addColorStop(0, rgba(col, a * 0.75)); g.addColorStop(0.55, rgba(col, a * 0.32)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, 0, 100, 100);
  if (rays) {
    const rnd = mulberry(seed);
    c.save(); c.fillStyle = rgba(col, a * 0.28);
    for (let i = 0; i < rays; i++) {
      const an = i * 2 * Math.PI / rays + rnd() * 0.2, L = r * (0.75 + rnd() * 0.3), w = 0.05 + rnd() * 0.06;
      c.beginPath(); c.moveTo(cx + Math.cos(an - w) * r * 0.25, cy + Math.sin(an - w) * r * 0.25); c.lineTo(cx + Math.cos(an) * L, cy + Math.sin(an) * L); c.lineTo(cx + Math.cos(an + w) * r * 0.25, cy + Math.sin(an + w) * r * 0.25); c.closePath(); c.fill();
    }
    c.restore();
  }
}

const RUNES = [
  (x, y, s) => [[x - s*.5, y - s], [x, y], [x - s*.5, y + s]],
  (x, y, s) => [[x - s*.5, y - s], [x + s*.5, y - s], [x - s*.5, y + s], [x + s*.5, y + s]],
  (x, y, s) => [[x, y - s], [x + s*.5, y], [x, y + s], [x - s*.5, y], [x, y - s]],
  (x, y, s) => [[x - s*.5, y + s], [x - s*.5, y - s], [x + s*.5, y]],
];
function rune(p, T, x, y, col, s, i) { const pts = T(RUNES[i % 4](x, y, s)); p.line(pts, rgba(col, 0.35), 2.4); p.line(pts, col, 0.9); }

// ---------------------------------------------------------------- weapon level finish (1..10)
// Lv1 rusted · Lv2 honed + brass + etched runes · Lv3-4 runes (Bleed) · Lv5-6 polished (Wide Spin)
// Lv7-9 ember edge (Fire Edge) · Lv10 gold inlay + chain-shock sheen
export function weaponFinish(level) {
  const l = Math.max(1, Math.min(10, level | 0 || 1));
  return {
    level: l,
    metal: l === 1 ? 'rust' : l === 2 ? 'iron' : l <= 4 ? 'steel' : 'bright',
    brass: l >= 2,
    runes: l >= 2 ? (l >= 5 ? 4 : 3) : 0,
    runeCol: l >= 10 ? '#bfe4ff' : l >= 7 ? '#ffb060' : '#ffb347',
    ember: l >= 7,
    shock: l >= 10,
    gold: l >= 10,
    honed: l >= 2,
  };
}

// ---------------------------------------------------------------- weapons (drawn vertical, rotated -38°)
const WT = rotFn(-38);

function gripAndPommel(p, T, trim, y0 = 66) {
  p.band(T([[46, y0], [55, y0], [56, 92], [45, 92]]), MAT.leather, 1.6);
  for (let i = 0; i < 4; i++) { const y = y0 + 4 + i * 5.2; p.line(T([[45.6, y], [55.6, y + 1.6]]), trim.bs, 1.0); }
  p.band(T([[43.5, 91], [57.5, 91], [56.5, 97], [44.5, 97]]), trim, 1.3);
}

function weaponEffects(p, T, fin, edgePts) {
  if (fin.ember && edgePts) { p.line(T(edgePts), rgba('#ff7a1a', 0.45), 4.2); p.line(T(edgePts), '#ffb347', 1.4); }
  if (fin.shock && edgePts) {
    const e = T(edgePts); const a = e[0], b = e[e.length - 1];
    const zig = []; for (let i = 0; i <= 6; i++) { const t = i / 6; zig.push([a[0] + (b[0]-a[0]) * t + (i % 2 ? 3.2 : -1.2), a[1] + (b[1]-a[1]) * t]); }
    p.line(zig, rgba('#9fd8ff', 0.55), 3.2); p.line(zig, '#eaf6ff', 1.0);
  }
}

function sawPipe(p, o) {
  const T = WT, fin = o.finish || weaponFinish(1), rar = rarStyle(o.rarity || 'common');
  let metal = MAT[fin.metal];
  if ((o.rarity === 'epic' || o.rarity === 'legendary') && fin.level < 5) metal = MAT.bright;
  if (o.rarity === 'rare' && fin.level === 1) metal = MAT.iron;
  if (o.rarity === 'uncommon' && fin.level === 1) metal = MAT.iron;
  const fancy = fin.brass || rar.trim !== 'iron';
  const trim = MAT[rar.trim === 'gold' || fin.gold ? 'gold' : fancy ? 'brass' : 'iron'];
  const teeth = o.teeth !== false;
  p.band(T([[44, 70], [56, 70], [57, 93], [43, 93]]), MAT.leather, 1.6);
  for (let i = 0; i < 5; i++) { const y = 73 + i * 4; p.line(T([[43.5, y], [56.5, y + 2.2]]), MAT.leather.sh, 1.1); }
  p.band(T([[42, 92], [58, 92], [57, 97], [43, 97]]), trim, 1.4);
  p.band(T([[43, 14], [57, 14], [57.5, 70], [42.5, 70]]), metal, 1.6, { lf: 0.3, sf: 0.28 });
  p.shape(T(ellipsePts(50, 14, 7, 2.4, 32)), '#120c0a', 1.2); p.poly(T(ellipsePts(50, 14.2, 5, 1.5, 32)), '#050303');
  p.line(T([[46.2, 18], [46.2, 66]]), metal.sp, fin.honed ? 1.1 : 0.8);
  const rnd = mulberry(3);
  if (metal === MAT.rust) {
    for (let i = 0; i < 9; i++) { const x = 48 + rnd() * 7.5, y = 20 + rnd() * 46, r = 0.8 + rnd(); const q = T([[x, y]])[0]; p.ell(q[0], q[1], r, r * 0.7, '#7a3a1c'); }
  }
  for (const y of [66, 20]) p.band(T([[41.5, y - 2], [58.5, y - 2], [58.5, y + 2], [41.5, y + 2]]), trim, 1.2);
  if (teeth) {
    for (let i = 0; i < 9; i++) {
      const y0 = 23 + i * 4.6, th = fin.level === 1 ? 3.2 : 3.8;
      p.shape(T([[57, y0], [57 + th + (fin.level === 1 ? 0 : 1.2), y0 + 2.0], [57.3, y0 + 4.2]]), metal.bs, 1.1);
      p.poly(T([[57, y0 + 0.4], [57 + th * 0.55, y0 + 2.0], [57.2, y0 + 2.3]]), fin.level >= 3 ? metal.sp : metal.lt);
      if (fin.honed) p.line(T([[57 + th + 1.0, y0 + 2.0], [57.3, y0 + 4.0]]), fin.level >= 3 ? '#ffffff' : metal.sp, 0.6);
    }
  } else {
    p.band(T([[42, 12], [58, 12], [58, 16], [42, 16]]), trim, 1.2);
  }
  if (fin.runes || rar.runes) {
    const col = fin.runes ? fin.runeCol : (o.rarity === 'epic' ? '#e0b0ff' : '#ffd27a');
    p.line(T([[51.5, 25], [51.5, 62]]), shade(metal.sh, 0.7), 5.2);
    const ys = fin.runes === 4 ? [30, 40, 50, 59] : [32, 43, 54];
    ys.forEach((y, i) => rune(p, T, 51.5, y, col, 3.3, i));
    p.line(T([[55.6, 22.5], [56.0, 65]]), fin.level >= 3 ? '#ffffff' : '#e8eef6', 0.9);
  }
  if (fin.gold || rar.filigree >= 2) { for (const y of [25.5, 62.5]) p.line(T([[43.2, y], [57.2, y]]), MAT.gold.lt, 1.0); p.line(T([[48.2, 24], [48.2, 64]]), MAT.gold.bs, 0.7); }
  weaponEffects(p, T, fin, teeth ? [[62.5, 24], [63, 64]] : [[57.8, 20], [58.2, 66]]);
}

function pipe(p, o) { sawPipe(p, { ...o, teeth: false }); }

function cleaver(p, o) {
  const T = WT, fin = o.finish || weaponFinish(1), rar = rarStyle(o.rarity || 'common');
  const trim = MAT[rar.trim === 'gold' || fin.gold ? 'gold' : rar.trim === 'brass' || fin.brass ? 'brass' : 'iron'];
  gripAndPommel(p, T, trim);
  p.band(T([[36, 62], [65, 62], [66, 67], [35, 67]]), trim, 1.4);
  const blade = T(chaikin([[33, 14], [62, 10], [68, 18], [66, 60], [35, 62]]));
  let m = MAT[rar.metal === 'rust' ? 'iron' : rar.metal];
  if (fin.level >= 5) m = MAT.bright;
  p.shape(blade, m.bs, 1.6);
  p.clip(blade, q => { q.poly(T([[33, 8], [46, 8], [47, 64], [33, 64]]), m.sh); q.poly(T([[58, 8], [70, 8], [70, 64], [59, 64]]), m.lt); });
  p.line(T([[65.2, 19], [63.6, 58.5]]), m.sp, 1.6);
  p.line(T([[62.6, 20], [61.4, 57]]), m.lt, 0.8);
  p.line(T([[36, 17], [36.5, 58]]), shade(m.lt, 0.9), 0.7);
  p.line(T([[50, 20], [50.5, 56]]), m.sh, 1.4);
  const hp = T([[41, 19]])[0];
  p.circ(hp[0], hp[1], 2.3, '#0a0706', MAT.brass.bs, 0.7);
  if (rar.runes || fin.runes) { const col = fin.runes ? fin.runeCol : o.rarity === 'epic' ? '#e0b0ff' : '#ffd27a'; [30, 40, 50].forEach((y, i) => rune(p, T, 53.5, y, col, 2.8, i + 1)); }
  if (rar.runes || fin.brass) for (const [x, y] of [[39, 56], [61, 55]]) { const q = T([[x, y]])[0]; p.circ(q[0], q[1], 1.3, MAT.brass.lt, INK, 0.5); }
  if (rar.filigree >= 2 || fin.gold) p.line(T([[48, 16], [48.5, 60]]), MAT.gold.lt, 1.0);
  if ((o.rarity || 'common') === 'common' && fin.level <= 1) { const r2 = mulberry(9); for (let i = 0; i < 6; i++) { const q = T([[47 + r2() * 9, 22 + r2() * 34]])[0]; p.ell(q[0], q[1], 1.2, 0.8, '#7a3a1c'); } }
  weaponEffects(p, T, fin, [[66.5, 20], [65, 59]]);
}

function shovel(p, o) {
  const T = WT, fin = o.finish || weaponFinish(1), rar = rarStyle(o.rarity || 'common');
  let m = MAT[rar.metal];
  if (fin.level >= 2 && m === MAT.rust) m = MAT[fin.metal];
  if (fin.level >= 5) m = MAT.bright;
  const trim = MAT[fin.brass || rar.trim !== 'iron' ? 'brass' : 'iron'];
  p.band(T([[47, 40], [53, 40], [53.5, 90], [46.5, 90]]), MAT.wood, 1.5);
  p.line(T([[48.6, 44], [48.8, 88]]), MAT.wood.lt, 0.7);
  p.shape(T([[42, 90], [58, 90], [58, 98], [42, 98]]), MAT.wood.bs, 1.5); p.poly(T([[45, 92.5], [55, 92.5], [55, 96], [45, 96]]), '#0c0806');
  const blade = T(smooth([[50, 6], [60, 9], [65, 18], [64, 32], [58, 40], [50, 42], [42, 40], [36, 32], [35, 18], [40, 9]], 4));
  p.shape(blade, m.bs, 1.6);
  p.clip(blade, q => { q.poly(T([[30, 0], [46, 0], [46, 46], [30, 46]]), m.lt); q.poly(T([[57, 0], [70, 0], [70, 46], [57, 46]]), m.sh); });
  p.band(T([[45.5, 39], [54.5, 39], [54.5, 45], [45.5, 45]]), trim, 1.1);
  p.line(T([[50, 10], [50, 38]]), m.sh, 1.2);
  p.line(T([[50.9, 10], [50.9, 38]]), m.lt, 0.6);
  p.line(T(bez([37, 20], [38, 34], [44, 41], [50, 41.5], 10)), fin.honed ? m.sp : m.lt, 1.0);
  if (fin.runes || rar.runes) [20, 30].forEach((y, i) => rune(p, T, 56, y, fin.runes ? fin.runeCol : o.rarity === 'epic' ? '#e0b0ff' : '#ffd27a', 2.6, i + 1));
  weaponEffects(p, T, fin, [[63.5, 16], [62, 34]]);
}

function rebar(p, o) {
  const T = WT, fin = o.finish || weaponFinish(1), rar = rarStyle(o.rarity || 'common');
  let m = MAT[rar.metal];
  if (fin.level >= 2 && m === MAT.rust) m = MAT[fin.metal];
  if (fin.level >= 5) m = MAT.bright;
  const trim = MAT[fin.brass || rar.trim !== 'iron' ? 'brass' : 'leather'];
  const bar = T([[45, 12], [50, 5], [55, 12], [55.5, 72], [44.5, 72]]);
  p.shape(bar, m.bs, 1.6);
  p.clip(bar, q => { q.poly(T([[40, 0], [48, 0], [48, 76], [40, 76]]), m.lt); q.poly(T([[52.5, 0], [60, 0], [60, 76], [52.5, 76]]), m.sh); });
  for (let i = 0; i < 9; i++) { const y = 16 + i * 6; p.line(T([[44.8, y], [55.2, y + 2.6]]), m.sh, 1.3); p.line(T([[44.8, y + 1.1], [55.2, y + 3.7]]), m.lt, 0.6); }
  p.line(T([[50, 6], [50, 12]]), m.sp, 0.8);
  p.band(T([[43.5, 72], [56.5, 72], [57, 94], [43, 94]]), MAT.leather, 1.5);
  for (let i = 0; i < 5; i++) p.line(T([[43.5, 75 + i * 4], [56.8, 77 + i * 4]]), trim.bs, 1.1);
  weaponEffects(p, T, fin, [[56.5, 14], [56.8, 70]]);
}

function flail(p) { // Jailer's Keyring Flail (unique relic)
  const T = WT;
  gripAndPommel(p, T, MAT.gold, 62);
  p.band(T([[47.5, 44], [52.5, 44], [52.5, 62], [47.5, 62]]), MAT.steel, 1.4);
  for (let i = 0; i < 3; i++) { const q = T([[50, 34 + i * 4.2]])[0]; p.ell(q[0], q[1], 1.8, 2.6, null, INK, 2.6); p.ell(q[0], q[1], 1.8, 2.6, null, MAT.iron.lt, 1.1); }
  const c = T([[50, 22]])[0];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.shape([[c[0] + Math.cos(a - 0.22) * 9, c[1] + Math.sin(a - 0.22) * 9], [c[0] + Math.cos(a) * 15, c[1] + Math.sin(a) * 15], [c[0] + Math.cos(a + 0.22) * 9, c[1] + Math.sin(a + 0.22) * 9]], MAT.steel.lt, 1.0); }
  p.circ(c[0], c[1], 9.5, MAT.steel.bs, INK, 1.6);
  p.clip(ellipsePts(c[0], c[1], 9.5, 9.5), q => { q.circ(c[0] - 3, c[1] - 3, 8, MAT.steel.lt); q.circ(c[0] + 5, c[1] + 5, 7, MAT.steel.sh); });
  p.circ(c[0] - 3.5, c[1] - 3.5, 1.8, MAT.steel.sp);
  // hanging keys on a ring
  const k = T([[50, 36]])[0];
  p.circ(k[0] + 9, k[1] + 4, 3, null, MAT.gold.lt, 1.2);
  p.line([[k[0] + 9, k[1] + 7], [k[0] + 9, k[1] + 15]], MAT.gold.lt, 1.4); p.line([[k[0] + 9, k[1] + 13], [k[0] + 12, k[1] + 13]], MAT.gold.lt, 1.2);
}

function hammer(p, o) { // Crownbreaker (unique relic)
  const T = WT;
  gripAndPommel(p, T, MAT.gold, 50);
  p.band(T([[47.5, 26], [52.5, 26], [53, 52], [47, 52]]), MAT.wood, 1.4);
  const head = T(chaikin([[30, 12], [70, 12], [72, 18], [70, 30], [30, 30], [28, 18]], 1));
  p.shape(head, MAT.bright.bs, 1.6);
  p.clip(head, q => { q.poly(T([[26, 10], [70, 10], [70, 17], [26, 17]]), MAT.bright.lt); q.poly(T([[26, 25], [74, 25], [74, 32], [26, 32]]), MAT.bright.sh); });
  p.band(T([[46, 10], [54, 10], [54, 32], [46, 32]]), MAT.gold, 1.2);
  p.poly(T([[42, 23], [44, 18], [47, 22], [50, 16.5], [53, 22], [56, 18], [58, 23]]), MAT.gold.sp);
  weaponEffects(p, T, o.finish || weaponFinish(1), [[29, 11], [71, 11]]);
}

function fang(p, o) { // Fang of the Frozen Nave / Tithe of Embers (unique relics)
  const T = rotFn(-30), fin = o.finish || weaponFinish(1), ember = !!o.ember;
  gripAndPommel(p, T, MAT.gold, 66);
  p.band(T([[38, 62], [62, 62], [62, 66.5], [38, 66.5]]), MAT.gold, 1.3);
  const blade = T([...bez([44, 62], [40, 44], [46, 22], [62, 6], 14), ...bez([62, 6], [56, 26], [54, 44], [56, 62], 14)]);
  const m = ember ? tint(MAT.bright, '#ff6a2a', 0.25) : tint(MAT.bright, '#8fd8ff', 0.3);
  p.shape(blade, m.bs, 1.6);
  p.clip(blade, q => { q.line(T(bez([46, 60], [43, 42], [49, 22], [61, 8], 14)), m.sp, 1.4); q.line(T(bez([55, 60], [53, 44], [55, 26], [61, 9], 14)), m.sh, 2.2); });
  [[49, 48], [51, 38], [54, 28]].forEach(([x, y], i) => rune(p, T, x, y, ember ? '#ffb060' : '#bfeaff', 2.4, i + 1));
  weaponEffects(p, T, fin, null);
}

function baton(p) { // Thunderhead (unique relic)
  const T = WT;
  gripAndPommel(p, T, MAT.gold, 66);
  p.band(T([[46.5, 14], [53.5, 14], [54, 66], [46, 66]]), tint(MAT.steel, '#4a5a9a', 0.3), 1.5);
  for (const y of [20, 60]) p.band(T([[45, y - 2], [55, y - 2], [55, y + 2], [45, y + 2]]), MAT.gold, 1.1);
  const tip = T([[50, 8]])[0];
  p.glowDot(tip[0], tip[1], 12, '#9fd8ff', 0.8);
  p.circ(tip[0], tip[1], 4.2, '#bfe4ff', INK, 1.2); p.circ(tip[0] - 1.2, tip[1] - 1.2, 1.5, '#ffffff');
  const zig = T([[50, 24], [47.5, 32], [52, 36], [48, 46], [51.5, 50], [49, 58]]);
  p.line(zig, rgba('#9fd8ff', 0.6), 3.2); p.line(zig, '#eaf6ff', 1.1);
}

const WEAPONS = { 'Saw-Pipe': sawPipe, 'Pipe': pipe, 'Cleaver': cleaver, 'Shovel': shovel, 'Rebar': rebar, 'Flail': flail, 'Hammer': hammer, 'Fang': fang, 'Ember Fang': (p, o) => fang(p, { ...o, ember: true }), 'Baton': baton };

// ---------------------------------------------------------------- armor
function armorMats(rarity, fin) {
  const rar = rarStyle(rarity || 'common');
  let m = MAT[{ common: 'slate', uncommon: 'iron', rare: 'iron', epic: 'steel', legendary: 'bright' }[rarity] || 'slate'];
  const trim = MAT[rar.trim === 'gold' ? 'gold' : rar.trim === 'brass' ? 'brass' : 'leather'];
  return { m, trim, rar };
}


function gauntlet(p, o) {
  const rarity = o.rarity || 'common';
  const { m, trim, rar } = armorMats(rarity);
  // cuff (forearm) at the bottom, back of hand, four fingers curled, thumb on the left
  const cuff = chaikin([[30, 62], [70, 62], [74, 90], [26, 90]], 1);
  const hand = smooth([[30, 64], [28, 46], [32, 34], [40, 28], [62, 27], [70, 34], [72, 48], [70, 64]], 4);
  const thumb = smooth([[30, 50], [20, 46], [15, 52], [17, 60], [24, 64], [31, 62]], 4);
  p.shape(thumb, m.bs, 1.5);
  p.clip(thumb, q => q.rect(10, 40, 22, 70, m.lt));
  p.shape(hand, m.bs, 1.6);
  let x0 = 26, x1 = 74, w = 48;
  p.clip(hand, q => { q.rect(x0 - 6, 0, x0 + w * 0.36, 100, m.lt); q.rect(x1 - w * 0.28, 0, x1 + 6, 100, m.sh); });
  // finger separations
  for (const x of [40, 50, 60]) p.line([[x, 28.5], [x - 0.5, 44]], INK, 1.1);
  for (const x of [35, 45, 55, 65]) p.line([[x, 36], [x, 42]], m.sh, 0.8); // knuckle plates
  p.line(bez([31, 46], [50, 49], [50, 49], [70, 46], 12), m.sh, 1.0);
  // cuff with flared rim
  p.shape(cuff, shade(m.bs, 0.92), 1.6);
  p.clip(cuff, q => { q.rect(20, 0, 42, 100, m.lt); q.rect(62, 0, 80, 100, m.sh); });
  p.band([[28, 60], [72, 60], [72, 66], [28, 66]], trim, 1.2);
  for (const y of [74, 82]) p.line([[28, y], [72, y]], m.sh, 0.9);
  p.circ(50, 78, 2, rarity !== 'common' ? trim.lt : m.lt, INK, 0.5);
  if (rar.filigree >= 1 || rarity === 'rare') p.line([[27, 88], [73, 88]], trim.bs, 1.6);
  if (rar.runes) rune(p, q => q, 50, 54, rarity === 'epic' ? '#e0b0ff' : '#ffd27a', 3.0, 2);
}

function cuirass(p, o, variant = 'plate') {
  if (variant === 'gauntlet') return gauntlet(p, o);
  const rarity = o.rarity || 'common', fin = o.finish;
  const { m, trim, rar } = armorMats(rarity);
  let body;
  if (variant === 'vest') {
    body = smooth([[38, 20], [30, 26], [27, 40], [32, 44], [33, 84], [50, 89], [67, 84], [68, 44], [73, 40], [70, 26], [62, 20], [56, 30], [44, 30]], 4);
  } else if (variant === 'apron') {
    body = smooth([[42, 14], [58, 14], [60, 26], [70, 32], [72, 44], [66, 46], [70, 90], [50, 93], [30, 90], [34, 46], [28, 44], [30, 32], [40, 26]], 4);
  } else {
    body = chaikin([[36, 22], [28, 26], [22, 36], [26, 44], [31, 40], [32, 62], [28, 84], [50, 89], [72, 84], [68, 62], [69, 40], [74, 44], [78, 36], [72, 26], [64, 22], [57, 28], [43, 28]]);
  }
  p.shape(body, m.bs, 1.6);
  let x0 = 1e9, x1 = -1e9; for (const q of body) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }
  const w = x1 - x0;
  p.clip(body, q => { q.rect(x0 - 1, 0, x0 + w * 0.36, 100, m.lt); q.rect(x1 - w * 0.28, 0, x1 + 1, 100, m.sh); });
  if (variant === 'vest') {
    // hi-vis stripes
    p.clip(body, q => { q.rect(38, 48, 62, 52, rarity === 'common' ? '#b8b070' : '#d8d080'); q.rect(38, 70, 62, 74, rarity === 'common' ? '#b8b070' : '#d8d080'); });
    p.line([[50, 30], [50, 86]], m.sh, 0.9);
  } else if (variant === 'apron') {
    p.clip(body, q => { q.rect(20, 14, 80, 60, shade(m.bs, 0.92)); });
    p.line([[40, 15], [42, 28]], MAT.leather.lt, 1.4); p.line([[60, 15], [58, 28]], MAT.leather.lt, 1.4);
    p.rrect(42, 62, 58, 76, 2, MAT.leather.bs, INK, 1.2); // pocket
    p.line([[36, 60], [64, 60]], m.sh, 1);
  } else if (variant === 'gauntlet') {
    for (const x of [46, 50, 55, 60]) p.line([[x, 14 + (x === 50 ? 8 : x === 55 ? 0 : 6)], [x - 1, 36]], m.sh, 0.9);
    for (let y = 44; y < 60; y += 5) p.line([[33, y], [68, y]], m.sh, 1.0);
  } else if (variant === 'hubcap') {
    p.circ(50, 50, 15, shade(m.bs, 1.08), INK, 1.4); p.circ(50, 50, 10, m.lt, m.sh, 0.8); p.circ(50, 50, 3.2, trim.lt, INK, 0.8);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p.circ(50 + Math.cos(a) * 12.5, 50 + Math.sin(a) * 12.5, 1.2, m.sh); }
  } else {
    p.line([[50, 30], [50, 86]], m.sh, 1.0);
    for (const y of [44, 54, 76]) { p.line(bez([32, y], [42, y + 3], [58, y + 3], [68.5, y], 16), m.sh, 1.0); p.line(bez([32, y - 1], [42, y + 2], [58, y + 2], [68.5, y - 1], 16), m.lt, 0.6); }
  }
  if (variant !== 'apron' && variant !== 'vest') {
    p.line(bez([42, 27], [45, 34], [55, 34], [58, 27], 12), INK, 3); p.line(bez([42, 27], [45, 34], [55, 34], [58, 27], 12), trim.bs, 1.6);
  }
  if (variant !== 'gauntlet') {
    const belt = [[30.5, 64], [69.5, 64], [70, 70], [30, 70]];
    if (variant === 'plate' || variant === 'hubcap' || variant === 'mantle') {
      p.shape(belt, MAT.leather.bs, 1.1); p.poly([[30.5, 64], [69.5, 64], [69.6, 65.6], [30.4, 65.6]], MAT.leather.lt);
      p.shape([[45, 63], [55, 63], [55, 71], [45, 71]], trim.bs, 0.9); p.rect(47.5, 65, 52.5, 69, MAT.leather.sh);
    }
  }
  for (const [x, y] of [[34, 42], [66, 42], [30, 32], [70, 32]]) if (variant === 'plate' || variant === 'hubcap' || variant === 'mantle') p.circ(x, y, 1.2, rarity !== 'common' ? trim.lt : m.lt, INK, 0.4);
  const tier = fin ? fin.level : 1;
  if (tier >= 2 || rar.filigree >= 1 || rarity === 'rare') {
    p.line(bez([28.5, 83], [40, 88.5], [60, 88.5], [71.5, 83], 16), trim.bs, 1.6);
  }
  if (tier >= 2 || rar.runes) rune(p, q => q, 50, 38, rarity === 'epic' ? '#e0b0ff' : '#ffd27a', 3.0, 2);
  if (variant === 'mantle') { // relic mantle: shoulder cape + crown crest
    p.poly(smooth([[24, 34], [50, 26], [76, 34], [80, 60], [70, 52], [30, 52], [20, 60]], 4), rgba('#5a1420', 0.92), INK, 1.4);
    p.poly([[42, 24], [44, 17], [47, 22], [50, 15], [53, 22], [56, 17], [58, 24]], MAT.gold.lt, INK, 1);
  }
  if (o.roots) { // Rootbound Hauberk
    for (const s of [-1, 1]) p.line(bez([50 + s * 4, 86], [50 + s * 14, 70], [50 + s * 8, 52], [50 + s * 18, 34], 14), '#6a7a3a', 1.6);
  }
  if (o.slag) { // Slagforged Cuirass: ember seams
    p.line(bez([34, 50], [42, 53], [58, 53], [66, 50], 12), rgba('#ff7a1a', 0.6), 3); p.line(bez([34, 50], [42, 53], [58, 53], [66, 50], 12), '#ffb347', 1);
  }
}

// ---------------------------------------------------------------- trinkets
function gemCols(r) { return { common: '#9aa3ad', uncommon: '#5fd08a', rare: '#4f9bff', epic: '#b45cff', legendary: '#ff6a3a' }[r] || '#9aa3ad'; }

function pendant(p, o) {
  const r = o.rarity || 'rare', m = MAT[r === 'epic' || r === 'legendary' ? 'gold' : 'brass'];
  p.arc(50, 27, 24, 23, 200, 340, m.bs, 1.6);
  p.circ(50, 35, 5, null, INK, 3.2); p.circ(50, 35, 4.4, null, m.lt, 1.4);
  const body = smooth([...bez([50, 38], [34, 46], [34, 70], [50, 86], 14).slice(0, -1), ...bez([50, 86], [66, 70], [66, 46], [50, 38], 14).slice(0, -1)], 3);
  p.shape(body, m.bs, 1.6);
  p.clip(body, q => { q.rect(30, 30, 46, 90, m.lt); q.rect(57, 30, 70, 90, m.sh); });
  const gem = gemCols(r), g = [[50, 48], [58, 60], [50, 76], [42, 60]];
  p.shape(g, shade(gem, 0.7), 1.2);
  p.poly([[50, 48], [42, 60], [50, 60]], gem); p.poly([[50, 48], [58, 60], [50, 60]], shade(gem, 1.25));
  p.poly([[50, 50], [46, 58], [50, 58]], '#ffffff'); p.poly([[50, 60], [42, 60], [50, 76]], shade(gem, 0.55));
}
function ring(p, o) {
  const r = o.rarity || 'rare', m = MAT[r === 'epic' || r === 'legendary' ? 'gold' : r === 'common' ? 'iron' : 'brass'];
  const band = ellipsePts(50, 58, 26, 28);
  p.shape(band, m.bs, 1.6);
  p.clip(band, q => { q.circ(44, 50, 24, m.lt); q.circ(58, 68, 22, m.sh); });
  p.shape(ellipsePts(50, 58, 17, 19), '#0d0908', 1.4);
  p.arc(50, 58, 17, 19, 120, 240, shade(m.sh, 0.8), 1.2);
  // setting + gem
  p.shape([[40, 22], [60, 22], [64, 32], [50, 40], [36, 32]], m.bs, 1.4);
  const gem = gemCols(r);
  p.shape([[43, 24], [57, 24], [59, 31], [50, 36], [41, 31]], gem, 1.0);
  p.poly([[43, 24], [50, 24], [50, 30], [42, 30]], shade(gem, 1.3)); p.line([[45, 25.5], [48, 25.5]], '#ffffff', 1);
}
function tooth(p, o) {
  const r = o.rarity || 'rare', m = MAT[r === 'epic' || r === 'legendary' ? 'gold' : 'brass'];
  p.arc(50, 22, 22, 18, 200, 340, m.bs, 1.5);
  p.circ(50, 30, 3.6, null, INK, 2.6); p.circ(50, 30, 3.1, null, m.lt, 1.1);
  const t = smooth([[40, 34], [50, 31], [60, 34], [62, 46], [58, 60], [56, 84], [52, 86], [50, 66], [48, 86], [44, 84], [42, 60], [38, 46]], 4);
  p.shape(t, MAT.bone.bs, 1.6);
  p.clip(t, q => { q.rect(30, 20, 47, 90, MAT.bone.lt); q.rect(56, 20, 70, 90, MAT.bone.sh); });
  p.line([[44, 38], [56, 38]], MAT.bone.sh, 0.8);
  // wire wrap
  p.band([[41, 40], [59, 40], [59, 46], [41, 46]], m, 1.0);
}
function badge(p, o) {
  const r = o.rarity || 'rare', m = MAT[r === 'epic' || r === 'legendary' ? 'gold' : r === 'common' ? 'iron' : 'brass'];
  const pts = [];
  for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, rr = i % 2 ? 24 : 36; pts.push([50 + Math.cos(a) * rr, 54 + Math.sin(a) * rr]); }
  p.shape(pts, m.bs, 1.5);
  p.clip(pts, q => { q.circ(42, 46, 30, m.lt); q.circ(62, 66, 26, m.sh); });
  p.circ(50, 54, 19, shade(m.bs, 0.8), INK, 1.2);
  p.circ(50, 54, 16.5, null, m.lt, 0.8);
  // star
  const st = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 5 : 12; st.push([50 + Math.cos(a) * rr, 54 + Math.sin(a) * rr]); }
  p.shape(st, gemCols(r), 0.9);
  p.rrect(44, 12, 56, 20, 1.5, MAT.leather.bs, INK, 1.1);
}
function book(p, o) { // Hymn / Folio relics
  const col = o.tint || '#3a2a5a';
  p.shape([[26, 18], [72, 16], [74, 84], [28, 86]], shade(col, 0.8), 1.6);
  p.poly([[30, 21], [70, 19.5], [70, 26], [30, 27]], shade(col, 1.25));
  p.shape([[66, 20], [76, 20], [77, 82], [67, 83]], '#d8ccb0', 1.2);
  for (let i = 0; i < 5; i++) p.line([[68, 28 + i * 11], [75.5, 27.5 + i * 11]], '#9a8c70', 0.6);
  p.rrect(42, 36, 56, 62, 1, MAT.gold.bs, INK, 1.1);
  p.line([[49, 40], [49, 58]], MAT.gold.sp, 1.4); p.line([[44, 46], [54, 46]], MAT.gold.sp, 1.4);
  p.line([[26, 18], [28, 86]], MAT.gold.bs, 2);
}
function mirror(p, o) {
  p.band([[46, 70], [54, 70], [55, 94], [45, 94]], MAT.gold, 1.4);
  p.shape(ellipsePts(50, 42, 26, 32), MAT.gold.bs, 1.6);
  p.clip(ellipsePts(50, 42, 26, 32), q => { q.circ(42, 34, 24, MAT.gold.lt); });
  p.shape(ellipsePts(50, 42, 20, 26), '#8aa0b8', 1.2);
  p.clip(ellipsePts(50, 42, 20, 26), q => { q.poly([[34, 20], [46, 16], [40, 68], [30, 68]], '#c8d8e8'); q.line([[58, 24], [44, 60]], rgba('#ffffff', 0.8), 1.2); q.line([[54, 40], [49, 52]], '#3a4a60', 0.8); });
}
function hourglass(p, o) { // The Last Hour
  p.band([[30, 12], [70, 12], [70, 18], [30, 18]], MAT.gold, 1.4);
  p.band([[30, 82], [70, 82], [70, 88], [30, 88]], MAT.gold, 1.4);
  const g = [[35, 18], [65, 18], [53, 50], [65, 82], [35, 82], [47, 50]];
  p.shape(g, '#2a3a40', 1.5);
  p.clip(g, q => { q.poly([[38, 22], [62, 22], [52, 44], [48, 44]], '#e0c890'); q.poly([[40, 80], [60, 80], [54, 66], [46, 66]], '#e0c890'); q.line([[50, 46], [50, 70]], '#e0c890', 0.8); q.line([[38, 20], [44, 44]], rgba('#dff4ff', 0.6), 1.4); });
  p.line([[32, 16], [32, 84]], MAT.gold.bs, 2); p.line([[68, 16], [68, 84]], MAT.gold.bs, 2);
}
function thorn(p, o) {
  pendant(p, { rarity: 'legendary' });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p.poly([[50 + Math.cos(a) * 15, 62 + Math.sin(a) * 20], [50 + Math.cos(a + 0.3) * 22, 62 + Math.sin(a + 0.3) * 27], [50 + Math.cos(a + 0.45) * 14, 62 + Math.sin(a + 0.45) * 19]], '#4a6a2a', INK, 0.8); }
}

// ---------------------------------------------------------------- consumables & buffs
function potion(p) {
  p.shape([[44, 8], [56, 8], [55, 18], [45, 18]], MAT.wood.bs, 1.3);
  p.poly([[45.4, 9], [48.5, 9], [48, 17], [45.6, 17]], MAT.wood.lt);
  p.shape([[45, 17], [55, 17], [55, 32], [45, 32]], '#6a7a80', 1.3);
  const body = smooth([...bez([45, 30], [30, 36], [24, 52], [26, 66], 12).slice(0, -1), ...bez([26, 66], [28, 84], [38, 90], [50, 90], 12).slice(0, -1), ...bez([50, 90], [62, 90], [72, 84], [74, 66], 12).slice(0, -1), ...bez([74, 66], [76, 52], [70, 36], [55, 30], 12).slice(0, -1)], 3);
  p.shape(body, '#2a3a40', 1.6);
  p.clip(body, q => { q.rect(20, 50, 80, 95, MAT.glass.bs); q.rect(20, 50, 44, 95, MAT.glass.lt); q.rect(60, 50, 80, 95, MAT.glass.sh); q.line(bez([28, 50], [40, 52.5], [60, 47.5], [72, 50], 12), '#ff7a66', 1.2); });
  p.line(bez([33, 44], [30, 52], [30, 64], [34, 74], 12), rgba('#dff4ff', 0.8), 2.0);
  p.ell(38, 42, 2, 2, rgba('#dff4ff', 0.7));
  p.shape([[40, 60], [60, 60], [60, 74], [40, 74]], '#d8c8a0', 0.9);
  p.line([[44, 64], [56, 64]], '#5a3a20', 1.0); p.line([[44, 68], [53, 68]], '#5a3a20', 1.0);
  p.ell(50, 8, 4, 3, '#7a1820', INK, 0.8);
}
function bomb(p) {
  p.line(bez([52, 24], [56, 14], [64, 16], [66, 8], 16), '#c8b080', 1.8);
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, L = i % 2 === 0 ? 6 : 3.5; p.line([[66, 8], [66 + Math.cos(an) * L, 8 + Math.sin(an) * L]], '#ffb030', 1.2); }
  p.circ(66, 8, 2.2, '#fff2b0');
  p.shape([[44, 22], [56, 22], [57, 30], [43, 30]], MAT.brass.bs, 1.3); p.poly([[45, 23], [48, 23], [47.5, 29], [44.4, 29]], MAT.brass.lt);
  const body = ellipsePts(50, 58, 27, 27, 48);
  p.shape(body, MAT.iron.bs, 1.6);
  p.clip(body, q => { q.ell(41, 55, 21, 25, MAT.iron.lt); q.x.beginPath(); });
  p.clip(body, q => { q.x.beginPath(); q.x.ellipse(62, 66, 22, 26, 0, -20 * Math.PI / 180, 120 * Math.PI / 180); q.x.lineTo(62, 66); q.x.fillStyle = MAT.iron.sh; q.x.fill(); });
  p.ell(38.5, 42.5, 5.5, 4.5, rgba('#c9d2dc', 0.75));
  p.arc(50, 58, 27, 27, 20, 160, '#1a1c20', 1.4);
  for (let i = 0; i < 7; i++) { const an = (30 + i * 20) * Math.PI / 180; p.circ(50 + 26.2 * Math.cos(an), 58 + 26.2 * Math.sin(an), 1.3, MAT.brass.lt, INK, 0.4); }
}
const BUFF_COL = { courage: '#d8a030', wax: '#c8b890', oil: '#60a0d0', teeth: '#d0b040' };
function flask(p, o) {
  const fk = o.buff || 'courage', col = BUFF_COL[fk] || '#d8a030';
  p.shape([[45, 10], [55, 10], [54.5, 20], [45.5, 20]], MAT.wood.bs, 1.2);
  p.shape([[44, 19], [56, 19], [58, 36], [42, 36]], '#5a6a70', 1.2);
  const body = ellipsePts(50, 58, 25, 26, 48);
  p.shape(body, '#2a3a40', 1.6);
  p.clip(body, q => { q.rect(20, 52, 80, 90, shade(col, 0.8)); q.rect(20, 52, 44, 90, col); q.rect(62, 52, 80, 90, shade(col, 0.55)); });
  p.line(bez([34, 46], [31, 54], [32, 64], [36, 72], 12), rgba('#dff4ff', 0.8), 2.0);
  if (fk === 'courage') p.shape([[50, 58], [56, 66], [50, 76], [44, 66]], '#fff0c0', 0.8);
  else if (fk === 'wax') { p.rrect(46, 58, 54, 76, 1.5, '#f0e6c8', INK, 0.8); p.ell(50, 55.5, 1.5, 2.5, '#ffb030'); }
  else if (fk === 'oil') { p.circ(50, 66, 7, null, '#fff0c0', 1.4); p.line([[50, 62], [50, 66], [53, 68]], '#fff0c0', 1.2); }
  else p.shape([[44, 60], [56, 60], [54, 72], [50, 68], [46, 72]], '#fff0c0', 0.8);
}

// ---------------------------------------------------------------- workbench builds
function pouch(p, o) {
  const l = o.level || 0;
  p.shape(smooth([[30, 34], [50, 28], [70, 34], [76, 60], [70, 84], [50, 90], [30, 84], [24, 60]], 4), MAT.leather.bs, 1.6);
  p.clip(smooth([[30, 34], [50, 28], [70, 34], [76, 60], [70, 84], [50, 90], [30, 84], [24, 60]], 4), q => { q.rect(20, 20, 42, 95, MAT.leather.lt); q.rect(62, 20, 80, 95, MAT.leather.sh); });
  p.shape([[28, 30], [72, 30], [70, 44], [30, 44]], MAT.leather.sh, 1.3); // flap
  p.circ(50, 44, 2.4, MAT.brass.lt, INK, 0.8);
  p.line([[36, 24], [64, 24]], MAT.leather.lt, 3); // belt loop
  const n = [1, 2, 3][Math.min(2, l)];
  for (let i = 0; i < n; i++) { const x = 50 + (i - (n - 1) / 2) * 13; p.rrect(x - 4, 54, x + 4, 76, 2, MAT.glass.bs, INK, 1); p.rect(x - 2, 50, x + 2, 55, '#6a7a80'); p.rect(x - 3, 62, x + 3, 74, MAT.glass.lt); }
  if (l >= 2) p.line(bez([28, 80], [50, 88], [50, 88], [72, 80], 12), MAT.brass.bs, 1.4);
}
function lantern(p, o) {
  const l = o.level || 0, s = 1 + l * 0.08;
  p.glowDot(50, 56, 26 + l * 7, '#ffb050', 0.35 + l * 0.15);
  p.arc(50, 22, 12, 12, 180, 360, MAT.iron.lt, 1.6); // handle
  p.shape([[34, 30], [66, 30], [70, 38], [30, 38]], MAT.brass.bs, 1.4); // cap
  p.poly([[36, 31], [64, 31], [64, 33.5], [36, 33.5]], MAT.brass.lt);
  const glass = [[33, 38], [67, 38], [64, 78], [36, 78]];
  p.shape(glass, '#1a1208', 1.5);
  p.clip(glass, q => { q.glowDot(50, 58, 22, '#ffb84a', 0.95); });
  const fh = 12 * s;
  p.poly(smooth([[50, 60 - fh], [55, 54], [54, 64], [50, 68], [46, 64], [45, 54]], 4), '#ffcf6a');
  p.ell(50, 60, 2.4, 4.5, '#fff4c8');
  for (const x of [34, 50, 66]) p.line([[x, 38], [x === 50 ? 50 : x + (x < 50 ? 2 : -2), 78]], MAT.brass.sh, 1.2);
  p.shape([[32, 78], [68, 78], [66, 86], [34, 86]], MAT.brass.bs, 1.4);
  if (l >= 2) { p.band([[42, 24], [58, 24], [58, 30], [42, 30]], MAT.gold, 1.0); }
  if (l >= 3) rune(p, q => q, 50, 82, '#ffe0a0', 2.6, 2);
}
function bandolier(p, o) {
  const l = o.level || 0;
  p.line([[22, 18], [78, 84]], INK, 15); p.line([[22, 18], [78, 84]], MAT.leather.bs, 12); p.line([[23, 16.5], [79, 82.5]], MAT.leather.lt, 2);
  const n = [2, 3, 4][Math.min(2, l)];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = 22 + 56 * t, y = 18 + 66 * t; p.x.save(); p.x.translate(x, y); p.x.rotate(-0.1); p.rrect(-5, -9, 5, 9, 2, MAT.iron.bs, INK, 2.4); p.rect(-3.5, -7, -1, 7, MAT.iron.lt); p.rect(-2, -12, 2, -9, MAT.brass.bs); p.x.restore(); }
  p.rrect(44, 44, 56, 56, 2, MAT.brass.bs, INK, 1.2);
}
function plating(p, o) {
  const l = o.level || 0;
  cuirass(p, { rarity: l >= 2 ? 'rare' : 'common', finish: { level: l + 1 } }, 'plate');
  for (let i = 0; i < l; i++) { // extra riveted plates per level
    const y = 46 + i * 0; void y;
  }
  if (l >= 1) { p.shape([[24, 30], [36, 26], [37, 44], [25, 46]], MAT.iron.lt, 1.2); p.shape([[64, 26], [76, 30], [75, 46], [63, 44]], MAT.iron.bs, 1.2); }
  if (l >= 2) { p.shape([[30, 72], [44, 74], [43, 86], [29, 82]], MAT.steel.lt, 1.2); p.shape([[56, 74], [70, 72], [71, 82], [57, 86]], MAT.steel.bs, 1.2); }
  if (l >= 3) { for (const [x, y] of [[27, 36], [73, 36], [34, 78], [66, 78]]) p.circ(x, y, 1.4, MAT.gold.sp, INK, 0.5); rune(p, q => q, 50, 50, '#ffd27a', 3, 0); }
}
function kennel(p, o) {
  const l = o.level || 0;
  const house = [[22, 46], [50, 20], [78, 46], [74, 46], [74, 86], [26, 86], [26, 46]];
  p.shape(house, MAT.wood.bs, 1.6);
  p.clip(house, q => { q.rect(20, 20, 46, 90, MAT.wood.lt); q.rect(60, 20, 82, 90, MAT.wood.sh); for (let y = 52; y < 86; y += 7) q.line([[26, y], [74, y]], MAT.wood.sh, 0.7); });
  p.shape([[16, 48], [50, 14], [84, 48], [78, 50], [50, 22], [22, 50]], l >= 1 ? '#5a1e22' : '#3a2a26', 1.5); // roof
  p.shape(smooth([[38, 86], [38, 62], [50, 52], [62, 62], [62, 86]], 4), '#0a0706', 1.4); // door
  if (l >= 1) { p.circ(50, 38, 4, MAT.brass.bs, INK, 1); rune(p, q => q, 50, 38, '#ffe0a0', 2.2, 2); }
  if (l >= 2) { p.glowDot(50, 70, 16, '#3fe0ff', 0.5); p.line([[30, 86], [70, 86]], MAT.gold.bs, 1.6); }
}
function turret(p, o) {
  p.line([[50, 70], [36, 92]], INK, 5); p.line([[50, 70], [36, 92]], MAT.iron.bs, 2.6);
  p.line([[50, 70], [64, 92]], INK, 5); p.line([[50, 70], [64, 92]], MAT.iron.bs, 2.6);
  p.line([[50, 70], [50, 94]], INK, 5); p.line([[50, 70], [50, 94]], MAT.iron.sh, 2.6);
  p.shape(ellipsePts(50, 56, 20, 18), MAT.brass.bs, 1.6);
  p.clip(ellipsePts(50, 56, 20, 18), q => { q.circ(43, 49, 16, MAT.brass.lt); q.circ(60, 66, 14, MAT.brass.sh); });
  p.circ(50, 56, 7, MAT.iron.bs, INK, 1.2);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.rect(50 + Math.cos(a) * 19 - 1.5, 56 + Math.sin(a) * 17 - 1.5, 50 + Math.cos(a) * 19 + 1.5, 56 + Math.sin(a) * 17 + 1.5, MAT.brass.sh); }
  p.shape([[62, 50], [90, 48], [90, 56], [62, 58]], MAT.steel.bs, 1.4); p.line([[64, 51.5], [88, 50]], MAT.steel.sp, 0.9);
  p.circ(44, 46, 3, '#6ff5e4', INK, 0.8);
}
const BUILDS = { pouch, lantern, bombs: bandolier, plating, kennel, turret };

// ---------------------------------------------------------------- services: reroll
function rerollDie(p, o) {
  const r = o.rarity || 'rare', rar = rarStyle(r);
  aura(p, rar.glow, 0.35, 0, 50, 54, 44);
  // two dice, bone, with brass pips
  const die = (cx, cy, s, rot, pips) => {
    p.x.save(); p.x.translate(cx, cy); p.x.rotate(rot);
    p.shape([[-s, -s], [s, -s], [s, s], [-s, s]], MAT.bone.bs, 1.5);
    p.clip([[-s, -s], [s, -s], [s, s], [-s, s]], q => { q.rect(-s, -s, -s * 0.4, s, MAT.bone.lt); q.rect(s * 0.5, -s, s, s, MAT.bone.sh); });
    const P = { 1: [[0, 0]], 2: [[-s*.45, -s*.45], [s*.45, s*.45]], 3: [[-s*.45, -s*.45], [0, 0], [s*.45, s*.45]], 4: [[-s*.45, -s*.45], [s*.45, -s*.45], [-s*.45, s*.45], [s*.45, s*.45]], 5: [[-s*.45, -s*.45], [s*.45, -s*.45], [0, 0], [-s*.45, s*.45], [s*.45, s*.45]], 6: [[-s*.45, -s*.5], [s*.45, -s*.5], [-s*.45, 0], [s*.45, 0], [-s*.45, s*.5], [s*.45, s*.5]] }[pips];
    for (const [x, y] of P) p.circ(x, y, s * 0.15, '#3a2218');
    p.x.restore();
  };
  die(40, 58, 17, -0.25, 5); die(64, 44, 14, 0.3, 3);
  // circular arrow
  p.arc(50, 52, 38, 38, 200, 330, '#ffd36a', 2.4);
  p.poly([[80, 22], [88, 30], [76, 33]], '#ffd36a', INK, 1);
}
function temperMark(p, o) {
  // anvil + hammer behind the weapon, then weapon drawn by caller
  p.shape([[22, 70], [78, 70], [74, 78], [60, 80], [58, 88], [70, 90], [70, 94], [30, 94], [30, 90], [42, 88], [40, 80], [26, 78]], MAT.iron.bs, 1.5);
  p.poly([[24, 71], [76, 71], [75, 73], [25, 73]], MAT.iron.lt);
  p.poly([[78, 70], [92, 66], [80, 76]], MAT.iron.sh, INK, 1.2);
}

// ---------------------------------------------------------------- Wick (side view facing right)
const FUR = { sh: '#163a6e', bs: '#2a6cc0', lt: '#4f9be6', sp: '#9fd0ff' };
const FUR_D = { sh: '#0e2448', bs: '#1d4a8a', lt: '#2f6ab0', sp: '#5a96d8' };

function flameShape(cx, cy, s) {
  return [...bez([cx, cy - 30*s], [cx + 4*s, cy - 20*s], [cx + 11*s, cy - 14*s], [cx + 10*s, cy - 4*s], 10).slice(0, -1),
    ...bez([cx + 10*s, cy - 4*s], [cx + 9*s, cy + 6*s], [cx - 9*s, cy + 6*s], [cx - 10*s, cy - 4*s], 10).slice(0, -1),
    ...bez([cx - 10*s, cy - 4*s], [cx - 11*s, cy - 12*s], [cx - 6*s, cy - 16*s], [cx - 3*s, cy - 22*s], 8).slice(0, -1),
    ...bez([cx - 3*s, cy - 22*s], [cx - 2*s, cy - 26*s], [cx - 1*s, cy - 28*s], [cx, cy - 30*s], 4)];
}

// w = { collar, bite, nose, fetch, guard, howl } ranks
function wickPaint(p, w) {
  // GD-13 polish: the nose sits at the right edge, so scent rings used to be clipped off the canvas.
  // Shrink Wick slightly toward the lower-left for every Wick portrait (same framing at every rank) to leave room for the rings.
  p.x.save(); p.x.translate(1, 10); p.x.scale(0.88, 0.88);
  const collar = w.collar | 0, bite = w.bite | 0, nose = w.nose | 0, fetch = w.fetch | 0, guard = w.guard | 0, howl = !!w.howl;
  // howl: moon behind
  if (howl) {
    p.glowDot(80, 16, 20, '#cfe0ff', 0.55);
    p.circ(80, 16, 9, '#e8eeff'); p.circ(84, 13.5, 8, '#111a2e');
    for (const [x, y, r] of [[70, 8, 0.8], [90, 24, 0.7], [66, 20, 0.6]]) p.circ(x, y, r, '#ffffff');
  }
  // guard crest glow behind
  if (guard) p.glowDot(50, 56, 40 + guard * 3, '#7fb8ff', 0.18 + guard * 0.08);
  // tail flame
  const fl = flameShape(17, 50, 1.0);
  p.shape(fl, '#1fb8e8', 1.0); p.poly(flameShape(17, 51, 0.62), '#3fe0ff'); p.poly(flameShape(17, 52, 0.32), '#d8ffff');
  p.poly(smooth([[9, 40], [6, 32], [11, 36], [12, 42]], 5), '#3fe0ff');
  const stalk = bez([27, 58], [22, 56], [19, 54], [17, 52], 10);
  p.line(stalk, INK, 5.2); p.line(stalk, FUR_D.bs, 3.2);
  // far legs
  for (const [x, top] of [[37, 66], [64, 66]]) {
    p.shape([[x - 4, top], [x + 4.2, top], [x + 4, 86], [x - 3.6, 86]], FUR_D.bs, 1.3);
    p.poly([[x - 4.2, 84], [x + 4.6, 84], [x + 4.6, 88.5], [x - 4.2, 88.5]], FUR_D.sh);
  }
  // body
  const body = smooth([[30, 52], [36, 44], [50, 42], [64, 44], [72, 50], [72, 62], [66, 72], [50, 75], [36, 72], [28, 64]], 6);
  p.shape(body, FUR.bs, 1.6);
  p.clip(body, q => { q.poly([[24, 38], [76, 38], [76, 54], [24, 52]], FUR.lt); q.poly([[24, 66], [76, 64], [76, 80], [24, 80]], FUR.sh); q.poly([[30, 62], [70, 64], [70, 70], [30, 68]], '#3a82d4'); });
  p.clip(body, q => q.poly(smooth([[40, 66], [50, 69], [62, 66], [60, 73], [50, 75], [40, 72]], 5), '#6fb0ee'));
  for (const [x, y] of [[40, 43.5], [48, 42.5], [56, 43]]) p.line([[x, y + 1], [x + 2, y - 2.2], [x + 3.5, y + 0.6]], FUR.sp, 0.7);
  p.arc(37, 62, 9, 12, 60, 200, FUR.sh, 0.9);
  // fetch: saddle pouch on the back, bigger with rank
  if (fetch) {
    const s = 1 + (fetch - 1) * 0.18;
    p.line([[40, 45], [44, 72]], MAT.leather.sh, 2.2); // strap
    const bx0 = 46 - 7 * s, bx1 = 46 + 8 * s, by0 = 36 - 2 * s, by1 = 36 + 9 * s;
    p.rrect(bx0, by0, bx1, by1, 2, MAT.leather.bs, INK, 2.6);
    p.rect(bx0 + 0.8, by0 + 0.8, bx1 - 0.8, by0 + 3 * s, MAT.leather.lt);
    p.line([[bx0, by0 + 4 * s], [bx1, by0 + 4 * s]], MAT.leather.sh, 0.8);
    p.circ((bx0 + bx1) / 2, by0 + 4 * s, 1.2, MAT.brass.lt, INK, 0.5);
    if (fetch >= 2) { p.circ(bx1 - 2, by0 - 1.5, 2.4, '#e0a830', '#6a4810', 0.7); }
    if (fetch >= 3) { p.circ(bx1 - 6, by0 - 2.5, 2.2, '#e0a830', '#6a4810', 0.7); p.circ(bx0 + 1, by0 + 1, 1.6, '#b4bcc6', INK, 0.5); }
  }
  // guard: leather barding with a crest, more plates per rank
  if (guard) {
    const bard = smooth([[36, 45], [50, 42.5], [62, 45], [60, 60], [50, 64], [38, 60]], 4);
    p.shape(bard, MAT.leather.bs, 1.4);
    p.clip(bard, q => { q.rect(30, 40, 46, 66, MAT.leather.lt); q.rect(56, 40, 66, 66, MAT.leather.sh); });
    if (guard >= 2) { const pl = smooth([[40, 45], [50, 43.5], [58, 45], [57, 56], [50, 59], [41, 56]], 4); p.shape(pl, MAT.steel.bs, 1.1); p.clip(pl, q => q.rect(38, 42, 47, 60, MAT.steel.lt)); }
    // crest
    const cx = 49, cy = 52, cs = 0.8 + guard * 0.15;
    const cr = [[cx, cy - 5*cs], [cx + 4*cs, cy - 3.5*cs], [cx + 3.5*cs, cy + 1.5*cs], [cx, cy + 5*cs], [cx - 3.5*cs, cy + 1.5*cs], [cx - 4*cs, cy - 3.5*cs]];
    p.shape(cr, guard >= 3 ? MAT.gold.bs : '#1f4a6a', 1.0);
    p.line([[cx - 2*cs, cy], [cx - 0.5*cs, cy + 2*cs], [cx + 2.4*cs, cy - 2*cs]], '#bff4ff', 1.1);
    if (guard >= 3) p.line([[36, 45], [62, 45]], MAT.gold.lt, 1.0);
  }
  // near legs
  for (const [x, top] of [[43, 66], [70, 64]]) {
    const leg = smooth([[x - 4.6, top], [x + 4.6, top], [x + 4.2, 80], [x + 5, 86], [x - 4.4, 86.5], [x - 4.2, 78]], 4);
    p.shape(leg, FUR.bs, 1.4);
    p.clip(leg, q => q.rect(x - 5, top - 2, x - 1.2, 90, FUR.lt));
    p.clip(leg, q => q.rect(x + 2.4, top - 2, x + 6, 90, FUR.sh));
    p.shape(smooth([[x - 4.8, 83.5], [x + 5.4, 83.5], [x + 5.6, 87.5], [x - 4.8, 88]], 3), '#1a1a2a', 1.1);
    for (const k of [-1.6, 1.4]) p.line([[x + k, 85], [x + k, 87.6]], '#3a3a52', 0.6);
  }
  // ears
  const earL = smooth([[64, 32], [60, 14], [63, 8], [70, 20], [74, 27]], 5);
  const earR = smooth([[76, 27], [82, 9], [88, 6], [87, 20], [85, 30]], 5);
  for (const ear of [earL, earR]) p.shape(ear, FUR.bs, 1.5);
  p.poly(smooth([[64.5, 28], [62.5, 15], [64, 12], [68.5, 21], [71, 26]], 4), '#8a5aa8');
  p.poly(smooth([[78.5, 25], [83, 11], [86.2, 9.5], [85.2, 20], [83.5, 28]], 4), '#9a66b8');
  p.line([[64, 24], [66, 18]], '#c89ade', 0.6);
  // head
  const head = smooth([[62, 36], [66, 28], [76, 26], [84, 30], [88, 36], [95, 40], [97, 44], [92, 47], [86, 47], [80, 50], [70, 50], [63, 45]], 5);
  p.shape(head, FUR.bs, 1.6);
  p.clip(head, q => { q.rect(60, 24, 99, 36, FUR.lt); q.poly([[60, 45], [99, 45], [99, 54], [60, 54]], '#cfe6ff'); q.rect(60, 24, 68, 52, FUR.sh); });
  p.poly(smooth([(64, 42), (60, 48), (64, 52), (70, 50)].map(a => [a[0], a[1]]), 4), FUR.bs);
  p.line(bez([86, 46.5], [82, 48.5], [76, 49], [71, 48.5], 8), '#7aa8d8', 0.6);
  // nose
  p.shape(smooth([[93.5, 39.5], [97.2, 41.5], [96.5, 44.5], [93, 44], [92.4, 41]], 4), '#14101a', 0.8);
  p.ell(94.7, 41.2, 0.7, 0.6, '#6a6a80');
  if (nose) {
    p.glowDot(97, 42, 8 + nose * 4, '#8cf0ff', 0.25 + nose * 0.1);
    // GD-13 polish: bolder scent rings with a dark backing stroke so they read at small row-thumbnail size
    for (let i = 0; i < nose + 1; i++) { const rr = 4.2 + i * 3.4; p.arc(97, 42, rr, rr, -62, 62, rgba('#06121a', 0.75), 4.8); }
    for (let i = 0; i < nose + 1; i++) { const rr = 4.2 + i * 3.4; p.arc(97, 42, rr, rr, -62, 62, '#3fd8ff', 3.4); p.arc(97, 42, rr, rr, -62, 62, '#f0ffff', Math.max(1.6, 2.3 - i * 0.25)); }
    if (nose >= 2) for (const [x, y] of [[99, 31], [103, 46], [98, 53]]) p.circ(x, y, 1.3, '#d8fcff', '#06121a', 0.5);
  }
  // mouth / teeth
  if (howl) {
    p.shape(smooth([[86, 46], [90, 45], [92, 50], [88, 53], [85, 49]], 4), '#3a0c14', 1.0);
    p.poly([[86.5, 49.5], [90.5, 50.5], [89, 52.4], [87, 51.6]], '#d0485a');
    // sonic rings from the muzzle
    for (let i = 0; i < 3; i++) { const rr = 6 + i * 4.5; p.arc(93, 52, rr, rr, -20, 60, rgba('#cfe0ff', 0.8 - i * 0.22), 1.1); }
  } else if (bite) {
    p.line(bez([84, 46.5], [88, 48.5 + bite * 0.4], [92, 47.5], [94.5, 45.5], 8), INK, 1.1);
    // GD-13 polish: bigger, ink-outlined teeth so Biting Remark reads at small row-thumbnail size
    const tl = 2.2 + bite * 1.15;
    p.line([[85.4, 47.5], [94.0, 47.0]], '#2a0c12', 1.6);
    for (const x of [86.5, 89.5, 92.2]) p.shape([[x - 1.35, 47.4], [x + 1.35, 47.4], [x, 47.4 + tl]], '#fffdf4', INK, 0.75);
    if (bite >= 2) for (const x of [88, 91]) p.shape([[x - 1.15, 49.0 + bite * 0.2 + 1.0], [x + 1.15, 49.0 + bite * 0.2 + 1.0], [x, 47.2]], '#ffffff', INK, 0.7);
    if (bite >= 3) { p.line([[85, 45.5], [83, 44.5]], '#cfe6ff', 0.6); } // snarl crease
  } else {
    p.line(bez([85, 46.5], [88, 48], [92, 47.2], [94.5, 45.5], 8), INK, 1.0);
  }
  // eye
  if (howl) p.arc(81, 36, 4, 3, 200, 340, INK, 1.4);
  else {
    p.ell(81.25, 36.25, 3.75, 3.75, '#0c0a10', INK, 0.6);
    p.ell(81.4, 36.3, 2.4, 2.5, guard ? '#ffcf5a' : nose ? '#b8fbff' : '#7ff0ff');
    p.ell(81.5, 36.4, 1.1, 1.8, '#0a0810');
    p.circ(80.2, 35, 0.8, '#ffffff');
  }
  p.line([[77, 31.5], [84.5, 30.8]], FUR.sh, 1.2);
  // collar
  if (collar) {
    const strap = [[66, 46.6], [80.5, 51.3], [79.2, 57.2], [64.8, 52.4]];
    p.shape(strap, MAT.leather.bs, 1.3); p.line([[66, 48.2], [80, 52.7]], MAT.leather.lt, 0.8);
    for (let i = 0; i < collar + 1; i++) { const x = 67.6 + i * 3.6, y = 48.3 + i * 1.15; p.circ(x, y, 1.1, MAT.brass.sp, INK, 0.4); }
    const lx = 73.5, ly = 57, s = 1.35 + 0.2 * (collar - 1);
    p.glowDot(lx, ly + 5, 10 + collar * 4, '#ffb84a', 0.35 + collar * 0.12);
    p.line([[lx, ly - 2], [lx, ly + 1]], MAT.brass.lt, 0.9);
    const wdt = 5.2 * s, h = 7.5 * s;
    const cage = [[lx - wdt/2, ly + 1], [lx + wdt/2, ly + 1], [lx + wdt/2 + 0.6, ly + 1 + h], [lx - wdt/2 - 0.6, ly + 1 + h]];
    p.shape(cage, '#1a1208', 1.1);
    p.poly([[lx - wdt/2 + 0.7, ly + 1.8], [lx + wdt/2 - 0.7, ly + 1.8], [lx + wdt/2 - 0.3, ly + 0.6 + h], [lx - wdt/2 + 0.3, ly + 0.6 + h]], '#ffb84a');
    p.poly([[lx - 1.1*s, ly + 3], [lx + 1.1*s, ly + 3], [lx + 0.7*s, ly + h - 0.2], [lx - 0.7*s, ly + h - 0.2]], '#fff0b0');
    p.line([[lx - wdt/2 - 1.2, ly + 0.8], [lx + wdt/2 + 1.2, ly + 0.8]], MAT.brass.lt, 1.4);
    p.line([[lx - wdt/2 - 1.4, ly + 1.4 + h], [lx + wdt/2 + 1.4, ly + 1.4 + h]], MAT.brass.bs, 1.4);
    p.line([[lx, ly + 1.8], [lx, ly + 0.6 + h]], MAT.brass.sh, 0.6);
    if (collar >= 3) { // office crest on the strap
      p.shape([[70, 44], [73, 42.5], [76, 44], [75.5, 47.5], [73, 49], [70.5, 47.5]], MAT.gold.bs, 0.8);
    }
  } else {
    const strap = [[66, 47], [80, 51.5], [79.4, 54.2], [65.4, 49.8]];
    p.shape(strap, '#5a1a1e', 1.1); p.circ(73, 52, 1.5, MAT.brass.bs, INK, 0.5);
  }
  p.x.restore();
}

// ---------------------------------------------------------------- spec -> painting
const ARMOR_VARIANT = { 'Gauntlet': 'gauntlet', 'Vest': 'vest', 'Hubcap Plate': 'hubcap', 'Apron': 'apron' };
const UNIQUE_ART = {
  warden: { kind: 'weapon', base: 'Flail' }, cantor: { kind: 'trinket', base: 'Book', tint: '#4a2a5a' }, smelter: { kind: 'armor', base: 'Cuirass', slag: true },
  king: { kind: 'weapon', base: 'Hammer' }, briar: { kind: 'trinket', base: 'Thorn' }, rime: { kind: 'weapon', base: 'Fang' },
  astro: { kind: 'armor', base: 'Mantle' }, archivist: { kind: 'trinket', base: 'Book', tint: '#1f3a5a' }, prelate: { kind: 'weapon', base: 'Ember Fang' },
  gardener: { kind: 'armor', base: 'Cuirass', roots: true }, horologist: { kind: 'trinket', base: 'Hourglass' }, vanity: { kind: 'trinket', base: 'Mirror' },
  conductor: { kind: 'weapon', base: 'Baton' }, remnant: { kind: 'armor', base: 'Mantle' },
  psalmist: { kind: 'trinket', base: 'Ring', tint: '#e89eb8' }, cartographer: { kind: 'trinket', base: 'Hourglass', tint: '#d8a848' }, almoner: { kind: 'armor', base: 'Cuirass', tint: '#4a786c' }, quietus: { kind: 'armor', base: 'Mantle', tint: '#7c6a9c' }, palinodist: { kind: 'weapon', base: 'Cleaver', tint: '#9e2838' },
  regent: { kind: 'armor', base: 'Cuirass', tint: '#b87246' }, keening: { kind: 'trinket', base: 'Pendant', tint: '#dce4ff' }, keelwright: { kind: 'weapon', base: 'Hammer', tint: '#388e8a' }, lamplighter: { kind: 'trinket', base: 'Pendant', tint: '#ffc254' }, colophon: { kind: 'trinket', base: 'Book', tint: '#e6b84c' },
};
const TRINKETS = { 'Ring': ring, 'Lucky Tooth': tooth, 'Badge': badge, 'Pendant': pendant, 'Book': book, 'Mirror': mirror, 'Hourglass': hourglass, 'Thorn': thorn };

// Detect the archetype from a generated item name ("Furious Cleaver of Late Fees" -> "Cleaver").
export function archetypeOf(item) {
  if (!item) return null;
  if (item.unique && UNIQUE_ART[item.unique]) return UNIQUE_ART[item.unique].base;
  const n = String(item.name || '');
  const list = item.kind === 'weapon' ? ['Saw-Pipe', 'Cleaver', 'Shovel', 'Rebar', 'Pipe']
    : item.kind === 'armor' ? ['Hubcap Plate', 'Gauntlet', 'Vest', 'Apron', 'Cuirass', 'Mantle', 'Hauberk']
    : ['Lucky Tooth', 'Pendant', 'Badge', 'Ring'];
  for (const b of list) if (n.includes(b)) return b === 'Hauberk' ? 'Cuirass' : b;
  if (/flail/i.test(n)) return 'Flail';
  return item.kind === 'weapon' ? 'Saw-Pipe' : item.kind === 'armor' ? 'Vest' : 'Pendant';
}

export function specForItem(item, extra = {}) {
  if (!item) return { kind: 'empty' };
  const u = item.unique && UNIQUE_ART[item.unique];
  return { kind: item.kind, base: u ? u.base : archetypeOf(item), rarity: item.rarity || 'common', level: item.kind === 'weapon' ? (item.lvl || 1) : undefined,
    unique: item.unique || undefined, slag: u && u.slag, roots: u && u.roots, tint: u && u.tint, ...extra };
}

export const WICK_UPGRADE_IDS = ['bite', 'nose', 'fetch', 'guard', 'collar', 'howl'];
// Wick portrait spec: pass the whole H.wick rank object, plus optional "preview" {id, rank} to show the next rank.
export function wickSpec(ranks = {}, preview = null) {
  const w = {}; for (const id of WICK_UPGRADE_IDS) w[id] = ranks[id] | 0;
  if (preview && preview.id) w[preview.id] = preview.id === 'howl' ? 1 : (preview.rank | 0);
  return { kind: 'wick', wick: w, focus: preview ? preview.id : undefined };
}

function paintSpec(p, s) {
  const kind = s.kind;
  if (kind === 'empty') { p.circ(50, 50, 26, null, '#4a4038', 1.5); return; }
  if (kind === 'wick') {
    const w = s.wick || {};
    if (w.howl) { /* moon painted inside */ }
    wickPaint(p, w);
    return;
  }
  if (kind === 'weapon' || kind === 'armor' || kind === 'trinket') {
    const rar = rarStyle(s.rarity);
    const fin = kind === 'weapon' ? weaponFinish(s.level || 1) : null;
    let glow = rar.glow, ga = rar.glowA, rays = rar.rays;
    if (fin && fin.level >= 7 && ga < 0.45) { glow = fin.shock ? '#9fd8ff' : '#ff8a3c'; ga = 0.45; rays = 8; }
    if (s.service === 'temper') { ga = Math.max(ga, 0.5); }
    aura(p, glow, ga, rays, 50, 50, 47, 7);
    if (s.service === 'temper') temperMark(p, s);
    if (kind === 'weapon') (WEAPONS[s.base] || sawPipe)(p, { rarity: s.rarity, finish: fin });
    else if (kind === 'armor') {
      const b = s.base || 'Vest';
      if (b === 'Mantle') cuirass(p, { rarity: s.rarity }, 'mantle');
      else if (b === 'Cuirass') cuirass(p, { rarity: s.rarity, slag: s.slag, roots: s.roots }, 'plate');
      else cuirass(p, { rarity: s.rarity }, ARMOR_VARIANT[b] || 'vest');
    } else (TRINKETS[s.base] || pendant)(p, { rarity: s.rarity, tint: s.tint });
    if (s.service === 'temper') { // upward chevrons: rarity goes up
      for (let i = 0; i < 2; i++) p.line([[82, 30 - i * 7], [88, 24 - i * 7], [94, 30 - i * 7]], i ? rgba('#ffe0a0', 0.7) : '#ffe0a0', 2.2);
    }
    if (s.service === 'reroll') { // small dice badge in the corner
      p.x.save(); p.x.translate(76, 76); p.x.scale(0.42, 0.42); p.x.rotate(0.2);
      p.shape([[-16, -16], [16, -16], [16, 16], [-16, 16]], MAT.bone.bs, 3); for (const [x, y] of [[-7, -7], [7, 7], [0, 0]]) p.circ(x, y, 2.8, '#3a2218');
      p.x.restore();
    }
    return;
  }
  if (kind === 'potion') { aura(p, '#d8342e', 0.28, 0); potion(p); return; }
  if (kind === 'bomb') { bomb(p); return; }
  if (kind === 'buff') { aura(p, BUFF_COL[s.buff] || '#d8a030', 0.3, 0); flask(p, s); return; }
  if (kind === 'build') { const f = BUILDS[s.build] || pouch; if (s.build === 'lantern') { /* glow inside */ } f(p, { level: s.level || 0 }); return; }
  if (kind === 'reroll') { rerollDie(p, s); return; }
  if (kind === 'trophy') { // boss trophy before forging
    aura(p, '#ffa31a', 0.4, 8); p.circ(50, 40, 18, MAT.gold.bs, INK, 1.6); p.circ(50, 40, 13, MAT.gold.lt, MAT.gold.sh, 1);
    rune(p, q => q, 50, 40, '#fff0b0', 6, 2); p.poly([[40, 54], [47, 56], [44, 80], [36, 76]], '#7a1820', INK, 1.2); p.poly([[53, 56], [60, 54], [64, 76], [56, 80]], '#5a1420', INK, 1.2);
    return;
  }
}

// ---------------------------------------------------------------- canvas + cache
let canvasFactory = null;
export function setCanvasFactory(fn) { canvasFactory = fn; _canvasCache.clear(); _urlCache.clear(); }
function makeCanvas(w, h) {
  if (canvasFactory) return canvasFactory(w, h);
  // GD-13: prefer a DOM canvas because OffscreenCanvas has no toDataURL (thumbnails are cached as PNG data URLs).
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('itemart: no canvas available');
}
export function deviceDPR() { const d = (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1; return Math.max(1, Math.min(3, d)); }

const _canvasCache = new Map();
const _urlCache = new Map();
const CACHE_MAX = 400;
function lruSet(map, k, v) { map.set(k, v); if (map.size > CACHE_MAX) { const first = map.keys().next().value; map.delete(first); } return v; }

export function specKey(s) {
  if (!s) return 'none';
  const w = s.wick ? WICK_UPGRADE_IDS.map(id => s.wick[id] | 0).join('') : '';
  return [s.kind, s.base || '', s.rarity || '', s.level ?? '', s.build || '', s.buff || '', s.unique || '', s.service || '', w, s.tint || ''].join('|');
}

// Render (or fetch cached) portrait. cssPx = displayed CSS size; the backing store is cssPx * dpr.
export function portraitCanvas(spec, cssPx = 64, dpr = deviceDPR()) {
  const px = Math.max(8, Math.round(cssPx * dpr));
  const key = specKey(spec) + '@' + px;
  const hit = _canvasCache.get(key); if (hit) return hit;
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.setTransform(px / 100, 0, 0, px / 100, 0, 0);
  ctx.lineJoin = 'round';
  try { paintSpec(new Pen(ctx), spec || { kind: 'empty' }); } catch (e) { /* never break the station UI */ }
  return lruSet(_canvasCache, key, c);
}

export function portraitURL(spec, cssPx = 64, dpr = deviceDPR()) {
  const px = Math.max(8, Math.round(cssPx * dpr));
  const key = specKey(spec) + '@' + px;
  const hit = _urlCache.get(key); if (hit !== undefined) return hit;
  const c = portraitCanvas(spec, cssPx, dpr);
  let url = '';
  try { url = typeof c.toDataURL === 'function' ? c.toDataURL('image/png') : ''; } catch (e) { url = ''; }
  return lruSet(_urlCache, key, url);
}

// <img> markup for a row thumbnail. Uses the cached data-URL so re-rendering the list costs no redraw.
export function thumbImg(spec, cssPx = 36, cls = 'sthumb') {
  const url = portraitURL(spec, cssPx);
  if (!url) return '';
  return '<img class="' + cls + '" alt="" draggable="false" width="' + cssPx + '" height="' + cssPx + '" src="' + url + '">';
}

// Draw a portrait straight into an existing 2D context (e.g. a preview card canvas).
export function drawPortrait(ctx, spec, x, y, cssPx, dpr = deviceDPR()) {
  const c = portraitCanvas(spec, cssPx, dpr);
  ctx.drawImage(c, x, y, cssPx, cssPx);
}

export function clearArtCache() { _canvasCache.clear(); _urlCache.clear(); }
export function artCacheSize() { return { canvases: _canvasCache.size, urls: _urlCache.size }; }
