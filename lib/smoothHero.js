import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { blob } from './models.js?v=20261231a';

// Smooth cel-shaded hero models for Remnant (male Scrapper & female Lantern Vigil).
// Same rig interface as lib/chars.js makeHero / lib/heroF.js makeHeroF:
// { group, update, lamp, radius, arms:[{A,E},{A,E}], chest, head, hips, legs:[{L,K},{L,K}], weapon, saw, trailPts, smooth:true }
const PI = Math.PI;

export const HEROF_PALETTES = {
  oxblood: { coat: 0x321e22, coatD: 0x150f11, vest: 0x5c1f24, pants: 0x25272c, shirt: 0x3b3d45, cowl: 0xb81f24, trim: 0xffc81a, brass: 0xc49432, skin: 0xe2b39a, hair: 0x47190f, lip: 0xa86a60, eye: 0x3d6e52, boot: 0x18110f },
  ashen:   { coat: 0x3b4048, coatD: 0x1a1d21, vest: 0x27363d, pants: 0x202328, shirt: 0x4c5058, cowl: 0x1d938c, trim: 0xffc81a, brass: 0xb8bcc4, skin: 0x8c5a3c, hair: 0xe4ddd2, lip: 0x7e4a40, eye: 0x2a2018, boot: 0x141516 },
  ember:   { coat: 0x2c3324, coatD: 0x14170f, vest: 0x41291a, pants: 0x262620, shirt: 0x3e3a30, cowl: 0xe0661a, trim: 0xffc81a, brass: 0xc49432, skin: 0xc78f6b, hair: 0x141015, lip: 0x9c625a, eye: 0x5a3a1c, boot: 0x17120e },
};

const grad = (vals) => {
  const d = new Uint8Array(vals.length * 4);
  vals.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(d, vals.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
};
const G2 = grad([70, 222]);

function toon(color, o = {}) {
  const { rim = 0x8fb0ff, rimK = 0.55, emissive = 0x000000, side = THREE.FrontSide } = o;
  const m = new THREE.MeshToonMaterial({ color, gradientMap: G2, emissive, side });
  const rc = new THREE.Color(rim), f = v => v.toFixed(3);
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float fr=1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0); float rb=smoothstep(0.62,0.70,fr); totalEmissiveRadiance+=vec3(' + f(rc.r) + ',' + f(rc.g) + ',' + f(rc.b) + ')*rb*' + f(rimK) + '; }'
    );
  };
  m.customProgramCacheKey = () => 'smoothrim' + rim + '_' + rimK;
  m.userData.keep = true;
  return m;
}
const glow = (c) => {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.25) });
  m.userData.keep = true;
  return m;
};

// ---------- geometry helpers ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function X(geo, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  if (geo.index) geo = geo.toNonIndexed();
  for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a);
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  _e.set(rot[0], rot[1], rot[2]);
  _q.setFromEuler(_e);
  _m.compose(_p.set(pos[0], pos[1], pos[2]), _q, _s.set(scl[0], scl[1], scl[2]));
  geo.applyMatrix4(_m);
  return geo;
}

function lathe(prof, seg = 24, sx = 1, sz = 1) {
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0.0005, p[0]), p[1])), seg);
  g.scale(sx, 1, sz);
  g.computeVertexNormals();
  return g;
}

// Rounded vertical limb hanging DOWN from pivot (y = 0) to (y = -len) with smooth rounded caps
function limbGeo(len, rt, rb, seg = 18) {
  const prof = [];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const a = -PI / 2 + (i / n) * (PI / 2);
    prof.push([rb * Math.cos(a) + 0.0001, -len + rb * Math.sin(a)]);
  }
  prof.push([rt, 0]);
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * (PI / 2);
    prof.push([rt * Math.cos(a), rt * Math.sin(a)]);
  }
  return lathe(prof, seg);
}

const sph = (rx, ry, rz, seg = 20) => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66)).scale(rx, ry, rz);
const cap = (r, len, seg = 16) => new THREE.CapsuleGeometry(r, len, 5, seg);

function rbox(w, h, d, r = 0.04, s = 4) {
  const g = new THREE.BoxGeometry(w, h, d, s, s, s);
  const p = g.attributes.position, n = g.attributes.normal;
  const hx = Math.max(0, w / 2 - r), hy = Math.max(0, h / 2 - r), hz = Math.max(0, d / 2 - r);
  const v = new THREE.Vector3(), c = new THREE.Vector3(), qq = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    qq.copy(v).sub(c);
    if (qq.lengthSq() > 1e-10) {
      qq.normalize();
      v.copy(c).addScaledVector(qq, r);
      n.setXYZ(i, qq.x, qq.y, qq.z);
    }
  }
  return g;
}

function plate(w, h, d, bev = 0.012, curve = 1.2) {
  const s = new THREE.Shape();
  const rr = Math.min(w, h) * 0.22, x = -w / 2, y = -h / 2;
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y); s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr); s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -d / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), pz = p.getZ(i);
    p.setZ(i, pz - px * px * curve);
  }
  g.computeVertexNormals();
  return g;
}

