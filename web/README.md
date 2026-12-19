# RNDM
A ROGUEX creative operating environment. React + TypeScript + Vite, custom RNDM95 controls, no modern UI component library.

> **Native Windows app:** this web app is wrapped as `RNDM.exe` by the desktop shell in `../desktop/` (`../README.md`). `desktop/scripts/build.ps1` builds this app, bundles it into the installer along with a private WebView2 runtime, and produces `desktop/release/RNDM-Setup-*.exe`. The instructions below cover running and testing the web app itself.

## Run the desktop
```sh
npm ci --ignore-scripts
npm run dev
```
Open `http://127.0.0.1:4173/` for the desktop or `/gallery` for the standalone controls. The server binds to loopback only. Start launches independent Scratchpads; Controls opens the functional gallery in a movable/resizable window. Layout is restored locally; document text is never included in layout.

## Save a scratchpad
Use its **File → Save** command, then **File → Open** to reopen saved text, including after reload. Saving is explicit, not automatic. **Save as** preserves a separate copy and can recover a draft after a cross-tab revision conflict. Reloaded windows start blank until you open a saved document.

**Export backup** downloads a clean saved note as `.rndm-note.json`; **Import backup** validates it and creates a new copy, never overwriting the original. This note-specific JSON backup is separate from the portable project `.rndm` ZIP described below. Data lives in browser IndexedDB for this exact origin/profile; browser data clearing or eviction can remove it, so keep exported backups.

## Creative apps and projects
BRIEF's File menu includes **Export PNG** and **Export PDF (rasterized)**. PDF downloads directly with pagination; it contains images rather than selectable text and embeds no fonts. PNG cards are limited to 4096px height; use PDF for longer briefs. Markdown/JSON remain available as text formats.
Start → **WORD** or **BRIEF** opens the working generators. **Generate** uses a fresh seed by default. **Lock seed** repeats the current seed; typing a seed enables that lock. Editing an output field locks that field independently. Save creates an immutable local snapshot. WORD's **Send to Brief** opens BRIEF with that name locked.

Start → **Projects** reopens snapshots and exports/imports portable `.rndm` ZIP archives with validated manifest, asset/experiment checksums and new-copy imports. ZIP STORE is supported; compressed variants, boards, image blobs and fonts are explicitly outside this foundation. **Storage → Storage status** shows quota/persistence information; persistent-storage permission may be denied or remain pending, so keep backups.

## Production offline preview
```sh
npm run build
npm run preview -- --port 4174 --strictPort
```
Visit `http://127.0.0.1:4174/` once online to install the local shell cache; then fresh offline pages can boot and reopen saved data. Registration is production-only, not the Vite development server. Updates wait until all old tabs close, without reloading unsaved work. Development on 4173 and preview on 4174 are different origins with separate browser storage.

## Verify
```sh
npm run check
npm run build
npm test
# Browser binaries, once:
npm exec --no -- playwright install chromium
npm run test:e2e
npm run test:offline
# Firefox/WebKit cache stays outside the project on its parent drive:
npm run test:matrix -- --install
npm run test:matrix
npm audit --omit=dev
```

## Layout
- `apps/web`: desktop, embedded/standalone gallery and original icons.
- `packages/shell`: typed window state, transitions, validated session serialization and store.
- `packages/rndm95`: shared button, tabs, dialog and original system CSS.
- `packages/storage`: validated note/project/asset/experiment transactions and migrations.
- `packages/export`: CRC/SHA-validated portable ZIP and text-format foundations.
- `packages/engines/{randomness,constraints,language}`: versioned deterministic services.
- `packages/modules/{brief,word}`: generation/document/serialization contracts.
- `tests/e2e`: Chromium interaction, scaling, automated accessibility and visual regression checks.
- `docs/GATE_00.md`: verified scope, remaining controls and limitations.

Read `AGENTS.md`, `BOOTSTRAP.md` and `STATUS.md` before continuing. Remaining bootstrap skills are explicitly deferred; do not restart downloads. Gates 00–02 are complete within their stated roadmap scope; caption findings are fixed. Gate 03 is in progress with working BRIEF/WORD (see `docs/GATE_03.md`). Full ARCHIVE, boards/blob/font archives and installable/native distribution remain later gates. No deployment was performed.
