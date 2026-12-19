# Gate 02 — storage, deterministic generation and export foundations

Status: COMPLETE for ROADMAP Gate 02 exit criteria: deterministic tests, save/reopen, production cold offline reload and independent backup. Gates 01 caption/focus findings are resolved. Work has advanced to Gate 03; full ARCHIVE and installable/native distribution remain Gates 07–08.

## Delivered
- `packages/storage`: validated v1 Scratchpad projects and note assets; UUIDs, ISO timestamps, one note asset per project. Both stores commit in one transaction. Reads validate the stored relationship and record shapes.
- Adapter choice: native IndexedDB, isolated behind `NoteRepository`, instead of adding Dexie for this small first-schema slice. Dexie remains an architecture candidate; no third-party dependency was added. Three local workspaces were registered using an offline, script-disabled npm install and the lockfile was updated.
- Scratchpad File commands: Open, Save, Save as, Import backup, Export backup. Explicit Save persists text; desktop session serialization still contains no text or document bindings. Reloaded windows start blank; use File → Open to reopen a saved document.
- Optimistic revisions reject stale cross-tab writes, retaining the conflicting draft. Save as writes a new UUID so the draft can be recovered independently. Open/import require confirmation before replacing unsaved text.
- JSON note backups are independently downloadable `.rndm-note.json` files, strictly validated and limited to 128 KiB. Import always creates a new project/asset pair and never overwrites the source. Export requires a clean saved document. This is NOT the proposed portable `.rndm` ZIP format.
- A classic saved-document picker uses shared custom scrollbars; timestamps and short IDs distinguish duplicate titles. Import errors, quota failures and conflicts remain visible without silently deleting data.
- `packages/engines/randomness`: versioned typed seeds, UTF-16LE FNV-1a hashing, nonzero xorshift32 streams, [0,1) floats, rejection-sampled integer ranges and framed per-field seed derivation.
- `packages/engines/constraints`: canonical field ordering, independent streams, falsy locks, compatibility checks, bounded attempts and explicit failure results. `attempt-limit` is not proof of mathematical unsatisfiability. BRIEF/WORD integration is documented in GATE_03.md.
- Separate `rndm-projects` v2 repository now stores validated immutable projects, assets and experiments with resolved inputs/outputs, engine/dataset versions and locks. Native v1 migration and corrupt-upgrade rollback are tested; the original note DB is preserved.
- Projects app supports new note snapshots, saved creative-document reopening and actual portable `.rndm` ZIP STORE export/import. Manifest indexes, CRC-32, SHA-256, staged validation, path/size/reference/cycle checks and fresh-ID remapping protect round trips. Unsupported compression, blobs, fonts and boards reject explicitly; full archive management remains Gate 07.
- Storage estimates, explicit persistence requests and empty-library backup guidance are available. An unresolved browser permission request times out with a truthful pending message instead of freezing the app; Firefox denial/pending and Chromium/WebKit behavior are covered without mocked storage responses.
- Production-only service-worker precaching includes shell and bundled datasets; same-origin allowlist excludes arbitrary URLs/APIs/user data. Updates wait until old tabs close, without forced reload, skipWaiting or claiming clients. Failed installs preserve the active shell and unrelated caches, including the same-cache-identity regression.

## Verified evidence
- Full unit run: **130 passing tests in 31 files**, plus **6 offline build/budget unit tests**.
- Full Chromium run: **54 passing tests**, including real desktop WORD→BRIEF handoff/reopen, migration/archive tests and unchanged gallery screenshot comparisons.
- Biome (138 files), strict TypeScript and production build pass. **4 production offline tests** verify fresh-page cold boot with HTTP cache disabled, saved-note reopen, waiting updates with dirty editors and failed-install cache preservation.
- Browser checks use real IndexedDB, actual file chooser/download bytes and two separate tabs. They cover save/close/reload/reopen, offline opening after an online page load, valid backup/new-ID restore, corrupt JSON preserving text, stale-write rejection and Save-as recovery, unsaved replacement Cancel/Discard, and an injected asset-write quota failure whose native transaction rolls back both stores to zero records.
- The 390px open picker and creative apps passed scoped WCAG 2/2.1/2.2 A/AA axe checks. Shell caption spacing now passes an unfiltered desktop audit; no rules were excluded. Integrated small-screen BRIEF screenshot inspected.
- Firefox/WebKit matrix covers 36 cases. One Firefox renderer crash during an axe run passed a targeted rerun; this transient is recorded, not hidden by a retry policy. Final persistence-request/project round-trip checks pass in all three engines.
- Commands: `npm run check -- --write --max-diagnostics=10`, `npm run build`, `npm test -- --reporter=dot`, `npm run test:e2e`; final focused rerun uses `npm run test:e2e -- tests/e2e/storage.spec.ts`.

## Budgets and next gate
Production build enforces JavaScript gzip <=150 KiB, CSS gzip <=30 KiB and essential precache <=2 MiB. The generated `apps/web/dist/offline-budget.json` records actual metrics and allowlisted files; the integrated build is below all limits. No remote runtime assets or new third-party dependencies were introduced.

Start → BRIEF / WORD / Projects now opens real apps. Gate 03 is in progress, not the whole product finished. Browser eviction cannot be prevented unconditionally: keep independent exported backups. Full boards/blobs/fonts/archive editing, larger-library virtualization, installable PWA/native packaging and final performance/manual accessibility hardening retain their later roadmap scope.
