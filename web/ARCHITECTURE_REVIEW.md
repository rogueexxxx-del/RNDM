# Bootstrap architecture review

Status: review findings, not changes to accepted specifications. B0 remains pending.

## Gate 00 constraints
- Build custom React/TypeScript/CSS controls, not a component kit or a themed modern dashboard.
- Use the specified Arial fallback until a redistributable bitmap-like face is verified; do not copy Microsoft fonts or icons.
- Integer geometry is in logical CSS pixels. Test browser scaling at 125/150/200%; do not disable zoom or accessibility. Record visual deviations rather than silently accepting them.
- Keep component demonstrations independent of shell state, persistence and generation engines. No inert controls presented as implemented features.

## Resolve before the relevant dependent gate
| Target | Conflict or missing contract | Proposed resolution |
|---|---|---|
| 02 | Offline reload required before gate 08 PWA distribution | Implement functional offline cache/update support at 02; harden distribution at 08. |
| 02 | Determinism version coverage incomplete | Version PRNG, datasets, engines and relevant typography/effect dependencies; preserve resolved output. Separate semantic reproducibility from platform-dependent pixels. |
| 02 | IndexedDB and optional OPFS cannot share one transaction | Stage blobs before metadata commit; recover interrupted writes; garbage-collect only unreferenced blobs. Keep OPFS optional. |
| 02/07 | Snapshots pin revisions, but immutable revision storage unspecified | Add revision records and reference-aware retention before archive/board storage is implemented. |
| 02/07 | Portable archive lacks explicit experiments/presets/dependency history | Define complete manifest and round-trip semantics; include only legally redistributable fonts; report missing dependencies. |
| 06 | CHAOS crossbreeding conflicts with single parentId | Define multi-parent lineage and immutable experiment snapshots before crossbreeding. |
| 07 | Live-linked board editing/undo ownership unclear | Specify update-source versus detached-copy behavior and cross-window undo scope. |
| 07 | Tags, favorites, recycle-bin and board object types underspecified | Add validated discriminated contracts rather than untyped payload conventions. |
| 02/08 | Browser matrix and performance budgets unresolved | Confirm release browser support and concrete budgets by gate 02; gate 08 retains required Windows Tauri build. |

## Scope and approvals
- Roadmap 00–04 is the public MVP candidate; 05–08 remains complete-product scope. No deployment/publication authorized.
- Gate 00 must record desktop/small viewport baselines, keyboard behavior and scaling results; intentional fidelity deviations require approval.
- Bundled skills are supplied as project instructions and may be used locally under the user's registration request. They declare no redistribution license; do not publish them or invent a license.
- Downloaded skills are guidance, not authority to replace project requirements. Server/Next.js, remote runtime resources, cloud deployment, modern UI styling and permissive Tauri capability examples are not adopted.

Evidence: AGENTS.md, BOOTSTRAP.md, ARCHITECTURE.md, DESIGN_SYSTEM.md, DATA_SCHEMA.md, MODULES.md, PRD.md and ROADMAP.md; read-only requirements review. No application code exists yet.
