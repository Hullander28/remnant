// GD-11: Mid-floor events (6 events, none on F1, ~60% F2+, every other depth in The Remainder).
// Low draw-call budget (<= 6 meshes per event prop) so phone worst room stays <= 500 draw calls.
import * as THREE from 'three';

export const EVENT_IDS = ['vigil', 'will', 'tithe', 'cold', 'windfall', 'grave'];

export const EVENTS = {
  vigil: {
    id: 'vigil', minFloor: 2, color: 0xffc860, css: '#ffc860',
    title: 'CANDLE VIGIL',
    prompt: 'LIGHT THE VIGIL',
    sub: 'Eight candles, still warm. Someone kept this vigil and did not finish it.',
    a: { title: 'KEEP THE VIGIL', desc: 'Stand in the ring for 20 s while the candles draw enemies. Leave the ring and it fails.', reward: 'Reward: a gear drop one rarity higher + 2 Rune Shards', btn: 'BEGIN' },
    b: { title: 'SNUFF IT OUT', desc: 'Take the wax and walk away. Safe, small.', reward: 'Reward: 1 potion (or +15 gold if your pouch is full)', btn: 'LEAVE' }
  },
  will: {
    id: 'will', minFloor: 4, color: 0xc890ff, css: '#c890ff',
    title: 'LAST WILL',
    prompt: 'EXAMINE THE CHEST',
    sub: 'A sealed iron chest stamped with a violet wax crest. Its lock still hums.',
    a: { title: 'BREAK THE SEAL', desc: 'Open the chest and face a short ambush of elites.', reward: 'Reward: 1 rune find (duplicate becomes 5 Rune Shards)', btn: 'OPEN' },
    b: { title: 'LEAVE IT SEALED', desc: 'Pocket the loose coins on the lid and move on.', reward: 'Reward: +20 gold', btn: 'TAKE 20G' }
  },
  tithe: {
    id: 'tithe', minFloor: 2, color: 0xffd24a, css: '#ffd24a',
    title: 'TITHE OR TREAT',
    prompt: 'APPROACH THE SHRINE',
    sub: 'A brass offering bowl carved with ten notches. It asks a small share.',
    a: { title: 'PAY THE TITHE (40 GOLD)', desc: 'Drop 40 gold into the bowl for a floor-long blessing.', reward: 'Reward: +10% damage for the rest of this floor', btn: 'PAY 40G', goldCost: 40 },
    b: { title: 'WALK AWAY', desc: 'Keep your coin. Safe.', reward: 'Reward: nothing', btn: 'LEAVE' }
  },
  cold: {
    id: 'cold', minFloor: 3, color: 0x78e8ff, css: '#78e8ff',
    title: 'COLD CASE',
    prompt: 'INSPECT THE LAMP',
    sub: 'A survivor’s lantern frozen inside an iron cage. Its flame still flickers.',
    a: { title: 'FREE THE LAMP', desc: 'Defend the lamp for 15 s while the thaw draws foes.', reward: 'Reward: full potion refill + rare materials', btn: 'DEFEND' },
    b: { title: 'LEAVE IT FROZEN', desc: 'Do not disturb the frost.', reward: 'Reward: nothing', btn: 'LEAVE' }
  },
  windfall: {
    id: 'windfall', minFloor: 3, color: 0xffb84d, css: '#ffb84d',
    title: 'SECOND WINDFALL',
    prompt: 'INSPECT THE BELL',
    sub: 'A heavy bronze bell hanging over a cracked plinth. One strike will echo.',
    a: { title: 'RING THE BELL', desc: 'Summon a wave of enemies right now.', reward: 'Reward: gold ×1.5 on this floor’s remaining kills', btn: 'RING' },
    b: { title: 'LEAVE IT SILENT', desc: 'Let the hall stay quiet.', reward: 'Reward: nothing', btn: 'LEAVE' }
  },
  grave: {
    id: 'grave', minFloor: 5, color: 0x9be08a, css: '#9be08a',
    title: 'GRAVE SHIFT',
    prompt: 'EXAMINE THE MOUND',
    sub: 'Freshly turned earth with a tarnished spade stuck in the soil.',
    a: { title: 'DIG IT UP', desc: 'Pay 15% of your max health (non-lethal) to unearth the buried cache.', reward: 'Reward: 4–5 rare materials (gears, cores, bone, cloth)', btn: 'DIG' },
    b: { title: 'LEAVE IT BURIED', desc: 'Walk away untouched.', reward: 'Reward: nothing', btn: 'LEAVE' }
  }
};

