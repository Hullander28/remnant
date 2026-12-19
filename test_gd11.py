#!/usr/bin/env python3
"""GD-11 test suite: Wick upgrades, 6 mid-floor events, rumble settings, quick-heal, old-save compat."""
import os, sys, time, threading, http.server, functools
from playwright.sync_api import sync_playwright

ROOT = '/workspace/games/remnant/game'
VP_NAME = sys.argv[1] if len(sys.argv) > 1 else 'phone'
VP = dict(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True) if VP_NAME == 'phone' else dict(viewport={'width': 1280, 'height': 720})

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]

fails = []
def check(name, cond, detail=''):
    if cond:
        print(f'PASS {VP_NAME} {name}' + (f' ({detail})' if detail else ''), flush=True)
    else:
        print(f'FAIL {VP_NAME} {name}' + (f' ({detail})' if detail else ''), flush=True)
        fails.append((name, detail))

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path='/usr/bin/google-chrome',
        args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    )
    ctx = b.new_context(**VP)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?test=1&seed=777&nocut&hero=m')
    pg.evaluate('localStorage.clear()')
    pg.reload()
    pg.wait_for_function('window.__ready===true', timeout=180000)
    pg.wait_for_timeout(600)
    pg.evaluate('window.__game.start()')
    pg.wait_for_function("window.__game.state==='play'", timeout=60000)
    pg.wait_for_timeout(1200)

    # ---- 1. WICK UPGRADES (workbench WICK tab + prereqs + purchase + effects) ----
    pg.evaluate('window.__game.buildSafe(4, true)')
    pg.wait_for_timeout(1500)
    res = pg.evaluate("""() => {
      const G = window.__game, H = G.H;
      H.gold = 9000;
      for (const k of ['scrap','bone','cloth','gear','core']) H.mats[k] = 50;
      G.openStation('bench');
      const tabs = [...document.querySelectorAll('#st-tabs .stab')].map(b => b.textContent.trim());
      document.querySelectorAll('#st-tabs .stab')[2].click();
      const rowsBefore = [...document.querySelectorAll('#st-list .srow')].map(r => ({
        nm: r.querySelector('.sn b').textContent,
        btn: r.querySelector('.sbtn')?.textContent || '',
        off: r.querySelector('.sbtn')?.classList.contains('off') || false
      }));
      // Collar (idx 4) and Howl (idx 5) should be locked initially
      const collarLocked = rowsBefore[4].off && rowsBefore[4].btn.includes('KENNEL');
      const howlLocked = rowsBefore[5].off && rowsBefore[5].btn.includes('BITING');
      // Buy Biting Remark x3
      for (let i = 0; i < 3; i++) document.querySelectorAll('#st-list .sbtn')[0].click();
      const biteRank = H.wick.bite;
      const biteMul = G.Wk.biteMul();
      const howlUnlocked = !document.querySelectorAll('#st-list .sbtn')[5].classList.contains('off');
      // Buy Howl at the Moon
      document.querySelectorAll('#st-list .sbtn')[5].click();
      // Unlock Kennel lv1 and buy Collar of Office lv1
      H.upg.kennel = 1;
      document.querySelectorAll('#st-tabs .stab')[2].click();
      const armBefore = G.Wk.armor();
      document.querySelectorAll('#st-list .sbtn')[4].click();
      const armAfter = G.Wk.armor();
      // Buy Nose lv2, Fetch lv2, Guard lv2
      for (let i = 0; i < 2; i++) document.querySelectorAll('#st-list .sbtn')[1].click();
      for (let i = 0; i < 2; i++) document.querySelectorAll('#st-list .sbtn')[2].click();
      for (let i = 0; i < 2; i++) document.querySelectorAll('#st-list .sbtn')[3].click();
      document.querySelector('.st-x').click();
      return { tabs, count: rowsBefore.length, collarLocked, howlLocked, biteRank, biteMul, howlUnlocked, howlRank: H.wick.howl, armBefore, armAfter, nose: H.wick.nose, fetch: H.wick.fetch, guard: H.wick.guard, goldLeft: H.gold };
    }""")
    check('wick_tabs', res['tabs'] == ['BUILD', 'WEAPON', 'WICK'], str(res['tabs']))
    check('wick_6_rows', res['count'] == 6, str(res['count']))
    check('wick_prereqs', res['collarLocked'] and res['howlLocked'] and res['howlUnlocked'], str(res))
    check('wick_effects', res['biteRank'] == 3 and abs(res['biteMul'] - 1.9) < 0.01 and res['howlRank'] == 1 and res['armAfter'] == res['armBefore'] + 1 and res['goldLeft'] < 9000, str(res))

    # ---- 2. WICK IN PLAY (Nose, Guard Dog, Howl, Fear) + FLOOR 1 NO EVENT ----
    pg.evaluate('window.__game.devFloor(1)')
    pg.wait_for_timeout(1800)
    f1_ev = pg.evaluate('window.__game.Ev.current === null')
    check('floor1_no_event', f1_ev)

    pg.evaluate('window.__game.devFloor(6)')
    pg.wait_for_timeout(2000)
    play_res = pg.evaluate("""() => {
      const G = window.__game, H = G.H;
      // Place hero near first cache to trigger Nose for News
      const cc = G.caches[0];
      if (cc) { H.x = cc.x - 2; H.z = cc.z; }
      return { hasCache: !!cc };
    }""")
    pg.wait_for_timeout(600)
    nose_ok = pg.evaluate("window.__game.caches.length === 0 || window.__game.caches.some(c => c.scented)")
    check('wick_nose_scent', nose_ok)

    # Test Guard Dog & Howl at the Moon trigger
    gh_res = pg.evaluate("""() => {
      const G = window.__game, H = G.H;
      H.god = false;
      H.hp = Math.round(H.maxHp * 0.22);
      const hpBefore = H.hp;
      G.Wk.onHeroHurt();
      return { guardT: G.Wk.guardT, howlUsed: G.Wk.howlUsed, healed: H.hp > hpBefore };
    }""")
    check('wick_guard_and_howl', gh_res['guardT'] > 0 and gh_res['howlUsed'] and gh_res['healed'], str(gh_res))

    # ---- 3. MID-FLOOR EVENTS (all 6 + draw calls) ----
    ev_results = {}
    for eid in ['vigil', 'will', 'tithe', 'cold', 'windfall', 'grave']:
        r = pg.evaluate("""(eid) => {
          const G = window.__game, H = G.H;
          H.god = true; H.gold = 200; H.hp = H.maxHp; H.potions = 1;
          const ev = G.spawnEvent(eid);
          if (!ev) return { spawned: false };
          H.x = ev.x - 0.8; H.z = ev.z;
          const opened = G.Ev.openCard();
          const shown = document.getElementById('evcard').classList.contains('show');
          const title = document.querySelector('.ev-ttl')?.textContent || '';
          if (eid === 'tithe') { G.Ev.choose(0); return { spawned: true, opened, shown, title, ok: G.Ev.dmgMul() > 1.05 && H.gold === 160 }; }
          if (eid === 'windfall') { G.Ev.choose(0); return { spawned: true, opened, shown, title, ok: G.Ev.goldMul() >= 1.5 }; }
          if (eid === 'grave') { const hp0 = H.hp; G.Ev.choose(0); return { spawned: true, opened, shown, title, ok: H.hp < hp0 && H.hp >= 1 }; }
          if (eid === 'vigil') { const p0 = H.potions; G.Ev.choose(1); return { spawned: true, opened, shown, title, ok: H.potions === p0 + 1 }; }
          if (eid === 'will') { const g0 = H.gold; G.Ev.choose(1); return { spawned: true, opened, shown, title, ok: H.gold === g0 + 20 }; }
          if (eid === 'cold') { G.Ev.choose(0); return { spawned: true, opened, shown, title, ok: G.Ev.current.st === 'active' }; }
          return { spawned: true, opened, shown, title, ok: true };
        }""", eid)
        ev_results[eid] = r
        check(f'event_{eid}', r.get('spawned') and r.get('opened') and r.get('shown') and r.get('ok'), str(r))

    # Draw-call check with Candle Vigil active on floor 6
    pg.evaluate("window.__game.spawnEvent('vigil')")
    pg.wait_for_timeout(400)
    calls = pg.evaluate("window.__game.renderer ? window.__game.renderer.info.render.calls : 0")
    check('event_draw_calls', calls <= 500, f'calls={calls}')

    # ---- 4. RUMBLE SETTINGS & QUICK-HEAL ----
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    set_res = pg.evaluate("""() => {
      const G = window.__game;
      const btn = document.querySelector('#pause [data-key="Settings"]');
      if (!btn) return { hasBtn: false };
      btn.click();
      return { hasBtn: true };
    }""")
    pg.wait_for_timeout(400)
    set_res2 = pg.evaluate("""() => {
      const G = window.__game;
      const open = document.getElementById('settings').classList.contains('show');
      G.Rumble.set('rumble', 'low');
      G.Rumble.set('rumbleHits', false);
      G.Rumble.set('healMode', 'hold');
      G.Rumble.set('autoHeal', true);
      const saved = JSON.parse(localStorage.getItem('remnant.settings.v1') || '{}');
      const hitBlocked = !G.Rumble.play('hit');
      G.toggleSettings(false);
      return { open, saved, hitBlocked };
    }""")
    check('settings_modal_and_persist', set_res['hasBtn'] and set_res2['open'] and set_res2['saved'].get('rumble') == 'low' and set_res2['saved'].get('healMode') == 'hold' and set_res2['saved'].get('autoHeal') is True and set_res2['hitBlocked'], str(set_res2))
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)

    # Quick-heal low-HP glow + auto-drink
    qh_res = pg.evaluate("""() => {
      const G = window.__game, H = G.H;
      G.Rumble.set('autoHeal', false);
      G.Rumble.set('healMode', 'tap');
      H.heal = 0; H.potions = 3; H.potCD = 0; H.hp = Math.round(H.maxHp * 0.30);
      return true;
    }""")
    pg.wait_for_timeout(800)
    glow_ok = pg.evaluate("""() => {
      const p = document.getElementById('tb-potion');
      const d = document.getElementById('slot-pot');
      return (p && p.classList.contains('lowhp')) || (d && d.classList.contains('lowhp'));
    }""")
    check('quick_heal_lowhp_glow', glow_ok)

    # Auto-drink below 25% HP
    pg.evaluate("window.__game.Rumble.set('autoHeal', true); window.__game.H.hp = Math.round(window.__game.H.maxHp * 0.20); window.__game.H.potCD = 0;")
    pg.wait_for_timeout(800)
    auto_ok = pg.evaluate("window.__game.H.potions === 2")
    check('quick_heal_auto_drink', auto_ok)

    # Hold mode does NOT drink on quick tap
    pg.evaluate("window.__game.Rumble.set('autoHeal', false); window.__game.Rumble.set('healMode', 'hold'); window.__game.H.potions = 3; window.__game.H.potCD = 0; window.__game.H.hp = Math.round(window.__game.H.maxHp * 0.50);")
    pg.keyboard.press('KeyE')
    pg.wait_for_timeout(150)
    hold_no_tap = pg.evaluate("window.__game.H.potions === 3")
    pg.keyboard.down('KeyE')
    pg.wait_for_function('window.__game.H.potions === 2', timeout=4000)
    pg.keyboard.up('KeyE')
    pg.wait_for_timeout(150)
    hold_drank = pg.evaluate("window.__game.H.potions === 2")
    check('quick_heal_hold_mode', hold_no_tap and hold_drank, f'no_tap={hold_no_tap} drank={hold_drank}')

    # ---- 5. OLD SAVE COMPAT (save without wick field loads cleanly) ----
    old_ok = pg.evaluate("""() => {
      const oldSave = { v: 1, depth: 3, runSeed: 42, t: Date.now(), hero: { id: 'm', name: '', pal: 0 }, mode: { hc: false, ng: 0, dsc: false },
        H: { maxHp: 112, lvl: 3, xp: 10, pts: 0, str: 1, dex: 1, con: 1, potions: 2, bombs: 3, gold: 85, mats: { scrap: 2, bone: 1, cloth: 0, gear: 0, core: 0 },
             weapon: { kind: 'weapon', rarity: 'common', name: 'Saw-Pipe', val: 12, lvl: 1 }, armor: { kind: 'armor', rarity: 'common', name: 'Vest', val: 6 }, trinket: null, bag: [], stash: [], upg: { kennel: 1 }, turrets: 0, buffs: {} },
        stats: {}, got: [] };
      localStorage.setItem('remnant.save.v1', JSON.stringify(oldSave));
      return true;
    }""")
    pg.reload()
    pg.wait_for_function('window.__ready===true', timeout=180000)
    pg.wait_for_timeout(600)
    pg.evaluate('window.__game.start()')
    pg.wait_for_function("window.__game.state==='play'", timeout=60000)
    pg.wait_for_timeout(1000)
    loaded = pg.evaluate("({ depth: window.__game.depth, gold: window.__game.H.gold, wick: window.__game.H.wick })")
    check('old_save_compat', loaded['depth'] == 3 and loaded['gold'] == 85 and loaded['wick']['bite'] == 0, str(loaded))

    check('no_page_errors', len(errs) == 0, str(errs[:3]))
    ctx.close()
    b.close()

srv.shutdown()
print(f'SUMMARY {VP_NAME}: {len(fails)} fails', flush=True)
sys.exit(1 if fails else 0)
