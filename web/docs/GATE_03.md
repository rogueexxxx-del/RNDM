# Gate 03 — BRIEF and WORD

Status: IN PROGRESS after verified Gate 02 closure. Both apps are working and integrated into Start/taskbar/window management; this is not a full-product completion claim.

## Working
- Generate now changes the seed by default; Lock seed explicitly repeats it. Typing a seed enables the lock. History uses each run's real seed; restoring a history result does not pin subsequent unlocked generation. Edited field locks remain independent of seed locking.
- BRIEF engine/dataset bumped to v2 for seed-driven concept, objective and positioning variants, replacing static template wording. Old stored outputs/history are preserved; replay contracts remain version-specific.
- Shared versioned English language engine and original local lexicons. Deterministic field streams, bounded filters/compatibility, explicit impossible-result errors; no network generation.
- BRIEF: five initial modes, twelve disciplines and seventeen output fields; discipline-valid deliverables; manual edits lock their values; seed and history controls; Markdown/JSON downloads and browser Print document; verified immutable project/experiment Save.
- WORD: nine naming/text modes, length/estimated-syllable/include/exclude/tone filters, unique returned lists, manual edits/locks, seed/history, TXT/CSV/JSON downloads and clipboard with failure feedback. English only; no trademark or online availability guarantee.
- WORD → Send to Brief creates a real BRIEF window with the selected/edited name locked. Generate preserves that lock. Projects can reopen saved BRIEF/WORD payloads with resolved outputs, inputs, locks and history.
- History shows the latest twenty entries while retaining the full saved/JSON history. Saved snapshots are new records, not silent overwrites or pruning.

## Evidence
Current integrated checks after the repetition bug fix: 131 unit tests in 31 files; 56 Chromium browser tests; 5 production cold-offline/update/cache-preservation tests. Prior 6 offline-plugin unit tests are also verified. New seed/replay/history/field-lock behavior passes Firefox/WebKit regressions. Strict TypeScript/build and Biome pass, and the final build stays below enforced cache/gzip budgets.

Firefox/WebKit matrix covers 36 cases including actual desktop handoff/reopen, module edits/locks/downloads/save, note storage, shell geometry/focus and project ZIP round trips. One Firefox renderer crash during an axe run passed a focused rerun; no test retry policy or audit exclusion hid it. Final browser permission-request behavior has explicit pending feedback and was checked in all three engines.

App-scoped automated WCAG A/AA checks and small/desktop screenshots were inspected; the real desktop at 390px is also captured by `tests/e2e/creative-shell.spec.ts`. This is not manual full conformance certification.

## Remaining before claiming full Gate 03
- PNG challenge-card and direct PDF download adapters are now complete. PDF is explicitly rasterized (no selectable text/font embedding), preserves Unicode through browser rendering, and paginates without truncating fields. PNG rejects cards taller than 4096px and recommends PDF. Exports are bounded to 50k characters/20 PDF pages; original editor text is preserved on failure.
- Export verification: 137 unit tests, 58 Chromium browser tests and 5 production offline tests passed; the new export cases also passed Firefox/WebKit. Independent pypdf/PDFium opened/rendered a 5-page Unicode-title PDF and Pillow decoded the PNG; first/final PDF pages and card were visually inspected.
- Broader curated datasets and more extensive semantic compatibility coverage. Syllables remain explicitly estimated.
- COLOR is integrated: BRIEF receives real validated palettes with locks; desktop handoff, saved reopen and portable backup flows pass all three browser engines.
- 2026-12-11 integration boundary: 185 unit tests/45 files, 74 Chromium tests, 76 Firefox/WebKit matrix cases and 6 production offline tests pass; lint/strict build/budgets pass. Gate 04 implementation acceptance is recorded in GATE_04.md. Broader dataset/semantic quality expansion above remains open; it is not silently relabeled complete.
- Later modes/features in MODULES.md remain explicitly later; no fake controls or placeholder creative engines were exposed.
