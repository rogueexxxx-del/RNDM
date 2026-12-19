# RNDM

A Windows 95-styled creative workspace for designers: controls, scratchpads, briefs, words, palettes, grids, type specimens and forms. This repo holds the **native Windows desktop app** and the web app it wraps.

![RNDM desktop with the COLOR palette tool open](docs/screenshots/desktop.png)

## Install

Download **[RNDM-Setup-1.0.0.exe](https://github.com/rogueexxxx-del/RNDM/releases/download/v1.0.0/RNDM-Setup-1.0.0.exe)** (~350 MB) from the [v1.0.0 release](https://github.com/rogueexxxx-del/RNDM/releases/tag/v1.0.0) and run it.

- Installs for the current user, no admin prompt, no network needed.
- Includes Microsoft's WebView2 runtime, so nothing else has to be installed.
- Adds Start Menu and Desktop shortcuts plus an uninstaller.
- Windows 10 1809+ or Windows 11, x64.

![BRIEF print preview with a clean print sheet](docs/screenshots/print-preview.png)

## What is inside

- **Apps:** Controls, Scratchpad, Projects, BRIEF, WORD, COLOR, GRID, TYPE and FORM, opened from desktop icons or the Start menu.
- **Native window:** own icon, restored size and position, single instance, teal title bar on Windows 11.
- **Local first:** profile, scratchpads, projects and layout live in `%LOCALAPPDATA%\RNDM`. No accounts, no network calls.
- **Exports:** PNG, PDF, JSON, CSS, SVG and more through a native Save dialog. BRIEF prints through the Edge print preview with a clean brief sheet.
- **Links:** open in your default browser.

## Folder layout

```
desktop/                 native shell and packaging
  RNDM.Desktop/          C# .NET 9 + WebView2 host
  installer/RNDM.iss     Inno Setup 6 script
  scripts/build.ps1      web build -> exe -> runtime -> installer
  scripts/make-icon.mjs  regenerates the app icon from the monogram SVG
  release/               build output (ignored)
  vendor/                cached WebView2 runtime (ignored)
web/                     the RNDM web app (React, TypeScript, Vite)
website/                 marketing site (separate Next.js app)
docs/screenshots/        images used in this README
```

## Build

Requirements: Node 22+ (run `npm install` once in `web/`), .NET 9 SDK, Inno Setup 6.

```powershell
powershell -ExecutionPolicy Bypass -File desktop\scripts\build.ps1
```

Outputs:

- `desktop\release\RNDM-Setup-1.0.0.exe`: the installer, with the runtime bundled (~350 MB, ~750 MB installed).
- `desktop\release\publish\RNDM.exe`: portable single file (~48 MB) that uses the system WebView2 runtime.

Options: `-SkipWeb` reuses the current `web.zip`, `-SkipInstaller` stops after `RNDM.exe`.

The first installer build downloads Microsoft's WebView2 Fixed Version runtime (159.0.4402.72, x64, ~420 MB) into `desktop\vendor\webview2` and checks its SHA-256. Compiling the installer takes several minutes because the runtime (~940 MB) is compressed into it.

## Run the web app

```sh
cd web
npm run dev    # http://127.0.0.1:4173
npm test
```

See [web/README.md](web/README.md) for details on the web app itself.

## Data and uninstall

Uninstalling removes the app, shortcuts and extracted web cache. Your data in `%LOCALAPPDATA%\RNDM` (profile, scratchpads, projects, `settings.json`) is kept. Delete that folder to wipe it.

## Diagnostics

Set before launching the app:

- `RNDM_LOG=1`: writes shell events to `%LOCALAPPDATA%\RNDM\desktop.log` (runtime chosen, downloads, blocked windows, errors).
- `RNDM_DEVTOOLS=1`: enables DevTools (F12) and the default context menu.
- `RNDM_REMOTE_DEBUG=9222`: opens a CDP port on 127.0.0.1 for automation.
