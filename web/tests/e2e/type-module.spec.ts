import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("TYPE editing, seeded history, real decoded exports and verified save", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {TypeApp} from '/src/creative/TypeApp.tsx';document.body.innerHTML='';const host=document.createElement('div');host.style.cssText='height:700px;width:900px';document.body.append(host);ReactDOM.createRoot(host).render(React.createElement(TypeApp,{onDirty:()=>{}}));`,
  });
  await page.getByLabel("Specimen text").fill("TYPE <Unicode Ω>");
  await page.getByLabel("Seed", { exact: true }).fill("browser-type");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(page.getByRole("button", { name: "Restore 1" })).toBeVisible();
  for (const format of ["SVG", "PNG", "PDF", "CSS", "tokens", "JSON"]) {
    const event = page.waitForEvent("download");
    await page
      .getByRole("button", { name: `Export ${format}`, exact: true })
      .click();
    const d = await event;
    const p = await d.path();
    if (!p) throw Error("Missing download");
    const bytes = await readFile(p);
    expect(bytes.length).toBeGreaterThan(50);
    if (format === "JSON")
      expect(JSON.parse(bytes.toString()).kind).toBe("type");
    if (format === "tokens")
      expect(JSON.parse(bytes.toString()).version).toBe("type-v1");
    if (format === "CSS") expect(bytes.toString()).toContain("font-family");
    if (format === "SVG") {
      expect(
        await page.evaluate(
          (s) =>
            new DOMParser()
              .parseFromString(s, "image/svg+xml")
              .querySelector("parsererror") === null,
          bytes.toString(),
        ),
      ).toBe(true);
    }
    if (format === "PNG") {
      expect(
        await page.evaluate(async (base64) => {
          const b = await (
            await fetch("data:image/png;base64," + base64)
          ).blob();
          const image = await createImageBitmap(b);
          const size = [image.width, image.height];
          image.close();
          return size;
        }, bytes.toString("base64")),
      ).toEqual([1200, 900]);
    }
    if (format === "PDF")
      expect(bytes.subarray(0, 8).toString()).toBe("%PDF-1.4");
  }
  await page
    .getByLabel("Font import")
    .setInputFiles("C:/Windows/Fonts/arial.ttf");
  await expect(page.getByRole("status")).toContainText("Memory only");
  expect(
    await page.evaluate(() =>
      Array.from(document.fonts).some((f) => f.family.startsWith("RNDMType")),
    ),
  ).toBe(true);
  await page.getByLabel("Font import").setInputFiles({
    name: "invalid.ttf",
    mimeType: "font/ttf",
    buffer: Buffer.alloc(20),
  });
  await expect(page.getByRole("status")).toContainText(
    "Unsupported font signature",
  );
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Saved locally and verified",
  );
});
