# RNDM — feature copy by module

Copy for a features page or a set of module pages. Each entry gives a one-liner, what the module is for, what it does, what it exports, and the limits worth stating on the page. Everything here is checked against the shipped source in `apps/web/src`, `packages/modules`, and the native Windows shell in the sibling `RNDM` project.

Rule for the site: describe only what a user can open and do. Items that exist only in the repository are listed at the end and must not appear as features.

---

## Scratchpad

**One line:** A plain writing window for notes and drafts, saved on your machine.

**What it's for:** Notes, working ideas, short texts that don't need a generator. It is also where a new Projects snapshot starts from.

**What it does**
- Plain text editor in its own window; Start can open several Scratchpads.
- File → Save writes the document. Saving is explicit, never automatic.
- File → Open reopens saved text, including after a restart or reload.
- File → Save as writes a new copy with its own ID, which also recovers a draft after a revision conflict.
- File → Import backup validates a `.rndm-note.json` file and creates a new document without overwriting the original.

**Exports:** `.rndm-note.json` backup through File → Export backup. The backup has a 128 KiB limit and requires a clean saved document. In the Windows app, exports open a native Save export dialog.

**Limits**
- A newly opened or reloaded window starts blank until you use File → Open.
- In the Windows app, data lives in the RNDM profile at `%LOCALAPPDATA%\RNDM`; in the browser build it lives in IndexedDB for that exact address and profile. Deleting the profile or clearing browser data removes it, so keep exported backups.

---

## Projects

**One line:** The shelf where saved snapshots live, with portable `.rndm` archives.

**What it's for:** Finding work you saved from BRIEF, WORD, COLOR, GRID, TYPE, FORM or Scratchpad, reopening it, and moving it to another machine or between the Windows app and a browser build.

**What it does**
- Lists saved project snapshots with title, timestamp and short ID.
- **New project** takes the Scratchpad text and saves it as a note snapshot.
- **Open** reopens the saved document in its own app.
- **Export** saves the snapshot as a `.rndm` ZIP archive. In the Windows app it opens the native Save export dialog.
- File → Import project validates an archive, remaps IDs and imports it as a new copy. It never overwrites an existing project.
- Storage → Storage status shows estimated usage and quota, and requests persistent storage from the browser engine.

**Exports:** `.rndm` portable project archive (ZIP, stored uncompressed). The archive carries a validated manifest, assets, experiments and checksums (CRC-32 and SHA-256).

**Limits**
- `.rndm` archives are uncompressed ZIP STORE. Compressed archives are rejected.
- Boards, image blobs and font files are not part of the archive format and are rejected, not skipped silently.
- Persistent storage permission can be denied or stay pending in a browser, and local data can still be deleted from disk. Keep exported archives.
- Do not advertise an ARCHIVE.EXE or BOARD.EXE app. Neither is built.

---

## BRIEF

**One line:** Generates design briefs you can actually work from.

**What it's for:** Designers and students who want a constrained starting point: a client, a problem, a discipline, deliverables and constraints that fit together.

**What it does**
- Five modes: oddly specific, realistic, experimental, redesign, custom.
- Twelve disciplines: branding, poster, editorial, packaging, type, photo, web/UI, motion, 3D, album, fashion, environment.
- Seventeen fields: name, industry, concept, background, audience, personality, positioning, objective, art direction, palette, typography, motif, constraints, deliverables, duration, difficulty, wildcard.
- Deliverables are checked against the discipline. Incompatible combinations return a clear error rather than a broken brief.
- Generate with a fresh seed, Lock seed to repeat, or type a seed. Edit a field and it locks on its own.
- History keeps the latest twenty runs visible; saved documents keep the full history.
- Accepts a palette sent from COLOR and a name sent from WORD, each arriving locked.
- Print through the app's print dialog.

**Exports:** Markdown, JSON, PNG challenge card (1190 px wide), rasterized A4 PDF, and Print.

**Limits**
- PDF export is rasterized: images, not selectable text, and no embedded fonts. Unicode titles render correctly because the rendering engine draws them.
- PNG cards are capped at 4096 px tall; longer briefs are told to use PDF.
- Exports are capped at 50,000 characters and 20 PDF pages.
- Later modes (reverse brief, batch/remix, daily seed, optional AI simulator) are not implemented.
- Output quality depends on a smaller curated dataset than a finished product would have.

