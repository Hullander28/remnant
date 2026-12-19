// GD-11: Wick upgrades (6 upgrades, workbench WICK tab, 3D collar, scent trail, fetch, guard dog, howl).
import * as THREE from 'three';

export const WICK_IDS = ['bite', 'nose', 'fetch', 'guard', 'collar', 'howl'];

export const WICK_UPG = {
  bite: {
    name: 'Biting Remark',
    max: 3,
    btn: 'UPGRADE',
    desc: l => 'Wick bites +' + ((l + 1) * 30) + '% harder (total +' + ((l + 1) * 30) + '%, stacks with Kennel).',
    cost: [
      { gold: 180, mats: { bone: 4 } },
      { gold: 300, mats: { bone: 6, gear: 1 } },
      { gold: 420, mats: { bone: 8, gear: 2 } }
    ]
  },
  nose: {
    name: 'Nose for News',
    max: 3,
    btn: 'TRAIN',
    desc: l => 'Wick sniffs out hidden caches within ' + [8, 12, 16][l] + ' m. They glint cyan and show on the mini map.',
    cost: [
      { gold: 120, mats: { scrap: 3, cloth: 2 } },
      { gold: 190, mats: { scrap: 5, cloth: 3 } },
      { gold: 260, mats: { scrap: 6, cloth: 3 } }
    ]
  },
  fetch: {
    name: 'Fetch',
    max: 3,
    btn: 'TRAIN',
    desc: l => 'Wick trots to nearby gold and materials (' + [3, 4, 5][l] + ' m) and brings them to you.',
    cost: [
      { gold: 180, mats: { scrap: 5, bone: 3 } },
      { gold: 280, mats: { scrap: 7, bone: 4 } },
      { gold: 380, mats: { scrap: 9, bone: 5 } }
    ]
  },
  guard: {
    name: 'Guard Dog',
    max: 3,
    btn: 'TRAIN',
    desc: l => 'Below 30% health, Wick growls: attackers near you deal ' + [10, 15, 20][l] + '% less for 4 s. Once per 30 s.',
    cost: [
      { gold: 300, mats: { cloth: 5, gear: 2 } },
      { gold: 450, mats: { cloth: 7, gear: 3 } },
      { gold: 600, mats: { cloth: 9, gear: 4 } }
    ]
  },
  collar: {
    name: 'Collar of Office',
    max: 3,
    btn: 'FIT',
    req: H => (H.upg && H.upg.kennel || 0) >= 1,
    reqTxt: 'NEED KENNEL LV 1',
    desc: l => 'Brass lantern collar on Wick: your light radius +' + ((l + 1) * 8) + '% and +' + (l + 1) + ' armour.',
    cost: [
      { gold: 240, mats: { gear: 3, core: 1 } },
      { gold: 360, mats: { gear: 4, core: 1 } },
      { gold: 480, mats: { gear: 5, core: 2 } }
    ]
  },
  howl: {
    name: 'Howl at the Moon',
    max: 1,
    btn: 'LEARN',
    req: H => (H.wick && H.wick.bite || 0) >= 3,
    reqTxt: 'NEED BITING LV 3',
    desc: () => 'Mastery: once per floor below 25% health, Wick howls. Foes within 6 m flee for 2 s and you heal 8%.',
    cost: [
      { gold: 900, mats: { bone: 10, core: 2 } }
    ]
  }
};

export function cleanWick(o) {
  const out = { bite: 0, nose: 0, fetch: 0, guard: 0, collar: 0, howl: 0 };
  if (!o || typeof o !== 'object') return out;
  for (const id of WICK_IDS) {
    const v = o[id];
    if (isFinite(v)) out[id] = Math.max(0, Math.min(WICK_UPG[id].max, v | 0));
  }
  return out;
}

