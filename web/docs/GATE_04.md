# Gate 04 — COLOR and GRID

Status: implementation acceptance verified, 2026-12-11. No full-product, native-distribution, or human-signoff claim.

## Working scope
- COLOR: versioned harmony generation, per-swatch edits/locks, explicit anchor conflicts, seed/history replay, HEX/RGB/HSL/OKLCH, WCAG contrast, gradient preview and bounded local image sampling.
- COLOR exports: JSON/CSS/SVG/PNG/GPL/ASE; immutable local saves, Projects reopen, portable project backups and real palette handoff into BRIEF.
- GRID: column/modular/baseline/manuscript/asymmetric layouts; dimensions/units/DPI/bleed/margins/gutters/rows/columns; locks, seeded generation/history, impossible-geometry rejection and retained last valid preview.
- GRID: mirrored facing-page spreads, responsive CSS export, SVG/PNG/raster PDF/CSS/JSON downloads, saved layout-options reopen and classic scrollable editor.
- Old generator replay remains version-specific; upgrading is explicit. Named seeds preserve literal manually entered and archived seeds.

## Integrated evidence
- `npm run check`: 178 files, clean. `npm run build`: strict TypeScript and production build pass; enforced budgets pass.
- `npm test`: 185 tests / 45 files pass at this integration boundary.
- `PLAYWRIGHT_BROWSERS_PATH=H:/RNDM/.browser-cache npm run test:e2e -- --output=test-results-resume-final-chromium --reporter=list`: 74 passed, including unchanged visual baselines.
- `PLAYWRIGHT_BROWSERS_PATH=H:/RNDM/.browser-cache npm run test:offline -- --output=test-results-resume-final-offline --reporter=list`: 6 passed, including production COLOR/GRID cold offline boot, generation, save and export.
- `npm run test:matrix -- --output=test-results-resume-final-matrix --reporter=list`: 76 Firefox/WebKit cases passed, including exports, replay, storage, handoff and unfiltered tagged accessibility checks.
- Facing-page screenshot inspected: intact toolbar/status, coherent mirrored two-page preview, single mode/unit labels and usable classic scrollbar.

## Resolved blocker
Firefox accessibility runs crashed reproducibly. A minimal native ARIA-reflection/locator regression reproduced the failure independently of app UI. Pinned Playwright upgraded from 1.65.2 to 1.66.0 with matching browser binaries; native regression and original audits now pass in all three engines. No accessibility rules disabled or browsers skipped.

## Limits and next stage
Image sampling is approximate; ASE is RGB-only without ICC, and Adobe desktop import was not tested. PDFs are rasterized. Automated audits are not full accessibility certification. Later image effects and experimental grid modes remain roadmap scope. Next implementation gate: 05 TYPE + FORM; no deployment authorized.
