# Gate 01 — desktop shell

Status: COMPLETE for the roadmap shell exit criteria. Caption accessibility, modal-exit focus and shortcut keyboard activation are now fixed and verified; Gate 02 is complete and Gate 03 is in progress.

## Working scope
- `/` runs the real desktop; `/gallery` retains the approved standalone specimen and its unchanged screenshot comparisons.
- Typed transitions and Zustand store in `packages/shell`; bounded window geometry, stacking/focus, eight-edge resize, pointer and system-menu keyboard move/size, minimize/maximize/restore/close.
- Start/task buttons launch Controls and independent Scratchpads. Controls is a singleton. Minimized windows stay mounted; changing stacking order does not reorder React DOM nodes or discard text/focus.
- Cascade/tile change actual geometry. Tile is unavailable when minimum sizes cannot fit. Narrow viewports present full-workspace windows and omit unsupported move/size/maximize commands.
- Versioned localStorage saves only UI layout. Session decoding validates allowed apps, IDs, numeric bounds, version, duplicate IDs and input size. Storage failure is reported in the status bar.
- Original Gate 01 drafts were temporary and never part of layout serialization. Gate 02 now adds explicit document save/open/backup separately (see GATE_02.md); layout still contains no text. Dirty Close requires Cancel/Discard; dirty pages request unload confirmation.
- Original desktop icons; existing RNDM95 controls, shared menus and real custom scrolling. No new UI framework or remote assets.

## Evidence
Commands: `npm run check -- --write --max-diagnostics=10`, `npm run build`, `npm test -- --reporter=dot`, `npm run test:e2e`.

Actual integrated result: Biome checked 88 files; strict TypeScript/Vite build passed; 67 unit tests in 21 files and 35 Chromium browser tests passed. Screenshot comparisons ran without updating baselines.

Four desktop browser tests exercise real dragging/resizing/maximize/restore and reload geometry; independent drafts/minimize/task restore; dirty Cancel/Discard; cascade/tile and 390px mobile layout. Existing 31 gallery tests now explicitly visit `/gallery`.

The initial desktop axe check found caption target-size failures. They are resolved: original 16x14 pixel faces remain, with an intentional shell-only 8px inter-button gap. Unfiltered WCAG 2/2.1/2.2 A/AA automated desktop audits pass in Chromium, Firefox and WebKit; no rules or results were excluded and no equivalent-target exception was claimed. This is not a full manual conformance certification. System-menu keyboard move/size, Escape cancellation, Space shortcut activation and return to the document after modal/task switching now have real browser coverage.

Desktop screenshot inspected: `C:/Users/rr126/AppData/Local/hermes/cache/scratch/rndm-desktop.png` (scratch evidence may expire). Square bevels, original icons, caption, menu, desktop and taskbar render; overflowing Controls content is reached through its real scrollbar.

## Next
Gate 02 storage/export/offline work is verified; see GATE_02.md. BRIEF/WORD are integrated in Gate 03. Original shell verification counts above are historical; current integrated results live in STATUS.md. Native packaging and full manual accessibility hardening remain Gate 08.