function ribbon(w0, w1, L, thick = 0.014, arch = 0.012, segs = 6, axis = 'z') {
  const pos = [], idx = [], uv = [];
  const NX = 4;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, w = (w0 + (w1 - w0) * t) / 2;
    for (let j = 0; j <= NX; j++) {
      const u = j / NX * 2 - 1;
      for (const th of [thick / 2, -thick / 2]) {
        const a = (1 - u * u) * arch + th;
        if (axis === 'z') pos.push(u * w, a, -t * L);
        else pos.push(u * w, -t * L, a);
        uv.push(j / NX, t);
      }
    }
  }
  const V = (NX + 1) * 2;
  for (let i = 0; i < segs; i++) for (let j = 0; j < NX; j++) {
    const a = i * V + j * 2, b = a + V;
    idx.push(a, b, a + 2, a + 2, b, b + 2);
    idx.push(a + 3, b + 3, a + 1, a + 1, b + 3, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function lock(r, L, seg = 12) {
  const prof = [[0.0005, 0]];
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const rad = r * Math.sin(t * PI * 0.85) * Math.pow(1 - t * 0.65, 0.5);
    prof.push([Math.max(0.0005, rad), t * L]);
  }
  prof.push([0.0005, L * 1.03]);
  return lathe(prof, seg);
}

const tor = (R, r, seg = 24) => new THREE.TorusGeometry(R, r, 10, seg);
const piv = (p, pos = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  p.add(g);
  return g;
};

class Batch {
  constructor() { this.m = new Map(); }
  add(parent, geo, mat, pos, rot, scl) {
    let pm = this.m.get(parent);
    if (!pm) this.m.set(parent, pm = new Map());
    let arr = pm.get(mat);
    if (!arr) pm.set(mat, arr = []);
    arr.push(X(geo, pos, rot, scl));
  }
  build() {
    for (const [parent, pm] of this.m) {
      for (const [mat, geos] of pm) {
        const mg = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
        mg.userData.keep = true;
        const m = new THREE.Mesh(mg, mat);
        m.castShadow = true;
        parent.add(m);
      }
    }
  }
}

// ================= MALE HERO (Flintlock / The Scrapper) =================
export function makeSmoothHeroM() {
  const g = new THREE.Group();
  g.userData.smooth = true;
  blob(g, 0.55);
  const B = new Batch();
  // Exact source hexes preserved for malePalColor (Classic / Ash / Bronze)
  const M = {
    jacket: toon(0x7a4b30), jacketD: toon(0x40291c), leather: toon(0x2d211a), pants: toon(0x56593b),
    boot: toon(0x241812), scarf: toon(0xcc2a26, { rim: 0xff8a78, rimK: 0.6, side: THREE.DoubleSide }),
    skin: toon(0xd7a47c, { rim: 0xffd0b0, rimK: 0.35 }), hair: toon(0x1a120c),
    steel: toon(0x969ca4, { rim: 0xdbe6ff }), saw: toon(0xc4cbd4, { rim: 0xffffff, rimK: 0.7 }),
    gold: toon(0xd9a93a), hazard: toon(0xffc81a), tape: toon(0xa8a396),
    plate: toon(0x6e737a), rust: toon(0x92512c), roll: toon(0x7b4a45), dark: toon(0x100d0c),
    lens: glow(0x2ae8d8), lamp: glow(0xffb060), white: toon(0xf0ece0), strap: toon(0x40291c)
  };

  const hips = piv(g, [0, 0.98, 0]);
  B.add(hips, lathe([[0.02, -0.12], [0.15, -0.11], [0.2, -0.05], [0.205, 0.04], [0.18, 0.12], [0.02, 0.14]], 24, 1.08, 0.82), M.pants);
  B.add(hips, lathe([[0.2, 0.06], [0.215, 0.07], [0.215, 0.13], [0.2, 0.14]], 24, 1.08, 0.82), M.leather);
  B.add(hips, rbox(0.07, 0.06, 0.025, 0.012, 3), M.gold, [0, 0.1, 0.175]);
  B.add(hips, rbox(0.1, 0.13, 0.07, 0.032, 4), M.leather, [0.2, -0.01, 0.1], [0, 0.3, 0]);
  B.add(hips, rbox(0.09, 0.11, 0.07, 0.03, 4), M.leather, [-0.17, -0.02, 0.12], [0, -0.3, 0]);

  const flaps = [];
  for (const [a, mat, L] of [[0, M.jacketD, 0.32], [PI, M.roll, 0.28], [PI / 2, M.jacketD, 0.26], [-PI / 2, M.jacketD, 0.26]]) {
    const p = piv(hips, [Math.sin(a) * 0.2, 0.02, Math.cos(a) * 0.16], [0, a, 0]);
    B.add(p, ribbon(0.17, 0.14, L, 0.014, 0.012, 6, 'y'), mat);
    flaps.push(p);
  }

  const legs = [];
  for (const s of [-1, 1]) {
    const L = piv(hips, [0.115 * s, -0.04, 0]);
    B.add(L, limbGeo(0.44, 0.1, 0.08, 20), M.pants);
    const K = piv(L, [0, -0.44, 0]);
    B.add(K, sph(0.082, 0.08, 0.082, 18), M.pants);
    B.add(K, limbGeo(0.22, 0.078, 0.068, 18), M.pants);
    B.add(K, lathe([[0.06, -0.4], [0.085, -0.38], [0.09, -0.3], [0.082, -0.2], [0.078, -0.17]], 20), M.boot);
    B.add(K, lathe([[0.094, -0.2], [0.1, -0.19], [0.1, -0.165], [0.094, -0.155]], 20), M.leather);
    B.add(K, lathe([[0.0, -0.5], [0.07, -0.5], [0.085, -0.47], [0.08, -0.42], [0.06, -0.4]], 20, 0.95, 1.55), M.boot, [0, 0, 0.05]);
    B.add(K, sph(0.066, 0.05, 0.075, 16), M.boot, [0, -0.45, 0.2]);
    if (s > 0) B.add(K, plate(0.14, 0.13, 0.02, 0.012), M.steel, [0, 0, 0.08], [-0.1, 0, 0]);
    else for (const y of [-0.27, -0.33]) B.add(K, tor(0.083, 0.012, 20), M.tape, [0, y, 0], [PI / 2, 0, 0]);
    legs.push({ L, K });
  }

  const chest = piv(hips, [0, 0.1, 0]);
  B.add(chest, lathe([[0.02, 0.0], [0.16, 0.01], [0.18, 0.08], [0.175, 0.2], [0.2, 0.32], [0.225, 0.42], [0.21, 0.5], [0.14, 0.55], [0.07, 0.57]], 26, 1.15, 0.8), M.jacket);
  B.add(chest, lathe([[0.1, 0.5], [0.13, 0.52], [0.12, 0.56]], 22, 1.1, 0.85), M.jacketD);
  B.add(chest, plate(0.25, 0.25, 0.014, 0.014, 1.4), M.plate, [0.05, 0.38, 0.17], [0.12, 0, -0.08]);
  B.add(chest, plate(0.13, 0.08, 0.01, 0.01, 1.4), M.rust, [-0.02, 0.5, 0.168], [0.2, 0, 0.15]);
  B.add(chest, tor(0.2, 0.017, 26), M.leather, [0, 0.34, 0], [0, 0, 0.75], [1.12, 1.0, 0.82]);
  B.add(chest, lathe([[0.06, 0.52], [0.056, 0.6], [0.058, 0.66]], 18), M.skin);
  B.add(chest, lathe([[0.1, 0.53], [0.135, 0.55], [0.14, 0.6], [0.12, 0.64], [0.08, 0.65]], 24, 1.05, 0.95), M.scarf);

  const tails = [];
  for (const [x, n] of [[0.07, 4], [-0.06, 3]]) {
    let p = piv(chest, [x, 0.58, -0.13], [-0.55, 0, 0]);
    const chain = [];
    for (let i = 0; i < n; i++) {
      const w = 0.19 - i * 0.02;
      B.add(p, ribbon(w, i === n - 1 ? w * 0.55 : w - 0.02, 0.15, 0.014, 0.012, 5, 'z'), M.scarf);
      chain.push(p);
      p = piv(p, [0, 0, -0.15], [0.12, 0, 0]);
    }
    tails.push(chain);
  }

  B.add(chest, rbox(0.3, 0.36, 0.17, 0.07, 4), M.pants, [0, 0.33, -0.23]);
  B.add(chest, rbox(0.28, 0.13, 0.19, 0.055, 4), M.leather, [0, 0.5, -0.235]);
  B.add(chest, cap(0.075, 0.34, 16), M.roll, [0, 0.2, -0.33], [0, 0, PI / 2]);
  for (const x of [-0.1, 0.1]) B.add(chest, tor(0.08, 0.012, 18), M.leather, [x, 0.2, -0.33], [0, PI / 2, 0]);

  const lamp = piv(chest, [0.2, 0.5, -0.33]);
  B.add(lamp, lathe([[0.0, -0.1], [0.05, -0.1], [0.06, -0.08], [0.045, 0.05], [0.06, 0.07], [0.0, 0.1]], 8), M.dark);
  const lg = new THREE.Mesh(sph(0.042, 0.05, 0.042, 14), M.lamp);
  lg.position.y = -0.01;
  lamp.add(lg);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffb060, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  spr.scale.set(0.4, 0.4, 1);
  lamp.add(spr);

  const head = piv(chest, [0, 0.62, 0.01]);
  head.scale.setScalar(1.18);
  B.add(head, lathe([[0.0, -0.01], [0.06, 0.0], [0.085, 0.03], [0.1, 0.07], [0.118, 0.12], [0.124, 0.17], [0.11, 0.23], [0.07, 0.27], [0.0, 0.285]], 26, 1.0, 1.02), M.skin, [0, 0, 0.005]);
  B.add(head, sph(0.024, 0.03, 0.03, 14), M.skin, [0, 0.105, 0.125]);
  for (const s of [-1, 1]) {
    B.add(head, sph(0.028, 0.02, 0.012, 14), M.white, [0.048 * s, 0.15, 0.112]);
    B.add(head, sph(0.011, 0.013, 0.008, 12), M.dark, [0.048 * s, 0.15, 0.121]);
    B.add(head, sph(0.034, 0.009, 0.014, 10), M.hair, [0.048 * s, 0.176, 0.112], [0, 0, -0.18 * s]);
    B.add(head, sph(0.02, 0.032, 0.014, 10), M.skin, [0.122 * s, 0.13, 0.0]);
  }
  B.add(head, rbox(0.05, 0.008, 0.012, 0.004, 2), M.dark, [0, 0.06, 0.112]);
  B.add(head, sph(0.13, 0.1, 0.135, 24), M.hair, [0, 0.205, -0.012]);
  B.add(head, sph(0.11, 0.1, 0.1, 20), M.hair, [0, 0.14, -0.075]);
  const locks = [[0, 0.27, -0.02, -0.55, 0, 0.2], [0.075, 0.255, -0.04, -0.75, -0.45, 0.19], [-0.075, 0.255, -0.04, -0.75, 0.45, 0.19], [0.115, 0.21, -0.08, -1.25, -0.85, 0.17], [-0.115, 0.21, -0.08, -1.25, 0.85, 0.17], [0.035, 0.24, -0.11, -1.55, -0.2, 0.18], [-0.045, 0.23, -0.12, -1.65, 0.25, 0.17], [0.0, 0.17, -0.15, -2.1, 0, 0.15], [0.08, 0.17, -0.13, -1.9, -0.4, 0.15], [-0.08, 0.17, -0.13, -1.9, 0.4, 0.15]];
  for (const [x, y, z, rx, rz, L] of locks) B.add(head, lock(0.05, L, 12), M.hair, [x, y, z], [rx, 0, rz]);
  for (const [x, rz] of [[-0.06, 0.5], [0.0, 0.1], [0.065, -0.45]]) B.add(head, lock(0.034, 0.12, 10), M.hair, [x, 0.245, 0.1], [2.3, 0, rz]);
  for (const s of [-1, 1]) B.add(head, sph(0.03, 0.065, 0.034, 12), M.hair, [0.124 * s, 0.15, -0.02]);

  B.add(head, tor(0.143, 0.016, 26), M.strap, [0, 0.215, -0.005], [PI / 2 - 0.3, 0, 0]);
  for (const s of [-1, 1]) {
    B.add(head, lathe([[0.0, -0.022], [0.05, -0.022], [0.054, 0], [0.05, 0.022], [0.0, 0.022]], 20), M.gold, [0.06 * s, 0.245, 0.118], [-1.05 + PI / 2, 0, 0]);
    B.add(head, new THREE.CylinderGeometry(0.04, 0.04, 0.01, 18), M.lens, [0.06 * s, 0.262, 0.128], [-1.05 + PI / 2, 0, 0]);
  }

  const arms = [];
  for (const s of [-1, 1]) {
    const A = piv(chest, [0.29 * s, 0.5, 0]);
    B.add(A, sph(0.08, 0.08, 0.08, 18), s < 0 ? M.jacket : M.pants);
    B.add(A, limbGeo(0.29, 0.066, 0.054, 18), s < 0 ? M.jacket : M.pants);
    const El = piv(A, [0, -0.29, 0]);
    B.add(El, sph(0.056, 0.056, 0.056, 16), M.skin);
    B.add(El, limbGeo(0.27, 0.053, 0.044, 18), M.skin);
    if (s < 0) B.add(El, lathe([[0.058, -0.2], [0.064, -0.19], [0.064, -0.05], [0.058, -0.04]], 18), M.steel);
    else for (const y of [-0.07, -0.13, -0.19]) B.add(El, tor(0.05, 0.012, 18), M.tape, [0, y, 0], [PI / 2, 0, 0]);
    B.add(El, lathe([[0.0, -0.4], [0.03, -0.395], [0.044, -0.37], [0.046, -0.33], [0.04, -0.29], [0.046, -0.27]], 16, 1.0, 0.85), M.leather);
    B.add(El, cap(0.014, 0.035, 10), M.leather, [0.04 * s, -0.32, 0.03], [0.5, 0, 0.35 * s]);
    arms.push({ A, E: El });
  }

  B.add(arms[0].A, new THREE.SphereGeometry(0.2, 24, 12, 0, PI * 2, 0, PI / 2).scale(1.05, 0.72, 1.15), M.jacketD, [-0.04, 0.06, 0], [0, 0, 0.28]);
  B.add(arms[0].A, tor(0.2, 0.026, 28), M.hazard, [-0.04, 0.06, 0], [PI / 2, 0, 0.28], [1.05, 1.15, 0.7]);
  for (const z of [-0.08, 0.08]) B.add(arms[0].A, lock(0.036, 0.17, 12), M.steel, [-0.1, 0.15, z], [0, 0, -0.55 + PI]);
  B.add(arms[1].A, new THREE.SphereGeometry(0.115, 20, 10, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1.05), M.leather, [0.02, 0.04, 0], [0, 0, -0.2]);

  const w = piv(arms[1].E, [0, -0.325, 0.015], [-0.2, 0.5, 0]);
  B.add(w, new THREE.CylinderGeometry(0.03, 0.03, 1.12, 16), M.steel, [0, 0, 0.36], [PI / 2, 0, 0]);
  B.add(w, new THREE.CylinderGeometry(0.037, 0.037, 0.3, 16), M.leather, [0, 0, 0.0], [PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) B.add(w, tor(0.039, 0.008, 16), i % 2 ? M.tape : M.leather, [0, 0, -0.12 + i * 0.045]);
  B.add(w, sph(0.05, 0.05, 0.05, 14), M.rust, [0, 0, -0.15]);

  const saw = piv(w, [0, 0, 0.97], [0, 0.6, 0]);
  B.add(saw, new THREE.CylinderGeometry(0.27, 0.27, 0.028, 36), M.saw);
  B.add(saw, tor(0.27, 0.028, 36), M.dark, [0, 0, 0], [PI / 2, 0, 0]);
  B.add(saw, new THREE.CylinderGeometry(0.15, 0.15, 0.036, 24), M.steel);
  B.add(saw, new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), M.rust);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * PI * 2;
    B.add(saw, new THREE.ConeGeometry(0.034, 0.1, 6), i % 2 ? M.saw : M.steel, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [0, -a, -PI / 2 + 0.35]);
  }
  B.build();

  let ph = 0;
  function update(t, dt, move, rate) {
    ph += dt * (rate === undefined ? move * 9 : rate);
    const sw = Math.sin(ph) * 0.8 * move;
    legs[0].L.rotation.x = sw; legs[1].L.rotation.x = -sw;
    legs[0].K.rotation.x = Math.max(0, -Math.sin(ph + 0.6)) * 1.0 * move + 0.05;
    legs[1].K.rotation.x = Math.max(0, Math.sin(ph + 0.6)) * 1.0 * move + 0.05;
    const br = Math.sin(t * 2.2);
    hips.position.y = 0.98 + Math.abs(Math.cos(ph)) * 0.055 * move + br * 0.006;
    chest.rotation.x = 0.14 * move + br * 0.012;
    chest.rotation.y = -Math.sin(ph) * 0.14 * move;
    arms[0].A.rotation.x = -sw * 0.9 - 0.08 + br * 0.02;
    arms[0].E.rotation.x = -0.25 - Math.max(0, sw) * 0.4;
    arms[0].A.rotation.z = -0.08;
    arms[1].A.rotation.x = -0.35 + sw * 0.2;
    arms[1].E.rotation.x = -0.62;
    arms[1].A.rotation.z = 0.1;
    head.rotation.x = -0.08 * move + br * 0.01;
    head.rotation.y = Math.sin(t * 0.7) * 0.28 * (1 - move);
    saw.rotation.y = t * (1.5 + move * 5);
    tails.forEach((ch, k) => ch.forEach((p, i) => {
      p.rotation.x = (i ? 0.08 : -0.55 + move * 0.5) + Math.sin(t * (5 + k) + i * 0.9) * 0.1 * (0.4 + move);
      p.rotation.y = Math.sin(t * 2.5 + i * 0.7 + k) * 0.12 * (i + 0.5);
    }));
    flaps.forEach((p, i) => { p.rotation.x = Math.sin(ph + i) * 0.18 * move; });
  }
  update(0, 0, 0, 0);
  return { group: g, update, lamp, radius: 0.4, arms, chest, head, hips, legs, weapon: w, saw, trailPts: [0.85, 1.42], smooth: true };
}

