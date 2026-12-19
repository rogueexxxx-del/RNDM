import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("isolated FORM replays, reorders real effects, downloads and reopens exact local snapshot", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {FormApp} from '/src/creative/FormApp.tsx';document.body.replaceChildren();const h=document.createElement('main');h.style.cssText='height:800px;width:950px;max-width:100%';document.body.append(h);window.formRoot=ReactDOM.createRoot(h,{identifierPrefix:'form-test'});window.formRoot.render(React.createElement(FormApp,{onDirty:()=>{}}));`,
  });
  const seed = page.getByLabel("Seed", { exact: true }),
    preview = page.getByRole("img", { name: "Form preview" });
  await expect(seed).toBeVisible();
  const first = await seed.inputValue();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(seed).not.toHaveValue(first);
  await seed.fill("literal form replay");
  await page.getByLabel("Count", { exact: true }).fill("24");
  await page.getByLabel("Lock Count", { exact: true }).check();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(seed).toHaveValue("literal form replay");
  await expect(page.getByLabel("Count", { exact: true })).toHaveValue("24");
  const generated = await preview.getAttribute("src");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(preview).toHaveAttribute("src", generated!);
  await page.getByLabel("Count", { exact: true }).fill("");
  await expect(page.getByRole("alert")).toContainText("count");
  await expect(preview).toHaveAttribute("src", generated!);
  await page.getByLabel("Count", { exact: true }).fill("24");
  await page.getByRole("combobox", { name: "New effect" }).click();
  await page.getByRole("option", { name: "translateX", exact: true }).click();
  await page.getByRole("button", { name: "Add effect", exact: true }).click();
  await page.getByRole("combobox", { name: "New effect" }).click();
  await page.getByRole("option", { name: "rotate", exact: true }).click();
  await page.getByRole("button", { name: "Add effect", exact: true }).click();
  const ordered = await preview.getAttribute("src");
  await page.getByRole("button", { name: "Move effect 2 up" }).click();
  await expect(preview).not.toHaveAttribute("src", ordered!);
  const savedPreview = await preview.getAttribute("src");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Saved locally and verified",
  );
  for (const format of ["SVG", "PNG", "PDF", "JSON"] as const) {
    const ready = page.waitForEvent("download");
    await page
      .getByRole("button", { name: `Export ${format}`, exact: true })
      .click();
    const download = await ready;
    const path = test.info().outputPath(`form.${format.toLowerCase()}`);
    await download.saveAs(path);
    const bytes = await readFile(path);
    if (format === "SVG") {
      expect(bytes.toString()).toContain("<path");
      expect(bytes.toString()).not.toMatch(/NaN|Infinity/);
    }
    if (format === "JSON") {
      const parsed = JSON.parse(bytes.toString());
      expect(parsed.kind).toBe("form");
      expect(parsed.version).toBe("form-v1");
      expect(parsed.inputs.count).toBe(24);
      expect(parsed.effects.map((e: { kind: string }) => e.kind)).toEqual([
        "rotate",
        "translateX",
      ]);
    }
    if (format === "PDF") {
      expect(bytes.subarray(0, 8).toString()).toBe("%PDF-1.4");
      expect(bytes.toString("latin1")).toContain("/DCTDecode");
      await expect(page.getByRole("status")).toContainText("rasterized");
    }
    if (format === "PNG") {
      const size = await page.evaluate(
        async (raw) => {
          const bitmap = await createImageBitmap(
            new Blob([new Uint8Array(raw)], { type: "image/png" }),
          );
          const size = [bitmap.width, bitmap.height];
          bitmap.close();
          return size;
        },
        [...bytes],
      );
      expect(size).toEqual([640, 640]);
    }
  }
  await page.reload();
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {FormApp} from '/src/creative/FormApp.tsx';import {ProjectRepository} from '/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/storage/src/projects.ts';const r=new ProjectRepository();const list=await r.list();const item=list.find(p=>p.title.startsWith('Form '));if(!item)throw new Error('No FORM project');const bundle=await r.load(item.id);r.close();document.body.replaceChildren();const h=document.createElement('main');h.style.cssText='height:800px;width:950px;max-width:100%';document.body.append(h);ReactDOM.createRoot(h).render(React.createElement(FormApp,{onDirty:()=>{},initialData:bundle.assets[0].payload}));`,
  });
  await expect(page.getByRole("img", { name: "Form preview" })).toHaveAttribute(
    "src",
    savedPreview!,
  );
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: test.info().outputPath("form-small.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
