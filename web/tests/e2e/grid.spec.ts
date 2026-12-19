import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("GRID edits, retains valid preview, downloads SVG and saves resolved geometry", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "GRID", exact: true }).click();
  const app = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "GRID", exact: true }) });
  await app.getByLabel("Width", { exact: true }).fill("900");
  await expect(app.getByRole("img", { name: "Grid preview" })).toHaveAttribute(
    "data-width",
    "900",
  );
  await app.getByLabel("Width", { exact: true }).fill("0");
  await expect(app.getByRole("alert")).toContainText("positive");
  await expect(app.getByRole("img", { name: "Grid preview" })).toHaveAttribute(
    "data-width",
    "900",
  );
  await app.getByLabel("Width", { exact: true }).fill("900");
  const download = page.waitForEvent("download");
  await app.getByRole("button", { name: "Export SVG", exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("grid.svg");
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  if (!stream) throw new Error("Download stream unavailable");
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  expect(Buffer.concat(chunks).toString()).toContain('width="900"');
  await app.getByRole("button", { name: "Save", exact: true }).click();
  await expect(app.getByRole("status")).toContainText("Saved locally");
  for (const format of ["CSS", "JSON"] as const) {
    const ready = page.waitForEvent("download");
    await app
      .getByRole("button", { name: `Export ${format}`, exact: true })
      .click();
    const download = await ready;
    const path = await download.path();
    if (!path) throw new Error("Missing download");
    const text = await readFile(path, "utf8");
    if (format === "CSS") expect(text).toContain("width: 900px");
    else {
      const saved = JSON.parse(text);
      expect(saved.kind).toBe("grid");
      expect(saved.inputs.width).toBe(900);
      expect(saved.output.width).toBe(900);
    }
  }
});

test("isolated GRID generates, locks, decodes PNG and downloads raster PDF", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {GridApp} from '/src/creative/GridApp.tsx';document.body.replaceChildren();const h=document.createElement('div');h.style.cssText='height:800px;width:950px;max-width:100%';document.body.append(h);ReactDOM.createRoot(h,{identifierPrefix:'grid-test'}).render(React.createElement(GridApp,{onDirty:()=>{}}));`,
  });
  const seed = page.getByLabel("Seed", { exact: true });
  await expect(seed).toBeVisible();
  const first = await seed.inputValue();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(seed).not.toHaveValue(first);
  await seed.fill("Quiet Mint Window");
  await page.getByLabel("Columns", { exact: true }).fill("4");
  await page.getByLabel("Lock Columns", { exact: true }).check();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(seed).toHaveValue("Quiet Mint Window");
  await expect(page.getByLabel("Columns", { exact: true })).toHaveValue("4");
  for (const format of ["PNG", "PDF"] as const) {
    const ready = page.waitForEvent("download");
    await page
      .getByRole("button", { name: `Export ${format}`, exact: true })
      .click();
    const download = await ready;
    const path = await download.path();
    if (!path) throw new Error("Missing download");
    const bytes = await readFile(path);
    await download.saveAs(
      test.info().outputPath(`grid.${format.toLowerCase()}`),
    );
    if (format === "PNG") {
      const size = await page.evaluate(
        async (raw) => {
          const bitmap = await createImageBitmap(
            new Blob([new Uint8Array(raw)], { type: "image/png" }),
          );
          const size = { width: bitmap.width, height: bitmap.height };
          bitmap.close();
          return size;
        },
        [...bytes],
      );
      expect(size).toEqual({ width: 800, height: 1000 });
    } else {
      expect(bytes.subarray(0, 8).toString()).toBe("%PDF-1.4");
      expect(bytes.toString("latin1")).toContain("/DCTDecode");
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: "Generate", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("grid-small.png"),
    fullPage: true,
  });
  // 390 physical pixels at 200% zoom leaves a 195 CSS-pixel layout viewport.
  await page.setViewportSize({ width: 195, height: 422 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(195);
});
