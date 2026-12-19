import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("desktop caption targets pass the unfiltered WCAG audit", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("main", { name: "RNDM desktop" })).toBeVisible();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
});
test("system menu keyboard geometry and document focus restore work", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Scratchpad", exact: true }).click();
  const note = page.locator('[data-window-id="w2"]'),
    editor = note.getByRole("textbox", {
      name: "Scratchpad text",
      exact: true,
    });
  await editor.fill("Focus stays here");
  await note.getByRole("menuitem", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Save", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Save scratchpad", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.getByRole("heading", { name: "Controls", exact: true }).click();
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Scratchpad 2", exact: true })
    .click();
  await expect(editor).toBeFocused();
  const before = await note.boundingBox();
  if (!before) throw new Error("Missing bounds");
  await note.getByRole("button", { name: "Window menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Move", exact: true }).click();
  await expect(note).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Enter");
  const moved = await note.boundingBox();
  expect(moved?.x).toBe(before.x + 1);
  expect(moved?.y).toBe(before.y + 10);
  await note.getByRole("button", { name: "Window menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Size", exact: true }).click();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Escape");
  expect(await note.boundingBox()).toEqual(moved);
});
test("desktop shortcuts support keyboard button activation", async ({
  page,
}) => {
  await page.goto("/");
  const icon = page
    .getByRole("navigation", { name: "Desktop shortcuts" })
    .getByRole("button", { name: "Scratchpad", exact: true });
  await icon.focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toBeVisible();
});
