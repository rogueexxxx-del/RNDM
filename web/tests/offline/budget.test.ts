import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { offlineShell } from "../../apps/web/offline-shell";

function build(fileName: string, source: string) {
  const emitted: { fileName: string; source: string }[] = [];
  const hook = offlineShell().generateBundle;
  const run = (typeof hook === "function" ? hook : hook?.handler) as (
    this: unknown,
    options: object,
    bundle: object,
  ) => void;
  if (!run) throw new Error("Missing hook");
  run.call(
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
        source: "<html></html>",
      },
      [fileName]: { type: "asset", fileName, source },
    },
  );
  return emitted;
}
test("rejects essential shell over two MiB", () => {
  expect(() => build("assets/large.bin", "x".repeat(2 * 1024 * 1024))).toThrow(
    "budget exceeded",
  );
});
test("rejects JS and CSS gzip over their respective budgets", () => {
  for (const extension of ["js", "css"])
    expect(() =>
      build(
        `assets/random.${extension}`,
        randomBytes(200 * 1024).toString("base64"),
      ),
    ).toThrow("budget exceeded");
});
test("rejects remote runtime HTML/CSS assets", () => {
  expect(() =>
    build(
      "index.html",
      '<script src="https://remote.invalid/app.js"></script>',
    ),
  ).toThrow("Remote runtime");
  expect(() =>
    build("assets/a.css", "a{background:url(https://remote.invalid/a.png)}"),
  ).toThrow("Remote runtime");
});
test("rejects remote JavaScript runtime imports", () => {
  expect(() =>
    build("assets/remote.js", 'import("https://remote.invalid/app.js")'),
  ).toThrow("Remote runtime");
});
test("versions final bundled datasets and excludes source maps", () => {
  const first = build("assets/dataset.json", '{"v":1}')[0]?.source;
  const second = build("assets/dataset.json", '{"v":2}')[0]?.source;
  expect(first).not.toBe(second);
  expect(first).toContain("/assets/dataset.json");
  expect(build("assets/private.js.map", "private")[0]?.source).not.toContain(
    "/assets/private.js.map",
  );
});