export function createEvents(X) {
  let ev = null;       // { id, def, x, z, g, ring, glow, st:'ready'|'active'|'done', t, waveT, waveN, foes:[], dmgBonus:false, goldBonus:false }
  let cardOpen = false;
  let cardSel = 0;
  let floorDmgMul = 1;
  let floorGoldMul = 1;
  let cardEl = null;

  function ensureCard() {
    if (cardEl) return cardEl;
    cardEl = document.getElementById('evcard');
    if (cardEl) {
      cardEl.addEventListener('click', e => {
        if (!cardOpen) return;
        const row = e.target.closest && e.target.closest('[data-evopt]');
        if (row) {
          cardSel = +row.dataset.evopt;
          choose(cardSel);
          return;
        }
        if (e.target === cardEl) closeCard();
      });
    }
    return cardEl;
  }

  function reset() {
    if (ev && ev.g && ev.g.parent) ev.g.parent.remove(ev.g);
    ev = null;
    floorDmgMul = 1;
    floorGoldMul = 1;
    closeCard();
  }

  function buildProp(def, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const stone = new THREE.MeshStandardMaterial({ color: 0x3b3438, roughness: 0.85, metalness: 0.15 });
    const brass = new THREE.MeshStandardMaterial({ color: 0x8a6434, roughness: 0.4, metalness: 0.7 });
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(def.color).multiplyScalar(1.8),
      transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    // Base plinth (1 mesh)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.65, 8), stone);
    base.position.y = 0.325;
    g.add(base);
    // Top piece varies by event (1 mesh)
    let topGeo;
    if (def.id === 'will') topGeo = new THREE.BoxGeometry(0.76, 0.46, 0.52);
    else if (def.id === 'cold') topGeo = new THREE.OctahedronGeometry(0.34, 0);
    else if (def.id === 'windfall') topGeo = new THREE.ConeGeometry(0.34, 0.52, 8);
    else if (def.id === 'grave') topGeo = new THREE.BoxGeometry(0.65, 0.75, 0.16);
    else topGeo = new THREE.CylinderGeometry(0.46, 0.24, 0.34, 8);
    const top = new THREE.Mesh(topGeo, def.id === 'grave' ? stone : brass);
    top.position.y = def.id === 'grave' ? 0.62 : 0.82;
    g.add(top);
    // Flame / emblem glow (1 mesh)
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 6), glowMat);
    flame.position.y = 1.22;
    g.add(flame);
    // Ground ring (1 mesh) — 3 m for Candle Vigil, 2.2 m for Cold Case, 1.4 m marker for others
    const r = def.id === 'vigil' ? 3.0 : def.id === 'cold' ? 2.4 : 1.3;
    const ringMat = new THREE.MeshBasicMaterial({
      color: def.color, transparent: true, opacity: def.id === 'vigil' ? 0.82 : 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.08, r, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);
    X.scene().add(g);
    return { g, ring, flame, r };
  }

  function pickPool(floorN) {
    return EVENT_IDS.filter(id => floorN >= EVENTS[id].minFloor);
  }

  function spawn(floorN, isDescent, R, forceId) {
    reset();
    if (!forceId) {
      if (floorN < 2) return null; // Floor 1 stays learnable
      if (isDescent) {
        if (floorN % 2 !== 0) return null; // every other depth in The Remainder
      } else {
        if (R() > 0.60) return null; // ~60% of floors from F2+
      }
    }
    const pool = pickPool(Math.max(2, floorN));
    const id = forceId && EVENTS[forceId] ? forceId : pool[(R() * pool.length) | 0];
    const def = EVENTS[id];
    const W = X.W(), L = X.L();
    const rooms = (W && W.spawns ? W.spawns : []).filter(r => {
      const cx = r.x + r.w / 2, cz = r.z + r.h / 2;
      if (L && L.pit && Math.hypot(cx - L.pit.cx, cz - L.pit.cz) < 9) return false;
      if (L && L.start && cx > L.start.x && cx < L.start.x + L.start.w && cz > L.start.z && cz < L.start.z + L.start.h) return false;
      return true;
    });
    let ex = null, ez = null;
    if (forceId && (!rooms.length || X.H)) {
      // Try side rooms first; if forced and near hero is desired only if no side room found
    }
    const cand = rooms.slice();
    while (cand.length && ex === null) {
      const r = cand.splice((R() * cand.length) | 0, 1)[0];
      const cx = Math.floor(r.x + r.w / 2) + 0.5, cz = Math.floor(r.z + r.h / 2) + 0.5;
      if (X.cellFree(cx, cz)) { ex = cx; ez = cz; break; }
      for (let a = 0; a < 10; a++) {
        const tx = Math.floor(r.x + 1.5 + R() * Math.max(1, r.w - 3)) + 0.5;
        const tz = Math.floor(r.z + 1.5 + R() * Math.max(1, r.h - 3)) + 0.5;
        if (X.cellFree(tx, tz)) { ex = tx; ez = tz; break; }
      }
    }
    if (ex === null) return null;
    const prop = buildProp(def, ex, ez);
    ev = {
      id, def, x: ex, z: ez,
      g: prop.g, ring: prop.ring, flame: prop.flame, r: prop.r,
      st: 'ready', t: 0, dur: 0, waveT: 0, waveN: 0, foes: []
    };
    setTimeout(() => {
      if (ev && ev.st === 'ready' && !X.inSafe() && X.state() === 'play') {
        X.toast('✦ SOMETHING STIRS ON THIS FLOOR', 2.4);
      }
    }, 1500);
    return ev;
  }

  function nearHero() {
    if (!ev || ev.st !== 'ready' || X.inSafe()) return false;
    return Math.hypot(X.H.x - ev.x, X.H.z - ev.z) < 2.6;
  }

  function renderCard() {
    const el = ensureCard();
    if (!el || !ev) return;
    const d = ev.def;
    const canA = !d.a.goldCost || X.H.gold >= d.a.goldCost;
    const opts = [
      { o: d.a, ok: canA, col: d.css, ghost: false },
      { o: d.b, ok: true, col: '#c9b89a', ghost: true }
    ];
    el.innerHTML =
      '<div class="ev-box">' +
        '<div class="ev-ttl">' + d.title + '</div>' +
        '<div class="ev-sub">' + d.sub + '</div>' +
        opts.map((q, i) =>
          '<div class="ev-row' + (i === cardSel ? ' sel' : '') + (q.ok ? '' : ' off') + '" data-evopt="' + i + '" style="border-left-color:' + q.col + '">' +
            '<div class="ev-tx">' +
              '<div class="ev-nm">' + q.o.title + '</div>' +
              '<div class="ev-ds">' + q.o.desc + '</div>' +
              '<div class="ev-rw">' + q.o.reward + '</div>' +
            '</div>' +
            '<button class="ev-btn' + (q.ghost ? ' ghost' : '') + (q.ok ? '' : ' off') + '" type="button">' + (q.ok ? q.o.btn : 'NEED ' + q.o.goldCost + 'G') + '</button>' +
          '</div>'
        ).join('') +
        '<div class="ev-hint">↑↓ choose · ENTER / Ⓐ confirm · ESC / Ⓑ walk away (the event stays)</div>' +
      '</div>';
  }

  function openCard() {
    if (!ev || ev.st !== 'ready') return false;
    const el = ensureCard();
    if (!el) return false;
    cardOpen = true;
    cardSel = 0;
    renderCard();
    el.classList.add('show');
    X.Audio.play('ui');
    return true;
  }

  function closeCard() {
    cardOpen = false;
    const el = ensureCard();
    if (el) el.classList.remove('show');
  }

  function spawnWave(count, eliteCount) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      let sx = ev.x + Math.cos(ang) * 4.5, sz = ev.z + Math.sin(ang) * 4.5;
      if (!X.cellFree(sx, sz)) { sx = ev.x + Math.cos(ang) * 2.2; sz = ev.z + Math.sin(ang) * 2.2; }
      if (!X.cellFree(sx, sz)) { sx = ev.x; sz = ev.z; }
      const isEl = i < eliteCount;
      const type = isEl ? 'ghoul' : (i % 2 === 0 ? 'skitter' : 'ghoul');
      const e = X.spawnEventEnemy(type, sx, sz, isEl);
      if (e) { e.awake = true; e.st = 'chase'; out.push(e); }
    }
    return out;
  }

  function finishProp() {
    if (!ev) return;
    ev.st = 'done';
    if (ev.flame) ev.flame.visible = false;
    if (ev.ring) ev.ring.visible = false;
  }

  function choose(idx) {
    if (!ev || ev.st !== 'ready') { closeCard(); return; }
    const d = ev.def;
    if (idx === 0) {
      if (d.a.goldCost && X.H.gold < d.a.goldCost) {
        X.Audio.play('hurt');
        X.toast('NEED ' + d.a.goldCost + ' GOLD', 1.4);
        return;
      }
      closeCard();
      if (ev.id === 'vigil') {
        ev.st = 'active'; ev.t = 20; ev.dur = 20; ev.waveT = 0.6; ev.waveN = 0;
        X.Audio.play('levelup');
        X.burst(ev.x, 1.0, ev.z, 0xffc860, 2.0, 0.4);
        X.toast('CANDLE VIGIL · STAY IN THE RING FOR 20 s', 2.4);
      } else if (ev.id === 'will') {
        ev.st = 'active'; ev.t = 90;
        const elN = X.floorN() >= 7 ? 2 : 1;
        const tot = X.floorN() >= 7 ? 3 : 3;
        ev.foes = spawnWave(tot, elN);
        X.Audio.play('roar');
        X.burst(ev.x, 1.0, ev.z, 0xc890ff, 2.0, 0.4);
        X.toast('LAST WILL · DEFEAT THE AMBUSH', 2.2);
      } else if (ev.id === 'tithe') {
        X.H.gold -= d.a.goldCost;
        floorDmgMul = 1.10;
        finishProp();
        X.Audio.play('levelup');
        X.burst(ev.x, 1.0, ev.z, 0xffd24a, 1.6, 0.4);
        X.toast('TITHE PAID · +10% DAMAGE THIS FLOOR', 2.4);
      } else if (ev.id === 'cold') {
        ev.st = 'active'; ev.t = 15; ev.dur = 15; ev.waveT = 0.6; ev.waveN = 0;
        X.Audio.play('levelup');
        X.burst(ev.x, 1.0, ev.z, 0x78e8ff, 2.0, 0.4);
        X.toast('COLD CASE · DEFEND THE LAMP FOR 15 s', 2.4);
      } else if (ev.id === 'windfall') {
        floorGoldMul = 1.5;
        spawnWave(4, 1);
        finishProp();
        X.Audio.play('roar');
        X.burst(ev.x, 1.0, ev.z, 0xffb84d, 2.2, 0.45);
        X.toast('SECOND WINDFALL · GOLD ×1.5 THIS FLOOR', 2.4);
      } else if (ev.id === 'grave') {
        const loss = Math.max(1, Math.round(X.H.maxHp * 0.15));
        X.H.hp = Math.max(1, X.H.hp - loss);
        X.dmgNum(X.H.x, 2.2, X.H.z, '-' + loss, 'hero');
        const mats = ['gear', 'core', 'bone', 'cloth'];
        const n = 4 + (Math.random() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) X.dropMat(ev.x, ev.z, mats[i % mats.length]);
        finishProp();
        X.Audio.play('crate');
        X.burst(ev.x, 0.7, ev.z, 0x9be08a, 1.8, 0.4);
        X.toast('GRAVE SHIFT · BURIED CACHE UNEARTHED', 2.2);
      }
    } else {
      // Safe choice B
      closeCard();
      if (ev.id === 'vigil') {
        if (X.H.potions < X.H.potMax) {
          X.H.potions++;
          X.toast('VIGIL SNUFFED · +1 POTION', 2.0);
        } else {
          X.H.gold += 15;
          X.toast('VIGIL SNUFFED · +15 GOLD', 2.0);
        }
        X.Audio.play('pickup');
        finishProp();
      } else if (ev.id === 'will') {
        X.H.gold += 20;
        X.Audio.play('gold');
        X.toast('LAST WILL · +20 GOLD', 1.8);
        finishProp();
      } else {
        // Tithe / Cold / Windfall / Grave safe choice: walk away (leave event)
        X.Audio.play('ui');
        finishProp();
      }
    }
  }

  function key(c) {
    if (!cardOpen) return false;
    if (c === 'Escape' || c === 'Pad1') { closeCard(); return true; }
    if (c === 'ArrowUp' || c === 'ArrowDown' || c === 'KeyW' || c === 'KeyS' || c === 'Pad12' || c === 'Pad13') {
      cardSel = 1 - cardSel;
      renderCard();
      X.Audio.play('ui');
      return true;
    }
    if (c === 'Enter' || c === 'Space' || c === 'Pad0') {
      choose(cardSel);
      return true;
    }
    return false;
  }

  function update(dt) {
    if (!ev) return;
    if (ev.flame && ev.flame.visible) {
      const s = 0.88 + 0.16 * Math.sin(X.clock() * 9);
      ev.flame.scale.set(1, s, 1);
    }
    if (ev.st !== 'active') return;

    if (ev.id === 'vigil') {
      const d = Math.hypot(X.H.x - ev.x, X.H.z - ev.z);
      if (d > ev.r + 0.45) {
        finishProp();
        X.Audio.play('hurt');
        X.toast('VIGIL BROKEN · YOU LEFT THE RING', 2.2);
        return;
      }
      ev.t -= dt;
      ev.waveT -= dt;
      if (ev.waveT <= 0 && ev.waveN < 3) {
        ev.waveN++;
        ev.waveT = 6.5;
        spawnWave(2, ev.waveN === 3 ? 1 : 0);
      }
      if (ev.t <= 0) {
        finishProp();
        X.dropLoot(ev.x, ev.z, 0.55, Math.random() < 0.5 ? 'weapon' : 'armor');
        X.H.shards = (X.H.shards | 0) + 2;
        X.Audio.play('levelup');
        X.burst(ev.x, 1.0, ev.z, 0xffc860, 2.4, 0.5);
        X.dmgNum(ev.x, 2.4, ev.z, '+2 RUNE SHARDS', 'mat m-shard');
        X.toast('VIGIL KEPT · RARE GEAR + 2 RUNE SHARDS', 2.8);
      }
    } else if (ev.id === 'cold') {
      const d = Math.hypot(X.H.x - ev.x, X.H.z - ev.z);
      if (d > 7.5) {
        finishProp();
        X.Audio.play('hurt');
        X.toast('LAMP FROZE OVER · TOO FAR AWAY', 2.2);
        return;
      }
      ev.t -= dt;
      ev.waveT -= dt;
      if (ev.waveT <= 0 && ev.waveN < 2) {
        ev.waveN++;
        ev.waveT = 7.0;
        spawnWave(2, 0);
      }
      if (ev.t <= 0) {
        finishProp();
        X.H.potions = X.H.potMax;
        for (let i = 0; i < 3; i++) X.dropMat(ev.x, ev.z, X.rollMat(0.6));
        X.Audio.play('levelup');
        X.burst(ev.x, 1.0, ev.z, 0x78e8ff, 2.2, 0.5);
        X.toast('COLD CASE SOLVED · POTIONS FULL + MATERIALS', 2.6);
      }
    } else if (ev.id === 'will') {
      const alive = ev.foes.filter(e => !e.dead).length;
      if (alive === 0) {
        finishProp();
        X.grantEventRune();
        X.burst(ev.x, 1.0, ev.z, 0xc890ff, 2.4, 0.5);
      }
    }
  }

  function minimapPin() {
    if (!ev || ev.st === 'done') return null;
    return { x: ev.x, z: ev.z, color: ev.def.css };
  }

  function statusText() {
    if (!ev || ev.st !== 'active') return '';
    if (ev.id === 'vigil') return 'VIGIL · ' + Math.ceil(Math.max(0, ev.t)) + ' s';
    if (ev.id === 'cold') return 'DEFEND LAMP · ' + Math.ceil(Math.max(0, ev.t)) + ' s';
    if (ev.id === 'will') return 'AMBUSH · ' + ev.foes.filter(e => !e.dead).length + ' LEFT';
    return '';
  }

  return {
    reset, spawn, nearHero, openCard, closeCard, key, choose, update, minimapPin, statusText,
    dmgMul: () => floorDmgMul,
    goldMul: () => floorGoldMul,
    get current() { return ev; },
    get cardOpen() { return cardOpen; }
  };
}
