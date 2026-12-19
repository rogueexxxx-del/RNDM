# Browser matrix and artifact isolation

## Procedure
1. Identify the functional flows that must work across engines. Include window geometry, focus restoration, native dialogs, actual IndexedDB persistence, backup downloads/imports and failure recovery. Keep existing pixel baselines in their original engine; do not regenerate them to accommodate another engine.
2. Before parallel execution, give each runner its own output directory and reporter. For example:
   ```sh
   npm run test:e2e -- tests/e2e/shell-hardening.spec.ts --output=test-results-parent --reporter=list
   npm run test:e2e -- tests/e2e/projects.spec.ts --output=test-results-projects --reporter=list
   ```
   Give offline and creative runners distinct directories too. Configure independent outputDir values in dedicated configs when practical. Never share the default HTML report directory between simultaneous writers.
3. Check installed browsers using `npm exec --no -- playwright install --list`, then inspect available disk capacity. Install only missing engines. On a constrained system volume, select a cache on a roomier volume and set PLAYWRIGHT_BROWSERS_PATH for both installation and execution; do not move an already-working Chromium installation merely to add Firefox/WebKit.
   ```sh
   PLAYWRIGHT_BROWSERS_PATH="$RNDM_BROWSER_CACHE" npm exec --no -- playwright install --no-remove firefox webkit
   PLAYWRIGHT_BROWSERS_PATH="$RNDM_BROWSER_CACHE" npm exec --no -- playwright test --config=playwright.matrix.config.ts
   ```
   On Windows, pass a native forward-slash path as the variable value. These are POSIX-shell examples; for a portable npm command, use a small Node launcher that passes the environment to the Playwright CLI child process. Keep browser caches outside production assets and source-control inputs.
4. Use a separate matrix config with browserName firefox/webkit and behavior-only testMatch entries. A separate Chromium run can keep using its existing cache and visual baselines. Do not select Chromium under an alternate cache that contains only the newly installed engines.
5. Assign server ownership before parallel runs. Start a parent-owned server for shared execution or give each runner an independent port; separate output directories do not isolate server lifetimes. After a child exits, check readiness before the parent suite: child-process cleanup can terminate a server that appeared healthy during investigation. If a suite reports connection refusals, restore server readiness and rerun the affected scope rather than interpreting navigation failures as application regressions.
6. Run targeted checks during fixes, then the integrated suite at the batch boundary. After changing browser tooling, rerun Chromium, the configured Firefox/WebKit matrix, production offline tests, lint and strict build. Keep approved baselines unchanged and inspect new module screenshots. Report the actual engine/test scope; a browser listing, an installed binary, or a Chromium screenshot comparison is not execution evidence for another engine.

## Native accessibility-crash isolation
1. Reduce an axe/locator crash to a minimal page with a labeled native input. Read `element.ariaLabelledByElements` through `page.evaluate`, then query the same control with `page.getByLabel`. This separates browser cross-world ARIA reflection from application rendering and audit rules.
2. Save the minimal case as a browser-matrix regression and confirm it fails in the affected engine before changing dependencies.
3. If an upstream fix is verified, upgrade the pinned Playwright runner and install its matching browser revisions together. A previously validated recovery used Playwright 1.66.0 with Firefox build 1586 instead of Playwright 1.65.2 with Firefox build 1572; treat these as diagnostic history, not a permanent version ceiling.
4. Install every engine needed by subsequent runs with the same cache environment used for execution:
   ```sh
   PLAYWRIGHT_BROWSERS_PATH="$RNDM_BROWSER_CACHE" npm exec --no -- playwright install --no-remove chromium firefox webkit
   PLAYWRIGHT_BROWSERS_PATH="$RNDM_BROWSER_CACHE" npm run test:e2e -- --output=test-results-chromium --reporter=list
   ```
   A matrix launcher's cache setting does not propagate to separate direct CLI invocations.
5. Require both the native regression and the original accessibility cases to pass, then run the integrated boundary. Do not disable rules, skip the engine, alter valid app labels, or switch audit modes merely to hide the crash.

## Failure mechanisms
- Isolate artifacts before diagnosing an unexplained trace ENOENT: another Playwright invocation may have cleaned the shared directory, even when the page assertions passed.
- Reproduce a browser-specific failure in its own engine instead of weakening a shared assertion. Native dialog focus, popup dismissal and pointer capture require real browser interaction.
- Do not treat different engine rasterization as permission to overwrite an approved visual baseline. Separate appearance comparisons from portable behavior checks.
