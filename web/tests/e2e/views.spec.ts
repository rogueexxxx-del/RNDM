import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("views selection updates the real preview and keeps pane size across tabs", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "Views", exact: true }).click();
  const tree = page.getByRole("tree", { name: "Primitives", exact: true });
  await tree.getByRole("treeitem", { name: "Steps", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Primitive details", exact: true }),
  ).toContainText("Steps");
  const separator = page.getByRole("separator", { name: "Navigation size" });
  await separator.focus();
  await page.keyboard.press("End");
  await expect(separator).toHaveAttribute("aria-valuenow", "80");
  await page.getByRole("tab", { name: "General", exact: true }).click();
  await expect(page.getByRole("img", { name: /steps preview/ })).toBeVisible();
  await page.getByRole("tab", { name: "Views", exact: true }).click();
  await expect(separator).toHaveAttribute("aria-valuenow", "80");
  await tree
    .getByRole("treeitem", { name: "Primitives", exact: true })
    .getByText("Primitives", { exact: true })
    .click();
  await expect(
    page
      .getByRole("table", { name: "Primitive details", exact: true })
      .locator("tbody tr"),
  ).toHaveCount(3);
  const header = page.getByRole("columnheader", { name: "Name", exact: true });
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "descending");
});

test("splitter pointer dragging resizes panes without moving focus into their contents", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "Views", exact: true }).click();
  const separator = page.getByRole("separator", { name: "Navigation size" });
  await expect(separator).toHaveAttribute("aria-orientation", "vertical");
  const bounds = await separator.boundingBox();
  expect(bounds).not.toBeNull();
  if (!bounds) throw new Error("Missing splitter geometry");
  const initial = Number(await separator.getAttribute("aria-valuenow"));
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    bounds.x + bounds.width / 2 + 40,
    bounds.y + bounds.height / 2,
    { steps: 4 },
  );
  await page.mouse.up();
  expect(Number(await separator.getAttribute("aria-valuenow"))).toBeGreaterThan(
    initial,
  );
  await expect(separator).toBeFocused();
});

test("Views stay usable at small viewport and every interface scale", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gallery");
  for (const scale of ["100", "125", "150", "200"]) {
    await page.getByRole("tab", { name: "Display", exact: true }).click();
    await page
      .getByRole("combobox", { name: "Interface scale:", exact: true })
      .click();
    await page.getByRole("option", { name: `${scale}%`, exact: true }).click();
    await page.getByRole("tab", { name: "Views", exact: true }).click();
    await expect(
      page.getByRole("separator", { name: "Navigation size" }),
    ).toHaveAttribute("aria-orientation", "horizontal");
    await expect(
      page.getByRole("tree", { name: "Primitives", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});

for (const viewport of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "small", width: 390, height: 844 },
]) {
  test(`Views ${viewport.name} visual baseline`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/gallery");
    await page.getByRole("tab", { name: "Views", exact: true }).click();
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations).toEqual([]);
    await expect(page).toHaveScreenshot(
      `primitive-views-${viewport.name}.png`,
      { fullPage: true, animations: "disabled" },
    );
  });
}
