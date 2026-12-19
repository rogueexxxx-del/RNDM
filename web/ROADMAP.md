# Dependency gates
Each gate: implement, test, update STATUS, report blockers. Do not mark complete without evidence. B0 skill download is mandatory before code.
| Gate | Deliverable | Exit evidence |
|---|---|---|
| B0 | Skill bootstrap | verified ledger |
| 00 | RNDM95 component gallery | visual baselines + keyboard tests |
| 01 | Shell/window manager | open/move/resize/minimize/restore/multiple windows |
| 02 | Storage, seeds, constraints, export foundation | deterministic tests, save/reopen, offline reload, backup |
| 03 | BRIEF + WORD | valid briefs, locks, naming, exports |
| 04 | COLOR + GRID | palette/contrast and geometry tests, usable exports |
| 05 | TYPE + FORM | font import, variable axes, vector/raster exports |
| 06 | FRAME + CHAOS | image import/sequence, branchable mutations |
| 07 | BOARD + full ARCHIVE | linked assets, snapshots, portable project round trip |
| 08 | Distribution | PWA offline, Windows Tauri build, performance/accessibility checks |
| 09 | Optional future | plugins/community/AI only after approval |
Public MVP candidate: gates 00–04 with basic archive; complete product gates 05–08. Advanced effects follow core reliability. Validate browser matrix and budgets at gate 02. Do not deploy or publish without approval.
