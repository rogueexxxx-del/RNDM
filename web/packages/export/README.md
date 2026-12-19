# Portable project export foundation

No third-party dependencies. `exportProjectArchive(bundle): Promise<Uint8Array>` produces a real single-disk ZIP `.rndm`, using **ZIP STORE (method 0, deliberately no compression)**. `parseProjectArchive(bytes): Promise<ProjectBundle>` stages the complete archive and validates it; it never opens or writes a database. Commit only after parse succeeds: `await repository.importBundle(await parseProjectArchive(bytes))`.

Contents: `manifest.json` (`format:'rndm'`, `schemaVersion:2`, full project, asset/experiment indexes), `assets/<uuid>.json`, `experiments/<uuid>.json`. Each index entry has `id`, `path`, SHA-256 of exact UTF-8 entry bytes. ZIP headers carry CRC-32. No blobs, fonts, previews, directories or board support is claimed.

The deliberately bounded adapter rejects compression (including DEFLATE), encryption, descriptors, extras/comments, multiple disks, ZIP64, unsafe paths/traversal, duplicate/unlisted entries, noncontiguous/overlapping offsets, mismatched local/central headers, invalid UTF-8/JSON, missing indexes/references, CRC/hash failures, cycles and unsupported project schema. It accepts its strict UTF-8 STORE profile, not every ZIP variant; externally repacked archives may be rejected. Total ZIP size is at most 16 MiB and 1257 entries, with validated project limits of 8 MiB / 256 assets / 1000 experiments. CRC/SHA provide corruption detection, **not authenticity/signatures**; trusted application validation remains required.

Other adapters: `exportJson(value)` returns formatted JSON text; `exportCsv(rows)` returns quoted RFC-style CSV with CRLF (not a spreadsheet formula sanitizer); `exportText(text)` / `exportMarkdown(text)` return UTF-8 bytes without modifying their content. UI owns file names, MIME/download mechanics and unsaved-draft confirmation.

Verification: real Chromium portable round trip and malicious/corrupt-byte tests in `tests/e2e/projects.spec.ts`; independent Python `zipfile` read/testzip verified exported bytes as valid STORE ZIP. Existing Scratchpad `.rndm-note.json` remains a separate format, not a ZIP alias.
