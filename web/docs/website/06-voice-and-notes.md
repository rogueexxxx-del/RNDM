# RNDM — voice notes and unverified facts

Hand-off notes for whoever writes or edits the site copy. Two parts: how RNDM should sound, and what the copy must not claim.

---

## Voice

RNDM is a ROGUEX product by Revanth Rangisetti. The site speaks in the same voice as the app: plain, direct, and specific about what the tool does.

- Short sentences. One idea each.
- Describe behavior, not vibes. "Type a seed and it locks" beats "powerful seed control".
- Name the actual thing: the field, the menu item, the format, the limit.
- Confidence comes from specificity. If the tool has a 4096 px cap, say 4096 px.
- The Windows 95 shell is craft, not a joke. Mention it once, plainly, then move on.
- Limits are part of the product's honesty. State them where a user would look for them, not buried.
- Say "you", not "users" or "creatives".
- Let the work be the subject. RNDM does not have feelings about your process.
- Lead with the Windows desktop app. Mention the browser build only where a reader needs it: development, preview, or moving work.

### Words to use
seed, lock, generate, snapshot, export, local, offline, Windows, desktop app, installer, profile, field, grid, palette, brief, pairing, deterministic, archive, backup, rasterized (when explaining PDF), explicit

### Words to avoid
revolutionary, unleash, supercharge, game-changing, seamless, effortless, powerful, blazing, cutting-edge, "we're thrilled", "the future of creativity", "AI-powered" (it isn't), "your creative journey", "elevate", "curated experience", "unlock your potential", "one-stop shop", "full design suite" (it isn't)

Also avoid:
- Em-dash-heavy marketing cadence and three-part slogan rhythm.
- "Simply", "just", and "easily" in instructions; they blame the reader when something fails.
- Exclamation marks.
- Any number that is not verified (users, tests, downloads, apps).
- Calling the tools "AI" or "smart". They are seeded heuristics.

---

## Facts I could NOT verify (do not put these on the site)

**Pricing and availability**
- Price, free tier, licence terms, trial, refunds: not stated anywhere in the project. No store, checkout or licence file.
- A public download URL, hosting or release page: none. The native installer is built locally at `H:\RNDM\RNDM\release\RNDM-Setup-1.0.0.exe` and installed on the dev PC, but no public link exists. The home CTA placeholder is `[RNDM_DOWNLOAD_URL]` to be filled by Revanth.
- Release date, public version policy, user numbers: none published. The native shell's csproj and installer carry 1.0.0, and the installer file name says 1.0.0; don't turn that into a public "v1.0" announcement without Revanth. The web `package.json` is still private at 0.1.0. Keep version numbers off marketing copy by default; if the native version changes, update the installer filename in `04-guides.md`.
- Auto-update: none exists. New builds arrive by running a newer installer or replacing `RNDM.exe`.
- macOS, Linux, Windows ARM-native and mobile apps: none. The Windows build targets win-x64 and Windows 10 1809 or later.

**Platform limits (do not overshoot)**
- The Windows app requires 64-bit Windows 10 version 1809 or later and the Microsoft Edge WebView2 Runtime. It shows a message if WebView2 is missing. Don't say "runs on any PC", "no dependencies" or "Windows 7+".
- It is a WinForms window hosting the same React interface in WebView2 and serving the embedded bundle from `https://rndm.local`. Say "Windows desktop app" or "native Windows window"; don't say "pure native controls", "Tauri", "Electron" or "no web technology".
- The Windows app has a minimum window of 720 × 520. F5/reload, zoom, Edge context menu and autofill are disabled. "Narrow viewports open windows maximized" describes the browser build only.
- Browser build: only Chromium, Firefox and WebKit are tested; don't say "works in every browser". The offline shell is production-preview only, and there is no web app manifest, so it is not an installable PWA.
- `RNDM.exe` is single-instance; inside it, up to 20 document windows can be open at once.

**Features claimed in STATUS.md but not reachable by a user**
- FRAME and CHAOS: parameter modules exist in `packages/modules/frame` and `packages/modules/chaos`, but there is no Start entry, no app window and no test coverage. Treat as unshipped.
- BOARD and ARCHIVE: STATUS.md says gate 07 is complete, but no board or archive app exists and no board UI is present. Treat as unbuilt.
- Gate 05–08 "complete" claims in STATUS.md still have no matching GATE_05–08 documents (only GATE_00–04 exist). Only treat BRIEF, WORD, COLOR, GRID, TYPE, FORM, Scratchpad and Projects as shipped. TYPE and FORM are now routed to their real apps in the desktop build; before that fix they fell through to Scratchpad.

**Contradiction to resolve before publishing**
- The COLOR panel's help text still says "ASE export is not yet available" (in `ColorApp.tsx`), while the export menu and code include ASE. Either fix that line or drop ASE from the site copy.

**PRD claims that overshoot the shipped app**
- PRD.md says "Ten connected applications" and lists undo/redo, sync-like journeys and boards. There are eight reachable apps, no undo/redo in the creative apps, and no boards. Do not use "ten apps" or "full design suite".
- PRD calls it an "operating environment" and an "installable PWA". The Windows app is now installed by a real installer; the browser build is not a PWA (no manifest or install prompt). Say "Windows desktop app", and for the browser build "works offline after the first visit".
- Gate 03 says broader dataset and semantic quality expansion is still open. Don't imply the word lists are exhaustive or editorially finished.

**Accessibility and quality claims**
- Automated WCAG A/AA audits pass on the web interface; there is no manual screen-reader certification and no separate desktop-specific audit claim. Don't write "fully accessible" or "WCAG compliant".
- npm audit reports zero known vulnerabilities at the last run. That is not a security guarantee; don't turn it into a selling point.