---

## WORD

**One line:** Names, titles and language prompts, filtered and seed-driven.

**What it's for:** Finding a project name, album title, headline or concept direction, then narrowing a long list fast.

**What it does**
- Nine modes: names, compounds, invented, abbreviations, concepts, contradictions, titles, headlines, associations.
- Filters: minimum and maximum length, estimated syllables, must include, must exclude, and tone (any, calm, bold, playful).
- Returns unique results in the list for each run.
- Edit any result and it locks; Generate keeps your edits. History keeps the latest twenty runs visible.
- Copy results, or Send to BRIEF to open a brief with the selected name locked.

**Exports:** TXT, CSV, JSON and clipboard.

**Limits**
- English only.
- Syllable count is an estimate.
- No uniqueness or trademark checks. Check names yourself before using them commercially.
- Semantic graphs and online availability checks are not implemented.

---

## COLOR

**One line:** Palettes with harmony, locks and a contrast check.

**What it's for:** Building a palette you can defend: color harmony, contrast values, and the same values carried into a brief.

**What it does**
- Four harmony modes: analogous, complementary, triad, mono. Two to twelve swatches.
- Every value shown as HEX, RGB, HSL and OKLCH.
- Per-swatch edits and locks. A locked swatch anchors the harmony; if the locks contradict the harmony, RNDM says so instead of quietly breaking them.
- WCAG contrast check (WCAG 2.2, opaque sRGB) with normal and large text grades for AA and AAA.
- sRGB gradient preview.
- Extract swatches from a local image. The image is read locally and never uploaded.
- Seed, seed lock, and history.
- Send to BRIEF carries the palette over with its colors locked.

**Exports:** JSON, CSS, SVG, PNG, GPL, ASE.

**Limits**
- Image sampling is an approximation: a 256 px, 4-bit RGB histogram, not perceptual clustering. Alpha under 128 is ignored.
- OKLCH values are converted from sRGB for display.
- ASE export is RGB only with no ICC profile, and Adobe desktop import has not been verified.
- Duotone, dithering, grading and print/ink simulation are not implemented.
- Note for the site owner: the COLOR panel currently shows a stale help line saying ASE export is not available while the export code and menu include it. Fix the panel text or leave ASE off the site until it is fixed.

---

## GRID

**One line:** Layout grids with real geometry, previewed and exported.

**What it's for:** Setting up a page or screen grid before layout, and handing it to code or to a layout tool.

**What it does**
- Five modes: columns, modular, baseline, manuscript, asymmetric.
- Controls for dimensions, units, DPI, bleed, margins, gutters, rows and columns.
- Lock individual parameters, lock the seed, view history.
- Layout roulette proposes new values for unlocked parameters.
- Impossible geometry is rejected with an error; the last valid preview stays on screen.
- Mirrored facing-page spread preview.
- Responsive CSS output option.

**Exports:** SVG, PNG, rasterized A4 PDF, CSS (including responsive CSS), JSON.

**Limits**
- PDF is rasterized, with no selectable text.
- Experimental grid types (golden ratio, diagonal, radial) are not implemented.
- GRID does not send to other modules and does not accept a palette from COLOR.

---

## TYPE

**One line:** Pair typefaces, set a scale and export a specimen.

**What it's for:** Trying pairings quickly and producing a specimen or token file to carry into the real project.

**What it does**
- Seven pairing modes: harmony, contrast, superfamily, historical, experimental, chaos, custom.
- Choose from system families (Arial, Verdana, Georgia, Times New Roman, Courier New, Trebuchet MS) or import a font file.
- Four roles: display, heading, body, technical.
- Controls for size, scale ratio, tracking, rotation and width; variable axes appear when the imported TTF/OTF has them.
- Seeded pairing, seed lock, history, field locks.
- Seed Generation: type a phrase and press Generate Seed. RNDM hashes the phrase locally with FNV-1a into a `prompt:<hash>` seed and locks it. Press Generate to pair the fonts with that seed.
- Specimen preview updates live.

**Exports:** SVG, PNG, rasterized PDF, CSS, design tokens as JSON, and document JSON.

