import { describe, expect, it } from "vitest";
import { offlineShell } from "../../apps/web/offline-shell";

describe("offline build", () => {
  it("emits a content-versioned worker and budget report", async () => {
    const plugin = offlineShell();
    const emitted: { fileName: string; source: string }[] = [];
    const hook = plugin.generateBundle;
    const run = (typeof hook === "function" ? hook : hook?.handler) as (
      this: unknown,
      options: object,
      bundle: object,
    ) => void;
    if (!run) throw new Error("Missing generateBundle hook");
    await run.call(
      {
        emitFile: (value: { fileName: string; source: string }) =>
          emitted.push(value),
        error: (message: string) => {
          throw new Error(message);
        },
      },
      {},
      {
        "index.html": {
          type: "asset",
          fileName: "index.html",
          source: '<script src="/assets/a.js"></script>',
        },
        "assets/a.js": {
          type: "chunk",
          fileName: "assets/a.js",
          code: "console.log(1)",
        },
      },
    );
    const sw = emitted.find((item) => item.fileName === "sw.js")?.source;
    expect(sw).toContain("rndm-shell-");
    expect(sw).toContain("/assets/a.js");
    expect(sw).not.toContain("skipWaiting");
    expect(sw).not.toContain("clients.claim");
    expect(
      emitted.some((item) => item.fileName === "offline-budget.json"),
    ).toBe(true);
  });
});