export function createWick(X) {
  let guardT = 0, guardCd = 0, howlUsed = false;
  let collarMesh = null;
  let scentLine = null, scentPos = null;
  let scentedCache = null;

  function rank(id) { return (X.H.wick && X.H.wick[id]) | 0; }

  function ensureCollar() {
    if (collarMesh || !X.pet || !X.pet.body) return;
    const geo = new THREE.TorusGeometry(0.16, 0.032, 6, 14);
    geo.userData.keep = true;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xd8a848, emissive: 0x8a5818, emissiveIntensity: 0.7,
      metalness: 0.75, roughness: 0.3
    });
    mat.userData.keep = true;
    collarMesh = new THREE.Mesh(geo, mat);
    collarMesh.position.set(0, 0.14, 0.22);
    collarMesh.rotation.x = Math.PI * 0.35;
    collarMesh.visible = false;
    X.pet.body.add(collarMesh);
  }

  function ensureScent() {
    const sc = X.scene();
    if (!sc) return;
    if (scentLine && scentLine.parent === sc) return;
    scentPos = new Float32Array(12 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(scentPos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x8cf0ff, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    scentLine = new THREE.Line(geo, mat);
    scentLine.visible = false;
    scentLine.frustumCulled = false;
    sc.add(scentLine);
  }

  function resetFloor() {
    guardT = 0;
    guardCd = 0;
    howlUsed = false;
    scentLine = null;
    scentPos = null;
    scentedCache = null;
    syncVisuals();
  }

  function syncVisuals() {
    ensureCollar();
    if (collarMesh) collarMesh.visible = rank('collar') > 0;
  }

  function biteMul() { return 1 + 0.30 * rank('bite'); }
  function lightMul() { return 1 + 0.08 * rank('collar'); }
  function armor() { return rank('collar'); }
  function noseRange() { return [0, 8, 12, 16][rank('nose')] || 0; }
  function fetchRange() { return [0, 3, 4, 5][rank('fetch')] || 0; }

  function hurtMul(fromx, fromz) {
    if (guardT <= 0) return 1;
    const r = rank('guard');
    if (!r) return 1;
    if (Math.hypot(X.H.x - fromx, X.H.z - fromz) > 5.5) return 1;
    return 1 - [0, 0.10, 0.15, 0.20][r];
  }

  function onHeroHurt() {
    const H = X.H;
    if (H.hp <= 0) return;
    const gr = rank('guard');
    if (gr > 0 && guardCd <= 0 && H.hp < H.maxHp * 0.30) {
      guardT = 4;
      guardCd = 30;
      X.Audio.play('bite');
      X.burst(X.P.x, 0.8, X.P.z, 0x6ff0ff, 1.3, 0.35);
      X.toast('WICK GROWLS · GUARD DOG', 1.8);
    }
    const hr = rank('howl');
    if (hr > 0 && !howlUsed && H.hp < H.maxHp * 0.25) {
      howlUsed = true;
      const heal = Math.round(H.maxHp * 0.08);
      H.hp = Math.min(H.maxHp, H.hp + heal);
      let feared = 0;
      for (const e of X.enemies()) {
        if (e.dead || e === X.boss()) continue;
        if (Math.hypot(e.x - H.x, e.z - H.z) <= 6) {
          e.fearT = 2.0;
          if (e.tele && e.tele.g) e.tele.g.visible = false;
          feared++;
        }
      }
      X.Audio.play('roar');
      X.burst(X.P.x, 0.9, X.P.z, 0x8cf0ff, 2.4, 0.5);
      X.dmgNum(H.x, 2.3, H.z, '+' + heal + ' HP', 'heal');
      X.toast('WICK HOWLS AT THE MOON' + (feared ? ' · ' + feared + ' FEARED' : ''), 2.2);
    }
  }

  function update(dt) {
    if (guardT > 0) guardT = Math.max(0, guardT - dt);
    if (guardCd > 0) guardCd = Math.max(0, guardCd - dt);
    syncVisuals();
    const nr = noseRange();
    const caches = X.caches();
    scentedCache = null;
    if (nr > 0 && !X.inSafe() && caches && caches.length) {
      let best = null, bd = nr;
      for (const cc of caches) {
        if (cc.dead) continue;
        const d = Math.hypot(cc.x - X.H.x, cc.z - X.H.z);
        if (d < bd) { bd = d; best = cc; }
      }
      if (best) {
        scentedCache = best;
        if (!best.scented) {
          best.scented = true;
          if (best.gl && best.gl.material) best.gl.material.color.set(0x8cf0ff).multiplyScalar(2.4);
          X.toast('WICK SCENTS A HIDDEN CACHE', 1.6);
        }
        ensureScent();
        if (scentLine) {
          scentLine.visible = true;
          const x0 = X.P.x, z0 = X.P.z, x1 = best.x, z1 = best.z;
          const t = X.clock();
          for (let i = 0; i < 12; i++) {
            const u = i / 11;
            const wave = Math.sin(u * Math.PI) * 0.25 * Math.sin(t * 4 + u * 6);
            scentPos[i * 3] = x0 + (x1 - x0) * u + wave;
            scentPos[i * 3 + 1] = 0.22 + Math.sin(u * Math.PI) * 0.22;
            scentPos[i * 3 + 2] = z0 + (z1 - z0) * u - wave * 0.6;
          }
          scentLine.geometry.attributes.position.needsUpdate = true;
          scentLine.material.opacity = 0.45 + 0.25 * Math.sin(t * 5);
        }
      } else if (scentLine) {
        scentLine.visible = false;
      }
    } else if (scentLine) {
      scentLine.visible = false;
    }
  }

  function pickFetchTarget() {
    const fr = fetchRange();
    if (fr <= 0 || X.inSafe()) return null;
    const H = X.H, P = X.P;
    let best = null, bd = fr + 0.01;
    for (const d of X.matDrops()) {
      if (d.dead || d.t < 0.35) continue;
      const dh = Math.hypot(d.x - H.x, d.z - H.z);
      if (dh <= fr && dh < bd && Math.hypot(d.x - P.x, d.z - P.z) < 7.5) {
        bd = dh; best = { kind: 'mat', ref: d };
      }
    }
    for (const it of X.loot()) {
      if (it.dead || it.kind !== 'gold' || it.t < 0.25) continue;
      const dh = Math.hypot(it.x - H.x, it.z - H.z);
      if (dh <= fr && dh < bd && Math.hypot(it.x - P.x, it.z - P.z) < 7.5) {
        bd = dh; best = { kind: 'gold', ref: it };
      }
    }
    return best;
  }

  function benchRows(hasMats, payMats, costTxt, onBuy) {
    const H = X.H;
    const rows = [];
    for (const id of WICK_IDS) {
      const U = WICK_UPG[id];
      const l = rank(id);
      const max = l >= U.max;
      const c = max ? null : U.cost[l];
      const reqOk = !U.req || U.req(H);
      const afford = !max && reqOk && H.gold >= c.gold && hasMats(c.mats);
      const pips = ' ' + '●'.repeat(l) + '○'.repeat(U.max - l);
      rows.push({
        name: U.name + (U.max > 1 ? ' · ' + (max ? 'MAX' : 'Lv ' + l + ' → ' + (l + 1)) : (max ? ' · MAX' : '')) + pips,
        desc: max ? 'Fully trained.' : U.desc(l),
        price: max ? '' : c.gold,
        costHtml: max ? '' : costTxt(c.mats),
        cls: max ? 'done' : (!reqOk ? 'locked' : ''),
        btn: max ? 'MAX' : (l > 0 ? 'UPGRADE' : U.btn),
        why: !reqOk ? U.reqTxt : '',
        ok: afford,
        fn: () => {
          H.gold -= c.gold;
          payMats(c.mats);
          H.wick[id] = l + 1;
          syncVisuals();
          onBuy(id, U);
        }
      });
    }
    return rows;
  }

  return {
    rank, resetFloor, syncVisuals, biteMul, lightMul, armor, noseRange, fetchRange,
    hurtMul, onHeroHurt, update, pickFetchTarget, benchRows,
    get guardT() { return guardT; },
    get guardCd() { return guardCd; },
    get howlUsed() { return howlUsed; },
    get scentedCache() { return scentedCache; }
  };
}
