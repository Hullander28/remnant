# REMNANT — playable slice (Floor 1 + Floor 2)

Diablo-style 3/4 dungeon crawler in a live "death broadcast" setting, built with Three.js r170 (vendored, no CDNs).
The art comes from `../lookdev`: the v4 characters, room kit, HUD and post pipeline. `lookdev/` is left untouched, and the modules are copied into `lib/`.

## Run
    cd game && python3 -m http.server 8000   # then open http://localhost:8000/
All paths are relative, so the folder can go to GitHub Pages as-is.

## Controls
| Action | Keyboard / Mouse | Gamepad / Steam Deck |
|---|---|---|
| Move | WASD / Arrows (hold Shift to walk) | Left stick (light tilt = walk, full = run) |
| Aim | Mouse (attacks and bombs go to the cursor) | Right stick, otherwise aim assist on the nearest enemy |
| Attack (3-hit combo) | Left click (hold to chain) / J | A / RT |
| Dodge roll (i-frames) | Space | B |
| Bomb (35 energy) | Right click / K / 2 | X / LT |
| Potion | E | Y |
| Stat points / Inventory | L / I | Select |
| Zoom | Mouse wheel | LB / RB |
| Pause / Mute | Esc / M | Start |
| Pixel size / grade | P / G | |

## Debug
- `?seed=123` picks a fixed dungeon. `?debug=1` (or pressing F2 in game) enables the debug keys:
  - F6 teleports to the boss
  - F7 toggles god mode
  - F8 levels you up
  - F9 kills nearby enemies
  - F10 kills the boss and teleports you to the stairs
- ` (backquote) or F1 toggles the perf overlay: fps, avg/p95 frame time, sim steps, draw calls, tris.
- `window.__game` exposes the test hooks (setMove, teleport, spawn, perfStats, cpu, killBoss, ...).
- Headless test: `python3 test.py` writes `shots/*.png` and prints a JSON report with frame and CPU stats.

## Architecture
- `src/main.js`: input, the 120 Hz fixed-step sim with render interpolation, hero, enemies, boss, companion, combat, loot, HUD, screens, camera, lights.
- `src/dungeon.js`: seeded room+corridor generator on a 1 m grid. It builds the floor, walls, torches, banners, pillars, rubble and the stairwell. Tall walls go at the back and low ruined walls at the front, so the hero is never hidden.
- `src/audio.js`: synthesized WebAudio SFX plus an ambient drone. Audio starts on the first input.
- `src/content.js`: Host lines, achievements and item name parts.
- `lib/`: textures, PBR maps, props and characters, copied from lookdev. The hero's update takes a gait-rate parameter and exposes its limbs for attack blending.

### Movement feel (all in `window.TUNING`)
- **Fixed timestep:** 120 Hz with the accumulator, so speed never depends on frame rate. Up to 12 catch-up steps per frame. Positions and rotations are interpolated by alpha. The camera runs at render rate on the interpolated position.
- **Speed:** run 5.4 m/s, walk 2.5 m/s. Stick magnitude ≤0.55 maps onto walk, above that it blends to run. Deadzones: 0.15 radial on the move stick, 0.3 on the aim stick.
- **Accel/decel:** exponential with tau 0.042 s to speed up and 0.032 s to slow down. That reaches 90% of speed in about 0.10 s and stops in about 0.075 s.
- **Turning:** shortest-path angular damping at 16/s while moving and 30/s while attacking. Lean into turns is angular velocity × 0.035 × speed, capped at ±0.17 rad.
- **Gait:** cadence is 2π·speed / (2.58 m stride × amplitude). Amplitude blends idle→walk→run, so the feet track the ground.
- **Dodge:** 0.36 s and 3.7 m on an eased-out curve, i-frames from 0.02 to 0.30 s, 0.55 s cooldown, 0.08 s recovery. The visual is a full roll around the hips.
- **Combo:** hits last 0.34 / 0.34 / 0.50 s and land at 0.11 / 0.11 / 0.20 s. You can chain from 0.16 s, with a 0.22 s input buffer. Hit-stop is 45 / 50 / 90 ms, with trauma-based screen shake and knockback. The third hit is a 360° spin.
- **Collision:** circle against the grid, using the closest point on each tile. The velocity component going into the wall is removed, so you slide along walls and round corners without snagging.
- **Camera:** critically-damped SmoothDamp, 0.16 s on position. Lookahead is velocity × 0.32 (capped at 2.2 m, smoothed over 0.35 s). Zoom is smoothed over 0.15 s.
- **Allocations:** the hot loop avoids per-frame allocations. Pooled damage numbers, labels, orbs and FX; the BFS flow field reuses its buffers; the HUD only writes to the DOM when values change.

## Not done yet
- Enemy walk cycles are procedural bob/rock. Their legs don't step yet.
- Floor 2 has no boss. Its stairs end the broadcast.

## Play online
https://hullander28.github.io/remnant/ (desktop, Steam Deck, Android Chrome, iPhone Safari; "Add to Home Screen" for fullscreen on iPhone)

## PC / Steam edition
See `desktop/STEAM.md`. `npm ci && npm run dist:win` produces `dist/win-unpacked/Remnant.exe`.

## Mobile / touch
- Left thumb anywhere on the left side: floating joystick (light push = walk, full = run).
- Right buttons: big ATTACK (hold to chain the combo, auto-aims at the nearest enemy), ROLL (dodge), BOMB (auto-aimed), POTION.
- Top buttons: inventory, pause, + (stat points, blinks when you have some). Menus all have tap buttons (Resume, Done, Close, New Episode).
- Plays in portrait and landscape; notch/safe areas respected; menus scroll when a short screen cannot fit every button; no scroll/zoom/bounce during play; audio unlocks on first touch; Android goes fullscreen on first tap.
- Phones use 3 torch lights and a 512 shadow map; if frames run slow the game raises the pixel factor, then turns shadows off.
- Tests: python3 test.py (desktop 1280x800) and python3 test_mobile.py (844x390 and 915x412 touch emulation). Store QA: python3 test_store_qa.py (portrait 412x915 and landscape 915x412).

## Customize controls (touch devices)
Open it from the title screen or the pause menu: **CUSTOMIZE CONTROLS**. Drag any control to move it, pinch it to resize, or use the size slider (60-180%) for the selected one. Also: opacity (20-100%), joystick size, left-handed mode (mirrors the layout), floating or fixed joystick, haptics (Android only; labelled N/A on iPhone). Save / Cancel / Reset. Layout is stored in localStorage (key remnant.controls.v1) as screen fractions, so it survives rotation and different phones; controls are clamped to the safe area and pushed apart if they overlap. Test: python3 test_custom.py.

