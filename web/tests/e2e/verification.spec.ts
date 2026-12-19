import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("preview context menu visual baseline", async ({ page }) => {
  await page.goto("/gallery");
  await page.getByRole("img", { name: /preview, density/ }).focus();
  await page.keyboard.press("Shift+F10");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("menuitemradio", { name: "Landscape", exact: true }),
  ).toBeVisible();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
  await expect(page).toHaveScreenshot("gallery-context.png", {
    fullPage: true,
    animations: "disabled",
  });
});

test("dialog title controls visual baseline", async ({ page }) => {
  await page.goto("/gallery");
  await page.getByRole("menuitem", { name: "Help", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "About RNDM95", exact: true })
    .click();
  await page.getByRole("button", { name: "Window menu", exact: true }).click();
  await expect(
    page.getByRole("menuitem", { name: "Close", exact: true }),
  ).toBeVisible();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
  await expect(page).toHaveScreenshot("gallery-titlebar.png", {
    fullPage: true,
    animations: "disabled",
  });
});

test("combo dropdown visual baseline", async ({ page }) => {
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Interface scale:", exact: true })
    .click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page).toHaveScreenshot("gallery-combo.png", {
    fullPage: true,
    animations: "disabled",
  });
});

test("nested menu visual baseline", async ({ page }) => {
  await page.goto("/gallery");
  await page.getByRole("menuitem", { name: "View", exact: true }).click();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("menuitemradio", { name: "100%", exact: true }),
  ).toBeFocused();
  await expect(page).toHaveScreenshot("gallery-menu.png", {
    fullPage: true,
    animations: "disabled",
  });
});

test("current panels and native modal have no automatically detected WCAG A/AA violations", async ({
  page,
}) => {
  await page.goto("/gallery");
  for (const tab of ["General", "Display"]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  }
  await page
    .getByRole("combobox", { name: "Interface scale:", exact: true })
    .click();
  const comboAudit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(comboAudit.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("menuitem", { name: "View", exact: true }).click();
  await page.keyboard.press("ArrowRight");
  const menuAudit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(menuAudit.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.getByRole("menuitem", { name: "Help", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "About RNDM95", exact: true })
    .click();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("preview controls and validation stay functional without a network connection", async ({
  page,
  context,
}) => {
  const external: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("http://127.0.0.1:4173/"))
      external.push(request.url());
  });
  await page.goto("/gallery");
  await context.setOffline(true);
  await page
    .getByRole("checkbox", { name: "Show grid", exact: true })
    .uncheck();
  await expect(
    page.getByRole("img", { name: /Landscape blocks preview/ }),
  ).not.toHaveClass(/with-grid/);
  await page.getByRole("button", { name: "Lock preview", exact: true }).click();
  await expect(page.getByLabel(/Density:/)).toBeDisabled();
  await page.getByRole("button", { name: "Lock preview", exact: true }).click();
  await expect(page.getByLabel(/Density:/)).toBeEnabled();
  await page.getByLabel("Document name").fill("   ");
  await page
    .getByRole("button", { name: "Apply settings", exact: true })
    .click();
  await expect(page.getByRole("status")).toHaveText("Enter a document name.");
  await expect(page.getByLabel("Document name")).toBeFocused();
  await page.getByLabel("Document name").fill("Offline study");
  await page.getByLabel("Copies:", { exact: true }).fill("100");
  await page
    .getByRole("button", { name: "Apply settings", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "whole number from 1 to 99",
  );
  await page.getByLabel("Copies:", { exact: true }).fill("3");
  await page
    .getByRole("button", { name: "Apply settings", exact: true })
    .click();
  await expect(page.getByRole("status")).toHaveText(
    "Applied: Offline study · 3 copies.",
  );
  expect(external).toEqual([]);
});

for (const viewport of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "small", width: 390, height: 844 },
]) {
  test(`gallery ${viewport.name} visual baseline`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/gallery");
    await expect(
      page.getByRole("button", { name: "Apply settings", exact: true }),
    ).toBeVisible();
    await expect(page).toHaveScreenshot(`gallery-${viewport.name}.png`, {
      fullPage: true,
      animations: "disabled",
    });
  });
}
