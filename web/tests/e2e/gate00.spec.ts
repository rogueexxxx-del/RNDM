import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("file chooser and loaded progress visual baseline", async ({ page }) => {
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "System", exact: true }).click();
  await page.getByRole("button", { name: "Open file", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Open file", exact: true });
  const data = Buffer.from("RNDM local file check\n");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "gate00.txt",
    mimeType: "text/plain",
    buffer: data,
  });
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
  await expect(page).toHaveScreenshot("local-file-dialog.png", {
    fullPage: true,
    animations: "disabled",
  });
  await dialog.getByRole("button", { name: "Open", exact: true }).click();
  await expect(
    page.getByRole("progressbar", { name: "File read progress" }),
  ).toHaveAttribute("aria-valuenow", String(data.byteLength));
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    page.getByRole("menu", { name: "Start", exact: true }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot("loaded-progress-start.png", {
    fullPage: true,
    animations: "disabled",
  });
});

test("System tools read an actual local file and task buttons navigate real panels", async ({
  page,
}) => {
  await page.goto("/gallery");
  const system = page.getByRole("tab", { name: "System", exact: true });
  await expect(system).toBeVisible();
  await system.click();
  const open = page.getByRole("button", { name: "Open file", exact: true });
  await open.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Open file");
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Open file", exact: true });
  await expect(dialog).toBeVisible();
  const confirm = dialog.getByRole("button", { name: "Open", exact: true });
  await expect(confirm).toBeDisabled();
  const contents = Buffer.from("RNDM local file check\n");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "gate00.txt",
    mimeType: "text/plain",
    buffer: contents,
  });
  await confirm.click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByLabel("File name:", { exact: true })).toHaveValue(
    "gate00.txt",
  );
  await expect(
    page.getByRole("progressbar", { name: "File read progress" }),
  ).toHaveAttribute("aria-valuenow", String(contents.byteLength));
  await expect(page.getByText("Read complete.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "General", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "General", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("tab", { name: "General", exact: true }),
  ).toBeFocused();
});

test("Start menu executes panel commands and file Cancel restores focus", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "System", exact: true }).click();
  const open = page.getByRole("button", { name: "Open file", exact: true });
  await open.click();
  await page
    .getByRole("dialog", { name: "Open file", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await expect(open).toBeFocused();
  const start = page.getByRole("button", { name: "Start", exact: true });
  await start.click();
  const startBounds = await start.boundingBox();
  const menuBounds = await page
    .getByRole("menu", { name: "Start", exact: true })
    .boundingBox();
  expect(startBounds).not.toBeNull();
  expect(menuBounds).not.toBeNull();
  if (startBounds && menuBounds)
    expect(menuBounds.y + menuBounds.height).toBeLessThanOrEqual(
      startBounds.y + 1,
    );
  await page.getByRole("menuitem", { name: "Views", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "Views", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("tab", { name: "Views", exact: true }),
  ).toBeFocused();
});

test("custom navigation scrollbars control real overflowing content", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "Views", exact: true }).click();
  await page.getByRole("separator", { name: "Navigation size" }).focus();
  await page.keyboard.press("Home");
  const area = page.locator(".r95-scroll-area").first();
  const viewport = area.locator(".r95-scroll-viewport");
  const bar = area.locator('[role="scrollbar"][aria-orientation="vertical"]');
  await expect(bar).toBeVisible();
  await bar.focus();
  await page.keyboard.press("End");
  expect(
    await viewport.evaluate((element) => element.scrollTop),
  ).toBeGreaterThan(0);
  await page.keyboard.press("Home");
  expect(await viewport.evaluate((element) => element.scrollTop)).toBe(0);
  const thumb = area.locator(
    '.r95-scrollbar[data-axis="vertical"] .r95-scroll-thumb',
  );
  const thumbBounds = await thumb.boundingBox();
  expect(thumbBounds).not.toBeNull();
  if (thumbBounds) {
    await page.mouse.move(
      thumbBounds.x + thumbBounds.width / 2,
      thumbBounds.y + thumbBounds.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      thumbBounds.x + thumbBounds.width / 2,
      thumbBounds.y + thumbBounds.height / 2 + 6,
      { steps: 3 },
    );
    await page.mouse.up();
  }
  expect(
    await viewport.evaluate((element) => element.scrollTop),
  ).toBeGreaterThan(0);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    audit.violations.map((item) => ({
      id: item.id,
      nodes: item.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});

test("System controls fit every supported scale on small screens", async ({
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
    await page.getByRole("tab", { name: "System", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Start", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Open file", exact: true }).hover();
    const tip = page.getByRole("tooltip");
    await expect(tip).toBeVisible();
    expect(
      await tip.evaluate(
        (element) =>
          element.getBoundingClientRect().height /
          (element as HTMLElement).offsetHeight,
      ),
    ).toBeCloseTo(Number(scale) / 100, 1);
    await page.getByRole("button", { name: "Open file", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Open file", exact: true });
    await expect(dialog).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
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
  test(`System ${viewport.name} visual baseline`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/gallery");
    await page.getByRole("tab", { name: "System", exact: true }).click();
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations).toEqual([]);
    await expect(page).toHaveScreenshot(
      `system-controls-${viewport.name}.png`,
      { fullPage: true, animations: "disabled" },
    );
  });
}