// ================= FEMALE HERO (Vesper / The Lantern Vigil) =================
function glaiveBlade() {
  const s = new THREE.Shape();
  const q = (a, b, c, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]];
  const A = [0.02, 0.07], Bp = [0.16, 0.44], Cp = [0.6, 0.36];
  const N = 18;
  s.moveTo(0, -0.05); s.lineTo(A[0], A[1]);
  for (let i = 1; i <= N; i++) {
    const t = i / N, p = q(A, Bp, Cp, t), p0 = q(A, Bp, Cp, Math.max(0, t - 0.02)), p1 = q(A, Bp, Cp, Math.min(1, t + 0.02));
    let nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0];
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const tooth = (i % 2 === 1 && i < N - 1) ? 0.034 : 0;
    s.lineTo(p[0] + nx * tooth + (tooth ? (p1[0] - p0[0]) * 0.6 : 0), p[1] + ny * tooth + (tooth ? (p1[1] - p0[1]) * 0.6 : 0));
  }
  s.quadraticCurveTo(0.24, 0.29, 0.1, 0.02); s.lineTo(0.13, -0.05); s.lineTo(0.24, -0.17); s.lineTo(0.08, -0.09); s.lineTo(0, -0.05);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 3, curveSegments: 12 });
  g.translate(0, 0, -0.007); g.rotateY(-PI / 2); g.rotateZ(-PI / 2); g.computeVertexNormals();
  return g;
}

