# Remnant PC edition

Desktop wrapper for the Three.js game, aimed at Steam App ID 6026540.

## What this build is

- Electron shell, no browser chrome, no service worker, no online leaderboard.
- Fullscreen by default. F11 or Alt+Enter toggles windowed mode.
- Settings cover display mode, window resolution, graphics quality, rumble and quick-heal. Steam Deck and integrated GPUs start on Medium, which keeps soft shadows and outlines. Discrete GPUs, including Intel Arc, start on High. High keeps the full look.
- Keyboard/mouse and gamepad work in menus and play. HUD prompts switch when a pad is used.
- Saves are files in the per-user folder (`%APPDATA%\Remnant\saves` on Windows).
- The Remainder endless mode stays playable. Leaderboard buttons and remnant-board.netlify.app calls are off.

The browser build at the repo root is unchanged in play: open `index.html` as before.

## Build

Node 22 or newer.

```
npm ci
npm run dist:win
```

That writes a Steam depot folder at `dist/win-unpacked/` with `Remnant.exe`.

Linux / Steam Deck (optional):

```
npm run dist:linux
```

Output: `dist/linux-unpacked/Remnant`.

Local run without packing:

```
npm run desktop
```

Benchmark the packaged app:

```
dist\win-unpacked\Remnant.exe --benchmark
```

It uses a throwaway profile, runs for about two to three minutes, prints a JSON summary, and exits.

Smoke test:

```
npm run smoke
```

## GitHub Actions

`.github/workflows/windows-pc-build.yml` builds the Windows folder on `windows-latest` and uploads the `remnant-windows-x64` artifact.

## Steam upload

See `steam/README.md`. Do not commit Steam credentials.
