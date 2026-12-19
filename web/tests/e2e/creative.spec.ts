import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function mount(page: Page, app: "Brief" | "Word") {
  page.on("pageerror", (error) =>
    console.log("creative browser error:", error.message),
  );
  page.on("console", (message) => {
    if (message.type() === "error") console.log(message.text());
  });
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {${app}App} from '/src/creative/${app}App.tsx';for(const el of document.body.children)if(el instanceof HTMLElement)el.remove();const host=document.createElement('div');host.style.cssText='height:700px;width:850px;max-width:100%;';document.body.append(host);ReactDOM.createRoot(host).render(React.createElement(${app}App,{onDirty:()=>{}}));`,
  });
  await expect(
    page.getByRole("button", { name: "Generate", exact: true }),
  ).toBeVisible();
}
for (const app of ["Brief", "Word"] as const)
  test(`${app} offline generation and app accessibility`, async ({
    page,
    context,
  }, testInfo) => {
    await mount(page, app);
    await page.screenshot({ path: testInfo.outputPath(`${app}-desktop.png`) });
    const result = await new AxeBuilder({ page })
      .include(".creative-app")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(result.violations).toEqual([]);
    await context.setOffline(true);
    await page.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Generated");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: testInfo.outputPath(`${app}-small.png`) });
    await expect(
      page.getByRole("button", { name: "Generate", exact: true }),
    ).toBeVisible();
  });
test("WORD actual filters, edit locks, JSON download and verified local save", async ({
  page,
}) => {
  await mount(page, "Word");
  await page.getByLabel("Word 1", { exact: true }).fill("My edited name");
  await page.getByLabel("Seed", { exact: true }).fill("browser-seed");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(page.getByLabel("Word 1", { exact: true })).toHaveValue(
    "My edited name",
  );
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved locally");
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("menuitem", { name: "Export JSON", exact: true })
    .click();
  const file = await download;
  const path = await file.path();
  if (!path) throw new Error("Download missing from browser");
  const doc = JSON.parse(await readFile(path, "utf8"));
  expect(doc.words[0]).toBe("My edited name");
  expect(doc.history).toHaveLength(1);
  await page.getByLabel("Include text", { exact: true }).fill("zzzzzzz");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Unsatisfiable");
  await expect(page.getByLabel("Word 1", { exact: true })).toHaveValue(
    "My edited name",
  );
});
test("BRIEF actual locks, Markdown download and verified local save", async ({
  page,
}) => {
  await mount(page, "Brief");
  await page.getByLabel("name", { exact: true }).fill("Browser project");
  await page.getByLabel("Seed", { exact: true }).fill("brief-browser");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(page.getByLabel("name", { exact: true })).toHaveValue(
    "Browser project",
  );
  await expect(page.getByLabel("Lock name", { exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved locally");
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("menuitem", { name: "Export Markdown", exact: true })
    .click();
  const file = await download;
  const path = await file.path();
  if (!path) throw new Error("Download missing from browser");
  expect(await readFile(path, "utf8")).toContain("# Browser project");
});