// Split coat panel into outer face (coat) and inner lining face (darkened coatD) so inner coat panels never glare tan
function coatPanelFaces(w0, w1, L, bend = 0.07, segs = 7) {
  const posOut = [], uvOut = [], idxOut = [];
  const posIn = [], uvIn = [], idxIn = [];
  const NX = 4;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, w = (w0 + (w1 - w0) * t) / 2;
    for (let j = 0; j <= NX; j++) {
      const u = j / NX * 2 - 1;
      const zBase = bend * t * t + (1 - u * u) * 0.025;
      posOut.push(u * w, -t * L, zBase + 0.007); uvOut.push(j / NX, t);
      posIn.push(u * w, -t * L, zBase - 0.007); uvIn.push(j / NX, t);
    }
  }
  const V = NX + 1;
  for (let i = 0; i < segs; i++) for (let j = 0; j < NX; j++) {
    const a = i * V + j, b = a + V;
    idxOut.push(a, b, a + 1, a + 1, b, b + 1);
    idxIn.push(a + 1, b + 1, a, a, b + 1, b);
  }
  const gOut = new THREE.BufferGeometry();
  gOut.setAttribute('position', new THREE.Float32BufferAttribute(posOut, 3));
  gOut.setAttribute('uv', new THREE.Float32BufferAttribute(uvOut, 2));
  gOut.setIndex(idxOut); gOut.computeVertexNormals();

  const gIn = new THREE.BufferGeometry();
  gIn.setAttribute('position', new THREE.Float32BufferAttribute(posIn, 3));
  gIn.setAttribute('uv', new THREE.Float32BufferAttribute(uvIn, 2));
  gIn.setIndex(idxIn); gIn.computeVertexNormals();

  return [gOut, gIn];
}

