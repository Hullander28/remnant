import * as THREE from 'three';
// Weapon trail: a smooth (Catmull-Rom) additive smear swept by the weapon tip. One draw call.
export class SwingTrail {
  constructor({ color = 0xfff6d8, edge = 0xff8c2e, N = 12, SUB = 5, life = 0.16 } = {}) {
    this.N = N; this.SUB = SUB; this.lifeT = life; this.s = [];
    const V = (N - 1) * SUB + 1; this.V = V;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(V * 2 * 3);
    this.col = new Float32Array(V * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const idx = [];
    for (let i = 0; i < V - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    this.c1 = new THREE.Color(color); this.c2 = new THREE.Color(edge);
  }
  add(a, b, strength = 1) {
    this.s.unshift({ a: a.clone(), b: b.clone(), life: 1, k: strength });
    if (this.s.length > this.N) this.s.pop();
  }
  clear() { this.s.length = 0; this.mesh.visible = false; }
  update(dt) {
    for (const q of this.s) q.life -= dt / this.lifeT;
    while (this.s.length && this.s[this.s.length - 1].life <= 0) this.s.pop();
    this.build();
  }
  build() {
    const S = this.s, n = S.length;
    if (n < 2) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const SUB = this.SUB; let v = 0; const P = this.pos, C = this.col;
    const cr = (p0, p1, p2, p3, t, o) => {
      const t2 = t * t, t3 = t2 * t;
      for (const ax of ['x', 'y', 'z'])
        o[ax] = 0.5 * ((2 * p1[ax]) + (-p0[ax] + p2[ax]) * t + (2 * p0[ax] - 5 * p1[ax] + 4 * p2[ax] - p3[ax]) * t2 + (-p0[ax] + 3 * p1[ax] - 3 * p2[ax] + p3[ax]) * t3);
      return o;
    };
    const A = {}, B = {}; const total = (n - 1) * SUB;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < (i === n - 2 ? SUB + 1 : SUB); j++) {
      const t = j / SUB; const i0 = Math.max(0, i - 1), i3 = Math.min(n - 1, i + 2);
      cr(S[i0].a, S[i].a, S[i + 1].a, S[i3].a, t, A);
      cr(S[i0].b, S[i].b, S[i + 1].b, S[i3].b, t, B);
      const f = v / Math.max(1, total);
      const life = Math.max(0, S[i].life * (1 - t) + S[i + 1].life * t);
      const k = S[i].k * (1 - t) + S[i + 1].k * t;
      const I = Math.pow(1 - f, 1.15) * life * k;
      P.set([A.x, A.y, A.z], v * 6); P.set([B.x, B.y, B.z], v * 6 + 3);
      C.set([this.c2.r * I * 0.42, this.c2.g * I * 0.42, this.c2.b * I * 0.42], v * 6);
      const w = Math.min(1, I * 1.65);
      C.set([lerp3(this.c2.r, this.c1.r, w) * I * 1.65, lerp3(this.c2.g, this.c1.g, w) * I * 1.65, lerp3(this.c2.b, this.c1.b, w) * I * 1.65], v * 6 + 3);
      v++;
    }
    this.mesh.geometry.setDrawRange(0, Math.max(0, (v - 1) * 6));
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
const lerp3 = (a, b, t) => a + (b - a) * t;
