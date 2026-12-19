import { expect, test } from "@playwright/test";

// Firefox 1572 corrupts ARIA-reflection caches shared by the page and
// Playwright's isolated world (microsoft/playwright#44135). Axe reads these
// properties too; keep the small native repro independent of axe and app UI.
test("ARIA reflection remains safe across page and locator worlds", async ({
  page,
}) => {
  await page.setContent(`
    <main><section aria-labelledby="title"><h1 id="title">Palette</h1>
      <label for="seed">Seed</label><input id="seed">
    </section></main>
  `);
  expect(
    await page.evaluate(
      () => document.querySelector("section")?.ariaLabelledByElements?.length,
    ),
  ).toBe(1);
  await expect(page.getByLabel("Seed", { exact: true })).toHaveCount(1);
  await page.getByLabel("Seed", { exact: true }).fill("quiet-river");
  await expect(page.getByLabel("Seed", { exact: true })).toHaveValue(
    "quiet-river",
  );
});
