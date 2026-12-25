// REMNANT · THE REMAINDER (Endless Descent) — pure rules shared by the game and the leaderboard server.
// No imports, no DOM: the same file is copied into board/ so the server recomputes scores with identical maths.
export const LAST = 25;
export const bio = (d) => ((Math.max(1, d | 0) - 1) % LAST) + 1;           // biome (campaign floor) used for look, roster, boss
export const cycleOf = (d) => Math.floor((Math.max(1, d | 0) - 1) / LAST) + 1; // 1-based cycle number
// growth past depth 15, halved after depth 46 so runs end from mistakes rather than one-shots
export const excess = (d) => { d = d | 0; return d <= LAST ? 0 : d <= LAST + 31 ? d - LAST : 31 + (d - (LAST + 31)) * 0.5; };
// Depth 1-15 = the campaign rows exactly. Past 15 we continue from the Floor 15 row (no difficulty cliff when a cycle restarts).
export function descentRow(d, floorRow) {
  d = Math.max(1, d | 0);
  const r = { ...floorRow(Math.min(d, LAST)) };
  const e = excess(d);
  if (e > 0) {
    const creep = Math.pow(1.02, e);
    r.hp *= (1 + 0.45 * e / LAST) * creep;       // +45% per full cycle (smooth), plus 2%/depth creep
    r.dmg *= (1 + 0.25 * e / LAST) * creep;
    r.boss *= (1 + 0.5 * e / LAST);
    r.pack = floorRow(bio(d)).pack;                  // enemies per room stay at the biome's campaign calibration (phone draw-call budget, same rules on every platform); difficulty comes from HP/damage
    // elite chance stays at the Floor 15 row (0.45): each elite adds an aura mesh, so it is capped like the campaign
    r.gold *= 1 + 0.05 * e; r.xp *= 1 + 0.06 * e;
  }
  r.timer = Math.max(360, Math.round(r.timer * 0.6 - 4 * e));     // Descent clock: campaign x0.6, min 6:00; zero still ends the run
  return r;
}
// Mean base HP of the enemies a biome's roster spawns (measured by tools_gd7/roster.py). Past depth 15 the biome roster restarts at the weak end, so HP is scaled by
// ROSTER[15]/ROSTER[biome]: the average enemy at depth d+1 is never weaker than at depth d (no cliff at 15->16 or at any cycle restart).
export const ROSTER = { 1: 37.0, 2: 32.8, 3: 33.5, 4: 43.71, 5: 40.37, 6: 41.8, 7: 67.58, 8: 30.82, 9: 49.82, 10: 58.95, 11: 40.75, 12: 55.61, 13: 44.92, 14: 49.5, 15: 50.0, 16: 50.0, 17: 50.0, 18: 50.0, 19: 50.0, 20: 50.0, 21: 50.0, 22: 50.0, 23: 50.0, 24: 50.0, 25: 50.0 };
export const rosterMul = (d) => (d | 0) <= LAST ? 1 : (ROSTER[LAST] / ROSTER[bio(d)]);
// Boss base HP is per biome (warden 1400 ... Sovereign 7600); past depth 15 no boss may start below the Floor 15 boss
export const BOSS_BASE_MIN = 16500;
// "threat" readout: enemy HP versus the Floor 15 row (shown from depth 16)
export function threat(d, floorRow) { return descentRow(d, floorRow).hp / floorRow(LAST).hp; }

// ---- scoring: the client shows a preview, the server recomputes from the per-floor log ----
// entry: { d: depth, c: 1 if the stairs were taken, left: clock seconds left when leaving, g: grunt kills, m: minion kills, e: elite kills, b: boss kills, h: hits taken, ms: active ms on the floor, lvl }
export const clearPts = (d) => 1000 + 150 * d;
export function scoreEntry(x) {
  const d = Math.max(1, x.d | 0), mul = 1 + d / 20;
  const kills = ((x.g | 0) * 10 + (x.m | 0) * 15 + (x.e | 0) * 60 + (x.b | 0) * 400) * mul;
  let floors = 0, speed = 0, flawless = 0;
  if (x.c) { floors = clearPts(d); speed = Math.min(600, Math.max(0, x.left || 0) * d * 0.5); if (!(x.h | 0)) flawless = 0.1 * floors; }
  return { floors, kills, speed, flawless };
}
export function scoreRun(log) {
  const t = { floors: 0, kills: 0, speed: 0, flawless: 0 };
  for (const x of log) { const s = scoreEntry(x); t.floors += s.floors; t.kills += s.kills; t.speed += s.speed; t.flawless += s.flawless; }
  const total = Math.round(t.floors + t.kills + t.speed + t.flawless);
  return { total, floors: Math.round(t.floors + t.flawless), kills: Math.round(t.kills), speed: Math.round(t.speed) };
}
export const runStats = (log) => { let g = 0, e = 0, ms = 0, depth = 0; for (const x of log) { g += (x.g | 0) + (x.m | 0) + (x.e | 0) + (x.b | 0); e += x.e | 0; ms += x.ms | 0; if (x.c) depth = Math.max(depth, x.d | 0); else depth = Math.max(depth, x.d | 0); } return { kills: g, elites: e, ms, depth }; };

// ---- names ----
export const BAD = ['fuck','shit','cunt','bitch','nigg','fagg','whore','slut','rape','nazi','hitler','dick','cock','pussy','asshole','bastard','retard','penis','vagina','porn','sex','kkk','cum','twat','wank','tits','boob','jew','kike','spic','chink','tranny'];
export function normName(s) { return String(s == null ? '' : s).normalize('NFKD').replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 12); }
export function badName(s) { const t = String(s).toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, ''); return BAD.some(w => t.includes(w)); }
// "f*ck" style: a symbol may stand in for one letter of a listed word (at least half of its letters must still match)
export function symBad(s) { const t = String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't');
  for (const w of BAD) { for (let i = 0; i + w.length <= t.length; i++) { let real = 0, wild = 0, ok = true; for (let j = 0; j < w.length; j++) { const c = t[i + j]; if (c === w[j]) real++; else if (/[^a-z0-9]/.test(c)) wild++; else { ok = false; break; } } if (ok && wild >= 1 && real >= Math.ceil(w.length / 2)) return true; } }
  return false; }
export function cleanName(s, hero) { const n = normName(s); if (n.length >= 3 && !badName(n) && !symBad(s)) return n; return hero === 'f' ? 'VESPER' : 'FLINTLOCK'; }
