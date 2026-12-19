# Offline release checks

Integration (parent-owned files):

```ts
// apps/web/vite.config.ts
import { offlineShell } from "./offline-shell.ts";
// plugins: [react(), offlineShell()]

// apps/web/src/main.tsx
import { registerOffline } from "./offline";
registerOffline();
```

Run from the repository root:

```sh
npx vitest run --config tests/offline/vitest.config.ts
npx playwright test --config playwright.offline.config.ts --reporter=list
```

The browser config builds the current complete application into `apps/web/dist-offline`, then owns a strict loopback preview on port 4174. It does not reuse or stop the development server. Test output is isolated in `test-results-offline`; no HTML reports. A test-only transform supplies registration only when the parent entry has not integrated it yet.

The generated `offline-budget.json` reports exact gzip byte totals (sum across JS/CSS files), uncompressed essential precache bytes and all final asset URLs. The build rejects JS >153600 bytes gzip, CSS >30720 bytes gzip, essential precache >2097152 bytes and literal remote HTML/CSS/JavaScript resource dependencies. This static scan is a guardrail, not a general JavaScript network-behavior proof.

Browser checks use fresh isolated contexts, save a real note through the UI, close the original tab, disable HTTP cache, go offline and open the note again from a fresh page. They also cover gallery navigation, URL/API cache exclusion, waiting-update protection of unsaved text, activation cleanup after tabs close, and failed-install rollback that preserves unrelated caches. Update tests temporarily change only the generated worker, restore it in finally and run serially.

Keep worker registration after window load. Never force activation, claim clients, reload on update or clean user databases. Validate response status, redirect/opaque state and shell MIME types: SPA preview servers can return HTTP 200 HTML for missing asset paths, so status-only installation checks are insufficient. IndexedDB is not a shell cache and must remain independent.
