// Self-contained PC benchmark. Started only by ?benchmark=1 or the desktop --benchmark flag.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pct(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

function summarize(samples) {
  const dts = samples.map((s) => s.dt);
  const a = dts.slice().sort((x, y) => x - y);
  const avg = a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const low = pct(a, 0.99);
  const stalls = samples.filter((s) => s.dt > 33).map((s) => {
    const before = s.before || {};
    const after = s.after || {};
    const prev = new Set(before.names || []);
    const added = (after.names || []).filter((n) => !prev.has(n)).slice(0, 8);
    return {
      t: Math.round(s.t),
      ms: +s.dt.toFixed(1),
      programsBefore: before.programs ?? null,
      programsAfter: after.programs ?? null,
      texturesBefore: before.textures ?? null,
      texturesAfter: after.textures ?? null,
      lightsBefore: before.lights ?? null,
      lightsAfter: after.lights ?? null,
      added
    };
  });
  const late = samples.filter((s) => s.t >= 1000);
  return {
    frames: a.length,
    avgMs: +avg.toFixed(2),
    avgFps: +(avg > 0 ? 1000 / avg : 0).toFixed(1),
    low1Ms: +low.toFixed(2),
    low1Fps: +(low > 0 ? 1000 / low : 0).toFixed(1),
    maxMs: +(a.length ? a[a.length - 1] : 0).toFixed(2),
    over33: samples.filter((s) => s.dt > 33).length,
    over50: samples.filter((s) => s.dt > 50).length,
    over50After1s: late.filter((s) => s.dt > 50).length,
    stalls
  };
}

async function waitUntil(fn, ms, label) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    if (fn()) return true;
    await sleep(40);
  }
  throw new Error('timeout: ' + label);
}

async function waitShaders(api, ms) {
  if (!api.shadersReady) return 0;
  const t0 = performance.now();
  while (!api.shadersReady() && performance.now() - t0 < ms) await sleep(16);
  return Math.round(performance.now() - t0);
}

async function samplePlay(api, ms) {
  const samples = [];
  let last = performance.now();
  let stuck = 0;
  const t0 = performance.now();
  let prev = api.gpuSnap ? api.gpuSnap() : null;
  while (performance.now() - t0 < ms) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const now = performance.now();
    const dt = now - last;
    last = now;
    const snap = api.gpuSnap ? api.gpuSnap() : null;
    let st = api.state();
    if (st !== 'play' || api.cutscenePlaying()) {
      stuck++;
      if (api.recoverPlay) api.recoverPlay();
      st = api.state();
      if (st !== 'play' || api.cutscenePlaying()) { prev = snap; continue; }
    }
    if (dt > 0 && dt < 15000) samples.push({ dt, t: now - t0, before: prev, after: snap });
    prev = snap;
  }
  const out = summarize(samples);
  out.stuckFrames = stuck;
  out.state = api.state();
  return out;
}

export async function runBenchmark(api) {
  const started = performance.now();
  const deadline = started + 220000;
  const result = {
    ok: false,
    startupMs: 0,
    floors: [],
    normal: null,
    heavy: null,
    gpu: '',
    preset: '',
    lowestScale: 1,
    narrator: { triggered: false, id: null, played: false },
    cutscene: { ok: false, src: '', why: '' },
    errors: []
  };
  const guard = () => { if (performance.now() > deadline) throw new Error('benchmark deadline'); };

  try {
    await waitUntil(() => window.__ready === true, 90000, 'ready');
    result.startupMs = Math.round(performance.now() - (window.__bootT0 || started));
    result.gpu = api.gpu();
    result.preset = api.preset();
    result.render = api.renderSize ? api.renderSize() : null;
    api.markIntroSeen();
    api.startAudio();
    api.newRun();
    await waitUntil(() => api.state() === 'play' && !api.cutscenePlaying(), 20000, 'run start');
    api.god(true);

    for (const n of [1, 5, 10, 16, 25]) {
      guard();
      const t = performance.now();
      api.buildLevel(n);
      const buildMs = Math.round(performance.now() - t);
      const warmMs = await waitShaders(api, 20000);
      const snap = api.gpuSnap ? api.gpuSnap() : null;
      result.floors.push({ floor: n, buildMs, warmMs, programs: snap && snap.programs, textures: snap && snap.textures, lights: snap && snap.lights });
    }

    api.enableCutscenes(false);
    api.buildLevel(1);
    api.god(true);
    await waitShaders(api, 20000);
    await waitUntil(() => api.state() === 'play' && !api.cutscenePlaying(), 15000, 'normal floor');
    api.setMove(1, 0);
    const attack = setInterval(() => { if (api.state() === 'play') api.attack(); }, 280);
    result.normal = await samplePlay(api, 28000);
    clearInterval(attack);
    api.setMove(null);

    guard();
    api.buildLevel(16);
    api.god(true);
    await waitShaders(api, 20000);
    api.activateBoss();
    for (let i = 0; i < 8; i++) api.spawnNear();
    await waitUntil(() => api.state() === 'play' && !api.cutscenePlaying(), 20000, 'heavy floor');
    api.setMove(0.7, 0.4);
    const attack2 = setInterval(() => { if (api.state() === 'play') api.attack(); }, 220);
    result.heavy = await samplePlay(api, 28000);
    clearInterval(attack2);
    api.setMove(null);

    guard();
    api.startAudio();
    api.unlockVoice();
    result.narrator.triggered = !!api.say('floor_01');
    result.narrator.id = 'floor_01';
    const voiceT0 = performance.now();
    while (performance.now() - voiceT0 < 8000) {
      const v = api.voice();
      if (v && (v.speaking || v.started && v.current === 'floor_01' || (v.log || []).some((e) => e.ev === 'play' && e.id === 'floor_01'))) {
        result.narrator.played = true;
        break;
      }
      await sleep(80);
    }

    guard();
    api.enableCutscenes(true);
    const cut = await new Promise((resolve) => {
      const timer = setTimeout(() => { api.skipCut(); resolve({ why: 'timeout', src: api.cutsceneSrc() }); }, 10000);
      api.playCut('intro', (why) => { clearTimeout(timer); resolve({ why, src: result.cutscene.src || api.cutsceneSrc() }); });
      const watch = setInterval(() => {
        const src = api.cutsceneSrc();
        if (src) result.cutscene.src = src;
        if (api.cutsceneTime() > 0.05) result.cutscene.played = true;
        if (result.cutscene.played && api.cutsceneTime() > 0.4) { clearInterval(watch); api.skipCut(); }
      }, 100);
      setTimeout(() => clearInterval(watch), 10000);
    });
    if (api.cutscenePlaying()) api.skipCut();
    await waitUntil(() => api.state() !== 'cutscene', 8000, 'cutscene exit');
    result.cutscene.why = cut.why;
    result.cutscene.src = result.cutscene.src || cut.src || '';
    result.cutscene.ok = /1080p/.test(result.cutscene.src) && !!result.cutscene.played && api.state() !== 'cutscene' && cut.why !== 'error';
    result.render = api.renderSize ? api.renderSize() : result.render;

    result.lowestScale = api.lowestScale();
    result.preset = api.preset();
    result.ok = result.normal.frames > 0 && result.heavy.frames > 0 && result.normal.state === 'play' && result.heavy.state === 'play' && result.narrator.triggered && result.narrator.played && result.cutscene.ok;
  } catch (err) {
    result.errors.push(String(err && err.message || err));
    result.ok = false;
  }
  result.elapsedMs = Math.round(performance.now() - started);
  result.lowestScale = api.lowestScale();
  await api.finish(result);
  return result;
}