**Limits**
- Imported fonts stay in the window. Saves and exports carry font names and metadata, not font bytes. Reimport after reopening.
- SVG and CSS reference font families; they contain no outlines or embedded fonts. PNG and PDF are rasterized and use the canvas default axes, so variable fonts can differ.
- Width is geometric scaling, not a variable axis. WOFF and WOFF2 files load but their axes are not read.
- Pairing labels such as "historical" and "superfamily" are seeded heuristics, not verified font genealogy.
- The specimen is a fixed artboard; long text can run past it.
- Import limit is 8 MiB per font (16 files and 32 MiB per window). You are responsible for the licence on any font you import.
- Seed Generation is a deterministic text hash, not AI and not semantic interpretation. The prompt field accepts up to 200 characters. It sets and locks the seed; it does not change the pairing until you press Generate.

---

## FORM

**One line:** Procedural shapes from a seed, with an effect stack.

**What it's for:** Generating vector forms for posters, identity work, patterns and backgrounds.

**What it does**
- Nine modes: primitives, radial, spiral, modular, interference, waveform, particles, topographic, geometric.
- Parameters for count, angle, scale, stroke, color, background and translation.
- Up to eight effects (rotate, scale, translate X/Y, mirror X, wave) that can be added, enabled, reordered and removed.
- Seed lock, field locks, history, deterministic output.
- Bounded complexity so a shape cannot run away.

**Exports:** SVG, PNG, rasterized A4 PDF, JSON.

**Limits**
- PDF is rasterized.
- Later modes (Voronoi, fractals, L-systems, reaction-diffusion, noise, halftone, animation) are not implemented.

---

## NOT IN THIS BUILD (do not list as features)

These exist only in the repository docs or as incomplete code. Do not put them on the site.

- **FRAME.EXE** and **CHAOS.EXE**: parameter modules exist under `packages/modules/frame` and `packages/modules/chaos`, but neither appears in the Start menu, neither has an app window or UI, and neither has tests. They are not available to a user.
- **BOARD.EXE**: not built. No board UI, no board canvas.
- **ARCHIVE.EXE**: not built as a separate app. Projects covers snapshots and portable archives only.
- **AI seed generation or prompt interpretation**: TYPE's Seed Generation is a local FNV-1a hash of the text. Do not call it AI, and do not imply the phrase is understood.
- **Public download URL / hosting**: the Windows installer is built locally in the sibling `RNDM` project, but no public URL, hosting or release page exists yet. Keep `[RNDM_DOWNLOAD_URL]` as a placeholder until Revanth supplies the link.
- **Pricing, release date, public version number, user numbers**: none are published. The native shell carries 1.0.0 internally; don't turn that into a public release claim without Revanth.
- **macOS, Linux, mobile and ARM-native builds**: not built. The Windows build targets x64.

---

## Platform and system copy (shared)

- **Windows desktop app (current build):** Windows 10 version 1809 or later, x64, with the Microsoft Edge WebView2 Runtime. Windows 11 includes the runtime; the app shows a clear message if it is missing. The per-user installer needs no administrator password, installs to `%LOCALAPPDATA%\Programs\RNDM`, adds a Start Menu shortcut and optional desktop shortcut, and registers an uninstaller. A portable single-file `RNDM.exe` runs without installation.
- **Desktop behavior:** one running copy of `RNDM.exe` (launching it again brings the existing window forward); the window restores its size, position and maximized state; exports open a native Save export dialog; external links open in the default browser; browser shortcuts such as F5 and zoom, Edge context menus and autofill are disabled.
- **Desktop storage:** documents, settings and the WebView2 profile live in `%LOCALAPPDATA%\RNDM`. Restarts and app updates keep them. Uninstalling removes the program and the extracted interface cache but keeps that folder; delete it by hand for a full wipe. There is no auto-update: install a newer build over the old one.
- **Desktop offline:** the interface bundle is embedded in `RNDM.exe` and unpacked locally. The service worker is skipped in the desktop build. It works offline from the first launch.
- **Browser build (development/preview):** runs in Chromium, Firefox and WebKit. Node 22.12 or newer is required to run or build it locally. The offline shell installs only from a production build (preview), not the development server.
- **Inside RNDM:** up to twenty windows can be open at once; a notice asks you to close one beyond that. The RNDM desktop carries shortcuts for Scratchpad, Projects, BRIEF, WORD, COLOR, GRID, TYPE and FORM.
