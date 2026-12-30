# Remnant SteamPipe templates

These files are templates only. Nothing here uploads a build.

App ID `6026540` is the Steamworks app for Remnant. Depot IDs `6026541` (Windows) and `6026542` (Linux / Steam Deck) are placeholders. Replace them with the depot IDs Steamworks assigns before the first upload.

## Layout expected by the templates

```
steam/
  app_build_6026540.vdf
  depot_build_6026541.vdf
  depot_build_6026542.vdf
  content/
    windows/     <- copy of dist/win-unpacked (Remnant.exe and DLLs)
    linux/       <- copy of dist/linux-unpacked (Remnant binary)
  output/        <- steamcmd writes logs here
```

## Build

From the repo root, with Node 22:

```
npm ci
npm run dist:win
npm run dist:linux
```

Windows output: `dist/win-unpacked/Remnant.exe`
Linux output: `dist/linux-unpacked/Remnant`

Copy those folders into `steam/content/windows` and `steam/content/linux`.

## Upload (manual, after Steamworks access)

Install Steamworks SDK `steamcmd`. Log in with a Steamworks account that can publish this app. Do not put passwords or tokens in the repo.

```
steamcmd +login <account> +run_app_build ../steam/app_build_6026540.vdf +quit
```

`preview` is `1` so a dry run lists files without setting a live branch. Set `"preview" "0"` and `"setlive" "default"` only when you intend to publish.

Saves live in the per-user Electron folder:

- Windows: `%APPDATA%\Remnant\saves\`
- Linux: `~/.config/Remnant/saves/`

Steam Auto-Cloud can use Windows root `WinAppDataRoaming`, path `Remnant/saves`, pattern `*.sav`.
