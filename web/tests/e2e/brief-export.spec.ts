import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("BRIEF downloads a decodable PNG challenge card with the edited output", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "BRIEF", exact: true }).click();
  const app = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "BRIEF", exact: true }) });
  await app.getByLabel("name", { exact: true }).fill("Café Orbit — 海");
  const ready = page.waitForEvent("download");
  await app.getByRole("menuitem", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Export PNG", exact: true }).click();
  const file = await ready;
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  const path = await file.path();
  if (!path) throw new Error("No PNG download");
  const bytes = await readFile(path);
  expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const image = await page.evaluate(
    async (raw) => {
      const blob = new Blob([new Uint8Array(raw)], { type: "image/png" });
      const bitmap = await createImageBitmap(blob);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return size;
    },
    [...bytes],
  );
  expect(image.width).toBe(1190);
  expect(image.height).toBeGreaterThan(600);
  expect(image.height).toBeLessThanOrEqual(4096);
  await file.saveAs(test.info().outputPath("brief-card.png"));
  await expect(app.getByRole("status")).toContainText("Exported PNG");
});
test("long BRIEF rejects an oversized PNG but exports the complete paginated PDF", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "BRIEF", exact: true }).click();
  const app = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "BRIEF", exact: true }) });
  await app.getByLabel("name", { exact: true }).fill("Café Orbit — 海");
  await app.getByLabel("concept", { exact: true }).fill("W".repeat(9000));
  await app.getByRole("menuitem", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Export PNG", exact: true }).click();
  await expect(app.getByRole("status")).toContainText("4096");
  await expect(app.getByLabel("concept", { exact: true })).toHaveValue(
    "W".repeat(9000),
  );
  const ready = page.waitForEvent("download");
  await app.getByRole("menuitem", { name: "File", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Export PDF (rasterized)", exact: true })
    .click();
  const download = await ready;
  const path = await download.path();
  if (!path) throw new Error("No PDF file");
  const bytes = await readFile(path);
  expect(bytes.subarray(0, 8).toString()).toBe("%PDF-1.4");
  expect(bytes.subarray(-32).toString()).toContain("%%EOF");
  expect(bytes.toString("latin1")).toContain("/DCTDecode");
  await download.saveAs(test.info().outputPath("brief-long.pdf"));
  await expect(app.getByRole("status")).toContainText("Exported PDF");
});