export function makeSmoothHeroF(opt = {}) {
  const P = { ...HEROF_PALETTES.oxblood, ...(typeof opt.palette === 'string' ? HEROF_PALETTES[opt.palette] : (opt.palette || {})) };
  const g = new THREE.Group();
  g.userData.smooth = true;
  blob(g, 0.55);
  const B = new Batch();
  const M = {
    coat: toon(P.coat, { rim: 0x706070, rimK: 0.3 }),
    coatD: toon(P.coatD, { rim: 0x4a3c42, rimK: 0.12 }),
    vest: toon(P.vest),
    pants: toon(P.pants),
    shirt: toon(P.shirt),
    cowl: toon(P.cowl, { rim: 0xff8a78, rimK: 0.55, side: THREE.DoubleSide }),
    trim: toon(P.trim),
    brass: toon(P.brass),
    skin: toon(P.skin, { rim: 0xffd0b0, rimK: 0.35 }),
    hair: toon(P.hair),
    lip: toon(P.lip),
    boot: toon(P.boot),
    steel: toon(0x9aa1aa, { rim: 0xdfe8ff }),
    blade: toon(0xa3adb8, { rim: 0xdfe8ff, rimK: 0.7 }),
    dark: toon(0x15100e),
    white: toon(0xf2eee6),
    iris: toon(P.eye),
    lens: glow(0x2ae8d8),
    lamp: glow(0xffb060),
    tape: toon(0xa5a398),
    hazard: toon(0xffc81a),
  };

  const hips = piv(g, [0, 1.0, 0]);
  B.add(hips, lathe([[0.02, -0.13], [0.14, -0.12], [0.19, -0.05], [0.195, 0.03], [0.17, 0.11], [0.02, 0.13]], 24, 1.05, 0.8), M.pants);
  B.add(hips, lathe([[0.19, 0.06], [0.205, 0.07], [0.205, 0.125], [0.19, 0.135]], 24, 1.08, 0.8), M.coatD);
  B.add(hips, rbox(0.07, 0.06, 0.02, 0.01, 3), M.brass, [0, 0.1, 0.16]);

  const tails = [];
  for (const a of [1.3, 1.95, 2.6, -2.6, -1.95, -1.3]) {
    const p = piv(hips, [Math.sin(a) * 0.2, 0.07, Math.cos(a) * 0.155], [0, a, 0]);
    const back = Math.max(0, -Math.cos(a));
    const L = 0.52 + back * 0.16;
    const [gOut, gIn] = coatPanelFaces(0.16, 0.2, L, 0.07);
    B.add(p, gOut, M.coat);
    B.add(p, gIn, M.coatD);
    const [tOut, tIn] = coatPanelFaces(0.2, 0.205, 0.035, 0.0, 2);
    B.add(p, tOut, M.trim, [0, -L + 0.035, 0.004]);
    B.add(p, tIn, M.coatD, [0, -L + 0.035, 0.004]);
    p.rotation.order = 'YXZ';
    p.rotation.x = -0.12;
    tails.push({ p, back, a });
  }

  const legs = [];
  for (const s of [-1, 1]) {
    const Lg = piv(hips, [0.098 * s, -0.05, 0]);
    B.add(Lg, limbGeo(0.46, 0.094, 0.072, 20), M.pants);
    const K = piv(Lg, [0, -0.46, 0]);
    B.add(K, sph(0.072, 0.072, 0.072, 16), M.pants);
    B.add(K, lathe([[0.052, -0.42], [0.07, -0.4], [0.074, -0.25], [0.072, -0.06]], 20), M.boot);
    B.add(K, lathe([[0.082, -0.1], [0.088, -0.09], [0.088, -0.055], [0.082, -0.045]], 20), M.coatD);
    for (const y of [-0.17, -0.25, -0.33]) {
      B.add(K, tor(0.072 + (y + 0.33) * 0.05, 0.011, 20), M.coatD, [0, y, 0], [PI / 2, 0, 0]);
      B.add(K, rbox(0.05, 0.04, 0.02, 0.012, 3), M.brass, [0.03 * s, y, 0.07]);
    }
    B.add(K, lathe([[0.0, -0.5], [0.065, -0.5], [0.078, -0.47], [0.072, -0.42], [0.055, -0.4]], 20, 0.95, 1.55), M.boot, [0, 0, 0.05]);
    B.add(K, sph(0.062, 0.048, 0.07, 16), M.boot, [0, -0.45, 0.18]);
    if (s < 0) B.add(K, plate(0.12, 0.13, 0.018, 0.012), M.steel, [0, 0.0, 0.072], [-0.1, 0, 0]);
    legs.push({ L: Lg, K });
  }

  const chest = piv(hips, [0, 0.1, 0]);
  B.add(chest, lathe([[0.02, 0.0], [0.14, 0.01], [0.15, 0.1], [0.16, 0.22], [0.19, 0.34], [0.205, 0.42], [0.18, 0.5], [0.11, 0.55], [0.06, 0.56]], 26, 1.1, 0.8), M.vest);
  B.add(chest, lathe([[0.15, 0.02], [0.16, 0.03], [0.16, 0.05], [0.15, 0.06]], 24, 1.1, 0.82), M.trim);
  for (let i = 0; i < 5; i++) {
    const y = 0.07 + i * 0.05;
    B.add(chest, sph(0.011, 0.011, 0.008, 10), M.brass, [-0.035, y, 0.15 + i * 0.004]);
    B.add(chest, sph(0.011, 0.011, 0.008, 10), M.brass, [0.035, y, 0.15 + i * 0.004]);
  }
  B.add(chest, lathe([[0.05, 0.5], [0.047, 0.58], [0.05, 0.64]], 16), M.skin);
  B.add(chest, rbox(0.17, 0.3, 0.07, 0.032, 4), M.coatD, [0, 0.3, -0.175]);
  B.add(chest, cap(0.035, 0.16, 14), M.brass, [0.11, 0.3, -0.2], [0, 0, 0.1]);
  B.add(chest, new THREE.SphereGeometry(0.3, 28, 12, PI - 0.55, PI + 1.1, 0, 1.05).scale(1.08, 0.95, 0.92), M.cowl, [0, 0.36, -0.02]);
  B.add(chest, lathe([[0.1, 0.52], [0.14, 0.55], [0.145, 0.6], [0.12, 0.64], [0.08, 0.65]], 24, 1.05, 0.95), M.cowl);
  B.add(chest, sph(0.16, 0.1, 0.11, 20), M.cowl, [0, 0.62, -0.13], [0.3, 0, 0]);
  B.add(chest, sph(0.055, 0.05, 0.045, 14), M.cowl, [-0.08, 0.52, 0.1]);

  const cowlTail = [];
  {
    let p = piv(chest, [-0.05, 0.55, -0.17], [0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const w = 0.17 - i * 0.025;
      B.add(p, ribbon(w, i === 3 ? w * 0.5 : w - 0.025, 0.15, 0.014, 0.012, 5, 'z'), M.cowl);
      cowlTail.push(p);
      p = piv(p, [0, 0, -0.15], [0.1, 0, 0]);
    }
  }

  const head = piv(chest, [0, 0.62, 0.01]);
  head.scale.setScalar(1.22);
  B.add(head, lathe([[0.0, -0.005], [0.045, 0.0], [0.07, 0.035], [0.095, 0.075], [0.11, 0.12], [0.113, 0.17], [0.1, 0.22], [0.06, 0.26], [0.0, 0.27]], 26, 1.0, 1.02), M.skin, [0, 0, 0.005]);
  for (const s of [-1, 1]) {
    B.add(head, sph(0.028, 0.016, 0.012, 12), M.white, [0.045 * s, 0.136, 0.104]);
    B.add(head, sph(0.012, 0.014, 0.008, 10), M.iris, [0.045 * s, 0.135, 0.113]);
    B.add(head, sph(0.03, 0.006, 0.01, 10), M.dark, [0.046 * s, 0.15, 0.108], [0, 0, -0.12 * s]);
    B.add(head, sph(0.028, 0.006, 0.01, 10), M.hair, [0.047 * s, 0.176, 0.106], [0, 0, -0.18 * s]);
    B.add(head, sph(0.018, 0.03, 0.014, 10), M.skin, [0.113 * s, 0.12, 0.0]);
  }
  B.add(head, sph(0.012, 0.026, 0.014, 10), M.skin, [0, 0.105, 0.122]);
  B.add(head, sph(0.02, 0.006, 0.008, 10), M.lip, [0, 0.064, 0.104]);
  B.add(head, sph(0.018, 0.007, 0.009, 10), M.lip, [0, 0.054, 0.102]);
  B.add(head, sph(0.124, 0.112, 0.13, 24), M.hair, [0, 0.188, -0.014]);
  B.add(head, sph(0.118, 0.12, 0.11, 20), M.hair, [0, 0.13, -0.062]);
  B.add(head, sph(0.11, 0.034, 0.06, 18), M.hair, [0.02, 0.232, 0.07], [0.35, 0, -0.28]);
  B.add(head, sph(0.075, 0.03, 0.05, 16), M.hair, [-0.055, 0.215, 0.088], [0.5, 0.3, 0.5]);
  B.add(head, sph(0.024, 0.095, 0.03, 12), M.hair, [-0.108, 0.115, 0.05], [0.1, 0, 0.1]);
  B.add(head, sph(0.026, 0.065, 0.03, 12), M.hair, [0.112, 0.14, 0.04], [0, 0, -0.1]);

  const braid = [];
  {
    let p = piv(head, [0, 0.15, -0.112], [0.55, 0, 0]);
    for (let i = 0; i < 7; i++) {
      const r = 0.044 - i * 0.003, sg = 0.082;
      B.add(p, sph(r, sg * 0.62, r * 0.9, 14), M.hair, [0.012, -sg * 0.3, 0], [0, 0, 0.4]);
      B.add(p, sph(r, sg * 0.62, r * 0.9, 14), M.hair, [-0.012, -sg * 0.75, 0], [0, 0, -0.4]);
      if (i === 3) B.add(p, tor(r * 0.85, 0.009, 16), M.brass, [0, -sg, 0], [PI / 2, 0, 0]);
      if (i === 6) {
        B.add(p, tor(r * 0.8, 0.012, 16), M.trim, [0, -sg, 0], [PI / 2, 0, 0]);
        B.add(p, lock(r * 0.95, 0.1, 12), M.hair, [0, -sg, 0], [PI, 0, 0]);
      }
      braid.push(p);
      p = piv(p, [0, -sg, 0], [-0.1, 0, 0]);
    }
  }

  B.add(head, new THREE.CylinderGeometry(0.033, 0.029, 0.032, 18), M.brass, [0.046, 0.137, 0.118], [PI / 2, 0, 0]);
  B.add(head, new THREE.CylinderGeometry(0.024, 0.024, 0.006, 18), M.lens, [0.046, 0.137, 0.136], [PI / 2, 0, 0]);
  B.add(head, tor(0.125, 0.011, 24), M.coatD, [0, 0.15, -0.005], [PI / 2, 0, -0.1]);

  const arms = [];
  for (const s of [-1, 1]) {
    const A = piv(chest, [0.265 * s, 0.5, 0]);
    B.add(A, sph(0.068, 0.068, 0.068, 18), M.shirt);
    B.add(A, limbGeo(0.28, 0.056, 0.048, 18), M.shirt);
    const El = piv(A, [0, -0.28, 0]);
    B.add(El, sph(0.048, 0.048, 0.048, 16), M.shirt);
    B.add(El, limbGeo(0.26, 0.047, 0.039, 18), M.skin);
    B.add(El, lathe([[0.05, -0.21], [0.057, -0.2], [0.057, -0.04], [0.05, -0.03]], 18), M.coat);
    B.add(El, tor(0.056, 0.01, 18), s < 0 ? M.trim : M.brass, [0, -0.05, 0], [PI / 2, 0, 0]);
    B.add(El, lathe([[0.0, -0.39], [0.028, -0.385], [0.04, -0.36], [0.042, -0.32], [0.038, -0.285]], 16, 1.0, 0.85), M.coatD);
    B.add(El, cap(0.014, 0.035, 10), M.coatD, [0.04 * s, -0.31, 0.03], [0.5, 0, 0.35 * s]);
    arms.push({ A, E: El });
  }

  for (let i = 0; i < 3; i++) {
    const r = 0.135 - i * 0.016, y = 0.05 - i * 0.05;
    const lp = piv(arms[1].A, [0.025 + i * 0.012, y, 0], [0, 0, -0.3 - i * 0.14]);
    B.add(lp, new THREE.SphereGeometry(r, 20, 10, 0, PI * 2, 0, PI * 0.55).scale(1.05, 0.65, 1.08), M.steel);
    if (i === 0) B.add(lp, tor(r, 0.014, 20), M.brass, [0, 0.01, 0], [PI / 2, 0, 0]);
  }
  B.add(arms[0].A, new THREE.SphereGeometry(0.09, 18, 9, 0, PI * 2, 0, PI / 2).scale(1, 0.6, 1.05), M.coatD, [-0.01, 0.03, 0], [0, 0, 0.2]);

  const lampP = piv(hips, [-0.24, 0.03, 0.08]);
  const lamp = piv(lampP, [0, -0.14, 0]);
  B.add(lamp, lathe([[0.0, -0.09], [0.046, -0.09], [0.056, -0.06], [0.042, 0.06], [0.052, 0.08], [0.0, 0.1]], 8), M.dark);
  const lg = new THREE.Mesh(sph(0.038, 0.048, 0.038, 14), M.lamp);
  lamp.add(lg);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffb060, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  spr.scale.set(0.36, 0.36, 1);
  lamp.add(spr);

  const w = piv(arms[1].E, [0, -0.32, 0.015], [-0.18, 0.45, 0]);
  B.add(w, new THREE.CylinderGeometry(0.024, 0.024, 1.62, 16), M.steel, [0, 0, 0.32], [PI / 2, 0, 0]);
  B.add(w, new THREE.CylinderGeometry(0.031, 0.031, 0.32, 16), M.coat, [0, 0, 0.0], [PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) B.add(w, tor(0.033, 0.007, 16), i % 2 ? M.tape : M.coat, [0, 0, -0.12 + i * 0.048]);
  B.add(w, sph(0.042, 0.042, 0.042, 12), M.brass, [0, 0, -0.49]);
  const saw = piv(w, [0, 0, 1.12]);
  B.add(saw, glaiveBlade(), M.blade);
  B.add(saw, rbox(0.05, 0.03, 0.13, 0.012, 3), M.hazard, [0.03, 0, 0.05]);
  B.build();

  let ph = 0;
  function update(t, dt, move, rate) {
    ph += dt * (rate === undefined ? move * 9 : rate);
    const sw = Math.sin(ph) * 0.75 * move;
    legs[0].L.rotation.x = sw; legs[1].L.rotation.x = -sw;
    legs[0].K.rotation.x = Math.max(0, -Math.sin(ph + 0.6)) * 1.0 * move + 0.05;
    legs[1].K.rotation.x = Math.max(0, Math.sin(ph + 0.6)) * 1.0 * move + 0.05;
    const br = Math.sin(t * 2.2);
    hips.position.y = 1.0 + Math.abs(Math.cos(ph)) * 0.05 * move + br * 0.006;
    hips.rotation.z = Math.sin(ph) * 0.045 * move;
    hips.rotation.y = Math.sin(ph) * 0.08 * move;
    chest.rotation.x = 0.12 * move + br * 0.012;
    chest.rotation.y = -Math.sin(ph) * 0.2 * move;
    arms[0].A.rotation.x = -sw * 0.9 - 0.06 + br * 0.02;
    arms[0].E.rotation.x = -0.22 - Math.max(0, sw) * 0.45;
    arms[0].A.rotation.z = -0.1;
    arms[1].A.rotation.x = -0.35 + sw * 0.2;
    arms[1].E.rotation.x = -0.62;
    arms[1].A.rotation.z = 0.12;
    head.rotation.x = -0.06 * move + br * 0.01;
    head.rotation.y = Math.sin(t * 0.7) * 0.26 * (1 - move) + Math.sin(ph) * 0.06 * move;
    for (const T2 of tails) {
      T2.p.rotation.x = -0.12 - T2.back * (0.1 + move * 0.4) - Math.abs(Math.sin(ph)) * 0.08 * move * (0.4 + T2.back) + Math.sin(t * 3 + T2.a * 2) * 0.03;
      T2.p.rotation.z = Math.sin(ph + T2.a) * 0.06 * move;
    }
    braid.forEach((p, i) => {
      p.rotation.x = (i ? -0.1 : 0.55 + move * 0.35) + Math.sin(t * 3.2 - i * 0.7) * 0.05 * (1 + move);
      p.rotation.z = Math.sin(t * 1.9 - i * 0.6 + ph * 0.5 * move) * 0.06 * (i + 1) * 0.5;
    });
    cowlTail.forEach((p, i) => {
      p.rotation.x = (i === 0 ? -1.35 + move * 0.35 : 0.18) + Math.sin(t * 4.2 + i * 0.8) * 0.12 * (i ? 1 : 0.3) * (0.5 + move);
      p.rotation.y = Math.sin(t * 2.1 + i * 0.6) * 0.14;
    });
    lampP.rotation.x = Math.sin(ph - 0.8) * 0.35 * move + Math.sin(t * 1.6) * 0.05;
  }
  update(0, 0, 0, 0);
  return { group: g, update, lamp, radius: 0.4, arms, chest, head, hips, legs, weapon: w, saw, trailPts: [1.15, 1.85], female: true, smooth: true };
}