**Legal**
- Trademark safety of WORD output is not checked and not guaranteed.
- Font licences for imported fonts are the user's responsibility; RNDM bundles no third-party fonts.
- No claim about ASE or other exports opening correctly in Adobe desktop apps has been verified.

---

## Fixed in the desktop change (2026-12-19) — safe to mention now

- Native Windows shell exists at `H:\RNDM\RNDM`: WinForms + WebView2 host, .NET 9, self-contained single-file `RNDM.exe`, Inno Setup 6 per-user installer.
- The RNDM desktop has shortcuts for Scratchpad, Projects, BRIEF, WORD, COLOR, GRID, TYPE and FORM (original 32 × 32 pixel icons in `apps/web/src/assets/icon-*.svg`).
- TYPE and FORM windows host `TypeApp` / `FormApp` instead of falling through to Scratchpad.
- TYPE Seed Generation works: `promptToSeed` hashes up to 200 characters with FNV-1a over UTF-16 code units and returns `prompt:<hash>`; the prompt clears, the seed locks, and the status reads "Seed generated from prompt and locked." It sets and locks a seed only; press Generate to apply the pairing. It is deterministic, local and not AI.
- The dead Start menu "Seed Generation: Off" item and its empty handler were removed.
- `apps/web/src/offline.ts` skips the service worker when `window.__RNDM_DESKTOP__` is true; the native shell injects the flag.
- Taskbar buttons stay on one row and shrink with ellipsis; the RNDM desktop shortcut column wraps and empty shortcut-column space no longer blocks the desktop context menu.

---

## Things that are verified and safe to state

- **Native Windows build:** `RNDM.exe` is a WinForms + WebView2 host for the React/Vite interface, self-contained .NET 9 for win-x64. `RNDM-Setup-1.0.0.exe` is built with Inno Setup 6. Per-user install (`PrivilegesRequired=lowest`, no admin prompt) to `%LOCALAPPDATA%\Programs\RNDM`; Start Menu shortcut; optional desktop shortcut; uninstaller. Built at `H:\RNDM\RNDM\release\` and installed under `%LOCALAPPDATA%\Programs\RNDM`.
- **Requirements:** Windows 10 version 1809 or later, x64, plus the WebView2 Runtime. A missing runtime shows a clear message and closes.
- **Verified desktop behavior:** single instance (relaunch brings the window forward); size, position and maximized state restored via `%LOCALAPPDATA%\RNDM\settings.json`; exports use a native Save export dialog; links open in the default browser and the app frame cannot navigate away; F5/reload, browser zoom, Edge context menus and autofill are disabled; alerts and confirms become native dialogs; clipboard copy is granted silently.
- **Desktop data:** `%LOCALAPPDATA%\RNDM` holds the WebView2 profile, `settings.json` and the extracted `web\<hash>` bundle. Saved documents survive restarts and app updates. Uninstall removes the program and the extracted web cache only, and deliberately leaves saved data; delete `%LOCALAPPDATA%\RNDM` by hand for a full wipe. There is no auto-update.
- **Desktop offline:** embedded `web.zip` is extracted locally and served at `https://rndm.local`; the service worker is skipped. It works offline from the first launch.
- **Browser build:** tested in Chromium, Firefox and WebKit; Node 22.12 or newer; dev server on port 4173, production preview on port 4174; offline shell in the production preview only, not the dev server.
- **Eight reachable apps:** Scratchpad, Projects, BRIEF, WORD, COLOR, GRID, TYPE, FORM.
  - Scratchpad backup `.rndm-note.json` (128 KiB); Projects `.rndm` ZIP STORE archive; both import as new copies. Projects limits: 8 MiB per project, 256 assets, 1000 experiments, 1000 projects.
  - BRIEF: 5 modes, 12 disciplines, 17 fields, Markdown/JSON/PNG/PDF/Print.
  - WORD: 9 modes, filters, TXT/CSV/JSON/clipboard, Send to BRIEF.
  - COLOR: 4 harmonies, 2–12 swatches, HEX/RGB/HSL/OKLCH, WCAG 2.2 contrast, image sampling, JSON/CSS/SVG/PNG/GPL/ASE, Send to BRIEF.
  - GRID: 5 modes, facing pages, responsive CSS, SVG/PNG/PDF/CSS/JSON.
  - TYPE: 7 pairing modes, 6 system families, TTF/OTF/WOFF/WOFF2 up to 8 MiB, SVG/PNG/PDF/CSS/tokens/JSON; Seed Generation derives a locked `prompt:<hash>` seed from up to 200 characters and does not pair until Generate is pressed.
  - FORM: 9 modes, up to 8 effects, SVG/PNG/PDF/JSON.
- **Seeds:** Generate makes a readable three-word seed; a typed seed is kept literally; new seeds are unique within the open window and its history, not globally guaranteed; prompt-derived seeds start with `prompt:`.
- **Privacy and runtime:** no accounts, no telemetry, no AI and no network requests made by RNDM itself at runtime. Data is local: the RNDM profile in the Windows app, IndexedDB per origin in the browser build. There is no web app manifest.
- **Window limit:** 20 open document windows inside RNDM; the desktop app itself is single-instance.
- **Navigation:** the Start menu lists the seven creative/organizer apps plus Scratchpad (and Controls, the component gallery); the RNDM desktop carries shortcuts for the eight user apps.
- No web app manifest exists in the repo, so there is no verified "install to home screen" flow for the browser build. Say "works offline after the first visit", not "installable app".
