import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

async function open(page: Page) {
  await page.goto("/");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "GRID", exact: true }).click();
  return page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "GRID", exact: true }) });
}
async function exported(page: Page, app: Locator, format: string) {
  const pending = page.waitForEvent("download");
  await app
    .getByRole("button", { name: `Export ${format}`, exact: true })
    .click();
  const download = await pending;
  const path = await download.path();
  if (!path) throw new Error("Missing download");
  return readFile(path);
}
test("GRID facing-page preview, SVG, PNG and saved-project reopen retain layout options", async ({
  page,
}, info) => {
  const app = await open(page);
  const width = 400,
    height = 300;
  await app.getByLabel("Width", { exact: true }).fill(String(width));
  await app.getByLabel("Height", { exact: true }).fill(String(height));
  await app.getByLabel("Facing pages", { exact: true }).check();
  await app.getByLabel("Responsive CSS export", { exact: true }).check();
  await expect(
    app.getByRole("img", { name: "Grid preview", exact: true }),
  ).toHaveAttribute("data-width", String(width * 2));
  const svg = await exported(page, app, "SVG");
  expect(
    await page.evaluate((text) => {
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      return [
        Number(doc.documentElement.getAttribute("width")),
        doc.querySelectorAll("g[data-page]").length,
        doc.querySelector("[data-page=left]")?.getAttribute("transform"),
      ];
    }, svg.toString()),
  ).toEqual([width * 2, 2, `translate(${width} 0) scale(-1 1)`]);
  const png = await exported(page, app, "PNG");
  expect(
    await page.evaluate(async (data) => {
      const image = await createImageBitmap(
        new Blob([new Uint8Array(data)], { type: "image/png" }),
      );
      const dims = [image.width, image.height];
      image.close();
      return dims;
    }, Array.from(png)),
  ).toEqual([width * 2, height]);
  await app.getByRole("button", { name: "Save", exact: true }).click();
  await expect(app.getByRole("status")).toContainText("Saved locally");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Projects", exact: true }).click();
  const projects = page.locator("[data-window-id]").filter({
    has: page.getByRole("heading", { name: "Projects", exact: true }),
  });
  await projects
    .getByRole("region", { name: "Grid columns", exact: true })
    .getByRole("button", { name: "Open", exact: true })
    .click();
  const restored = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "GRID", exact: true }) })
    .last();
  await expect(
    restored.getByLabel("Facing pages", { exact: true }),
  ).toBeChecked();
  await expect(
    restored.getByLabel("Responsive CSS export", { exact: true }),
  ).toBeChecked();
  await expect(
    restored.getByRole("img", { name: "Grid preview", exact: true }),
  ).toHaveAttribute("data-width", String(width * 2));
  const builder = new AxeBuilder({ page })
    .include(".grid-app")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);

  const audit = await builder.analyze();
  expect(audit.violations).toEqual([]);
  await page.screenshot({ path: info.outputPath("grid-facing-pages.png") });
});
test("GRID responsive CSS actually reflows facing pages and tracks on a narrow viewport", async ({
  page,
}) => {
  const app = await open(page);
  await app.getByLabel("Facing pages", { exact: true }).check();
  await app.getByLabel("Responsive CSS export", { exact: true }).check();
  const bytes = await exported(page, app, "CSS");
  await page.evaluate((css) => {
    const style = document.createElement("style");
    style.textContent = css;
    const spread = document.createElement("div");
    spread.className = "spread";
    for (let p = 0; p < 2; p++) {
      const grid = document.createElement("div");
      grid.className = "grid";
      for (let i = 0; i < 8; i++) {
        const cell = document.createElement("div");
        cell.textContent = `Cell ${i}`;
        cell.style.minHeight = "24px";
        grid.append(cell);
      }
      spread.append(grid);
    }
    document.body.replaceChildren(style, spread);
  }, bytes.toString());
  expect(
    await page
      .locator(".spread")
      .evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
      ),
  ).toBe(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page
        .locator(".spread")
        .evaluate(
          (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
        ),
    )
    .toBe(1);
  expect(
    await page
      .locator(".grid")
      .first()
      .evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
      ),
  ).toBe(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
