import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

import { expect, type Page, test } from "@playwright/test";

async function mount(page: Page) {
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {ColorApp} from '/src/creative/ColorApp.tsx';document.body.replaceChildren();const h=document.createElement('div');h.style.cssText='height:800px;width:950px;max-width:100%';document.body.append(h);ReactDOM.createRoot(h,{identifierPrefix:'color-test'}).render(React.createElement(ColorApp,{onDirty:()=>{}}));`,
  });
  await expect(
    page.getByRole("button", { name: "Generate", exact: true }),
  ).toBeVisible();
}
async function paletteValues(page: Page) {
  return page
    .locator(".color-swatch input[type=text]")
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value));
}

test("COLOR locks, replay, history and actual exports", async ({
  page,
  context,
}, info) => {
  await mount(page);
  const count = page.getByLabel("Swatches", { exact: true });
  await count.fill("");
  await expect(count).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "Generate", exact: true }),
  ).toBeDisabled();
  await count.fill("5");
  const invalid = page.getByLabel("HEX 2", { exact: true });
  const previous = await invalid.inputValue();
  await invalid.fill("#nope");
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeDisabled();
  await invalid.press("Escape");
  await expect(invalid).toHaveValue(previous);
  const untouched = page.getByLabel("HEX 3", { exact: true });
  await untouched.focus();
  await untouched.press("Tab");
  await expect(page.getByLabel("Lock swatch 3")).not.toBeChecked();
  const gen = page.getByRole("button", { name: "Generate", exact: true });
  await expect(gen).toBeVisible();
  const seed = page.getByLabel("Seed", { exact: true });
  const first = await seed.inputValue();
  await gen.click();
  expect(await seed.inputValue()).not.toBe(first);
  await page.getByLabel("HEX 1", { exact: true }).fill("#123456");
  await page.getByLabel("HEX 1", { exact: true }).press("Tab");
  await expect(page.getByLabel("Lock swatch 1")).toBeChecked();
  await seed.fill("quiet-river");
  await gen.click();
  const colors = await page
    .locator(".color-swatch input[type=text]")
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value));
  await gen.click();
  expect(
    await page
      .locator(".color-swatch input[type=text]")
      .evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value)),
  ).toEqual(colors);
  await page.getByRole("button", { name: /^2\. quiet-river$/ }).click();
  expect(await paletteValues(page)).toEqual(colors);
  await page.getByLabel("Lock seed", { exact: true }).uncheck();
  await gen.click();
  expect(await seed.inputValue()).not.toBe("quiet-river");
  expect((await paletteValues(page))[0]).toBe("#123456");
  await context.setOffline(true);
  for (const format of ["JSON", "CSS", "SVG", "PNG", "GPL"]) {
    await page.getByRole("menuitem", { name: "File", exact: true }).click();
    const pending = page.waitForEvent("download");
    await page
      .getByRole("menuitem", { name: `Export ${format}`, exact: true })
      .click();
    const download = await pending;
    const path = await download.path();
    expect(path).toBeTruthy();
    if (!path) throw new Error("Download was not saved");
    const bytes = await readFile(path);
    expect(bytes.length).toBeGreaterThan(30);
    if (format === "JSON")
      expect(JSON.parse(bytes.toString()).colors[0]).toBe("#123456");
    if (format === "PNG")
      expect([...bytes.subarray(0, 8)]).toEqual([
        137, 80, 78, 71, 13, 10, 26, 10,
      ]);
    if (format === "CSS")
      expect(bytes.toString()).toContain("--color-1: #123456;");
    if (format === "GPL")
      expect(bytes.toString()).toContain("18 52 86\t#123456");
    if (format === "SVG")
      expect(
        await page.evaluate((text) => {
          const xml = new DOMParser().parseFromString(text, "image/svg+xml");
          return [
            xml.querySelectorAll("parsererror").length,
            xml.querySelectorAll("rect").length,
            xml.querySelector("rect")?.getAttribute("fill"),
          ];
        }, bytes.toString()),
      ).toEqual([0, 5, "#123456"]);
    if (format === "PNG")
      expect(
        await page.evaluate(async (data) => {
          const image = await createImageBitmap(
            new Blob([new Uint8Array(data)], { type: "image/png" }),
          );
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.drawImage(image, 0, 0);
          const result = [
            image.width,
            image.height,
            ...ctx.getImageData(10, 10, 1, 1).data,
          ];
          image.close();
          return result;
        }, Array.from(bytes)),
      ).toEqual([600, 160, 18, 52, 86, 255]);
  }
  await gen.click();
  await expect(page.getByRole("status")).toContainText("Generated");
  await page.screenshot({ path: info.outputPath("color-desktop.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(gen).toBeVisible();
  await page.screenshot({ path: info.outputPath("color-small.png") });
});
test("COLOR contrast, local extraction, rejected file and accessibility", async ({
  page,
}) => {
  await mount(page);
  for (const [index, value] of [
    [1, "#000000"],
    [2, "#FFFFFF"],
  ] as const) {
    const input = page.getByLabel(`HEX ${index}`, { exact: true });
    await input.fill(value);
    await input.press("Tab");
  }
  await expect(page.locator(".color-workspace")).toContainText("21.00:1");
  const builder = new AxeBuilder({ page })
    .include(".color-app")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);

  const result = await builder.analyze();
  expect(result.violations).toEqual([]);
  const original = await paletteValues(page);
  await page.getByLabel("Extract image", { exact: true }).setInputFiles({
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("bad image"),
  });
  await expect(page.getByRole("status")).toContainText("could not be decoded");
  expect(await paletteValues(page)).toEqual(original);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(0, 0, 2, 2);
    return c.toDataURL("image/png").split(",")[1] ?? "";
  });
  await page.getByLabel("Extract image", { exact: true }).setInputFiles({
    name: "red.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(page.getByRole("status")).toContainText(
    "Extracted 1 sampled colors",
  );
  await expect
    .poll(async () => (await paletteValues(page)).slice(0, 3))
    .toEqual(["#000000", "#FFFFFF", "#FF0000"]);
});
test("COLOR ASE exports actual RGB swatches", async ({ page }, info) => {
  await mount(page);
  await page.getByLabel("HEX 1", { exact: true }).fill("#123456");
  await page.getByLabel("HEX 1", { exact: true }).press("Tab");
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  const command = page.getByRole("menuitem", {
    name: "Export ASE",
    exact: true,
  });
  await expect(command).toBeVisible();
  const pending = page.waitForEvent("download");
  await command.click();
  const download = await pending;
  await download.saveAs(info.outputPath("palette.ase"));
  const bytes = await readFile(info.outputPath("palette.ase"));
  expect(bytes.subarray(0, 4).toString()).toBe("ASEF");
  expect(bytes.readUInt16BE(4)).toBe(1);
  expect(bytes.readUInt32BE(8)).toBe(5);
  let offset = 12;
  for (let i = 0; i < 5; i++) {
    expect(bytes.readUInt16BE(offset)).toBe(1);
    const size = bytes.readUInt32BE(offset + 2),
      end = offset + 6 + size;
    offset += 6;
    const units = bytes.readUInt16BE(offset);
    offset += 2;
    expect(bytes.readUInt16BE(offset + (units - 1) * 2)).toBe(0);
    offset += units * 2;
    expect(bytes.subarray(offset, offset + 4).toString()).toBe("RGB ");
    offset += 4;
    if (i === 0) {
      expect(bytes.readFloatBE(offset)).toBeCloseTo(18 / 255, 6);
      expect(bytes.readFloatBE(offset + 4)).toBeCloseTo(52 / 255, 6);
      expect(bytes.readFloatBE(offset + 8)).toBeCloseTo(86 / 255, 6);
    }
    offset += 12;
    expect(bytes.readUInt16BE(offset)).toBe(2);
    offset += 2;
    expect(offset).toBe(end);
  }
  expect(offset).toBe(bytes.length);
});
test("COLOR legacy replay survives history and an explicit generator upgrade", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {ColorApp} from '/src/creative/ColorApp.tsx';import{generatePalette}from'/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/modules/color/src/index.ts';const inputs={seed:'legacy/raw-seed:001',harmony:'mono',count:5};const generated=generatePalette(inputs,{},'color-hsl-v1');if(!generated.ok)throw Error(generated.error);document.body.replaceChildren();const host=document.createElement('div');host.style.cssText='height:800px;width:950px;max-width:100%';document.body.append(host);ReactDOM.createRoot(host,{identifierPrefix:'legacy-color'}).render(React.createElement(ColorApp,{onDirty:()=>{},initialData:{kind:'color',inputs,colors:generated.colors,locks:{},history:[]}}));`,
  });
  const seed = page.getByLabel("Seed", { exact: true });
  await expect(seed).toHaveValue("legacy/raw-seed:001");
  const previous = await paletteValues(page);
  await page.getByLabel("Lock seed", { exact: true }).check();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  expect(await paletteValues(page)).toEqual(previous);
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Use latest generator", exact: true })
    .click();
  expect(await paletteValues(page)).not.toEqual(previous);
  await expect(seed).toHaveValue("legacy/raw-seed:001");
  await page
    .getByRole("button", { name: "1. legacy/raw-seed:001", exact: true })
    .click();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  expect(await paletteValues(page)).toEqual(previous);
});
test("COLOR verified local save", async ({ page }) => {
  await mount(page);
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved locally");
});
