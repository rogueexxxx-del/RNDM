import { expect, test } from "@playwright/test";

async function openNotes(page: import("@playwright/test").Page) {
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Scratchpad", exact: true }).click();
}

test("arranging windows changes real geometry and mobile windows fill the workspace", async ({
  page,
}) => {
  await page.goto("/");
  await openNotes(page);
  await openNotes(page);
  const start = page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true });
  await start.click();
  await page
    .getByRole("menuitem", { name: "Arrange windows", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Tile", exact: true }).click();
  const boxes = await page.locator("[data-window-id]").evaluateAll((nodes) =>
    nodes.map((node) => {
      const r = node.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }),
  );
  expect(boxes).toHaveLength(3);
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i],
        b = boxes[j];
      if (!a || !b) throw new Error("Missing bounds");
      expect(
        a.x + a.width <= b.x + 1 ||
          b.x + b.width <= a.x + 1 ||
          a.y + a.height <= b.y + 1 ||
          b.y + b.height <= a.y + 1,
      ).toBe(true);
    }
  await start.click();
  await page
    .getByRole("menuitem", { name: "Arrange windows", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Cascade", exact: true }).click();
  expect(
    await page
      .locator("[data-window-id]")
      .evaluateAll(
        (nodes) =>
          new Set(nodes.map((node) => node.getBoundingClientRect().x)).size,
      ),
  ).toBe(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("[data-window-id]").last()).toHaveCSS(
    "width",
    "390px",
  );
  await expect(
    page
      .locator("[data-window-id]")
      .last()
      .getByRole("button", { name: "Maximize", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator("[data-edge]")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("desktop opens multiple windows and minimizes/restores independent drafts", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("main", { name: "RNDM desktop", exact: true }),
  ).toBeVisible();
  await openNotes(page);
  const found = page
    .locator("[data-window-id]")
    .filter({
      has: page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
    })
    .last();
  const firstId = await found.getAttribute("data-window-id");
  if (!firstId) throw new Error("Missing scratchpad identity");
  const first = page.locator(`[data-window-id="${firstId}"]`);
  await first
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Keep this window draft");
  const title = await first.getByRole("heading").textContent();
  await first.getByRole("button", { name: "Minimize", exact: true }).click();
  await expect(first).not.toBeVisible();
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: title ?? "", exact: true })
    .click();
  await expect(first).toBeVisible();
  await expect(
    first.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Keep this window draft");
  await openNotes(page);
  await expect(page.locator("[data-window-id]")).toHaveCount(3);
  const second = page
    .locator("[data-window-id]")
    .filter({
      has: page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
    })
    .last();
  expect(await second.getAttribute("data-window-id")).not.toBe(firstId);
  await second
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Another draft");
  await expect(
    first.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Keep this window draft");
});

test("desktop move resize maximize and layout restore work on real geometry", async ({
  page,
}) => {
  await page.goto("/");
  const controls = page.locator("[data-window-id]").filter({
    has: page.getByRole("heading", { name: "Controls", exact: true }),
  });
  await expect(controls).toBeVisible();
  const before = await controls.boundingBox();
  expect(before).not.toBeNull();
  const title = controls.getByRole("heading", {
    name: "Controls",
    exact: true,
  });
  const box = await title.boundingBox();
  if (!box || !before) throw new Error("Missing frame geometry");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 40,
    box.y + box.height / 2 + 25,
    { steps: 4 },
  );
  await page.mouse.up();
  const moved = await controls.boundingBox();
  expect(moved?.x).toBeGreaterThan(before.x);
  const grip = await controls.locator('[data-edge="se"]').boundingBox();
  if (!grip || !moved) throw new Error("Missing resize grip");
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    grip.x + grip.width / 2 + 30,
    grip.y + grip.height / 2 + 20,
    { steps: 4 },
  );
  await page.mouse.up();
  expect((await controls.boundingBox())?.width).toBeGreaterThan(moved.width);
  await controls.getByRole("button", { name: "Maximize", exact: true }).click();
  await expect(controls).toHaveAttribute("data-window-mode", "maximized");
  await controls.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(controls).toHaveAttribute("data-window-mode", "normal");
  const normal = await controls.boundingBox();
  await page.reload();
  const restored = await controls.boundingBox();
  expect(restored?.x).toBeCloseTo(normal?.x ?? 0, 0);
  expect(restored?.width).toBeCloseTo(normal?.width ?? 0, 0);
});

test("closing dirty scratchpads requires an actual discard confirmation", async ({
  page,
}) => {
  await page.goto("/");
  await openNotes(page);
  const note = page.locator("[data-window-id]").filter({
    has: page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  });
  await note
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Unsaved text");
  await note.getByRole("button", { name: "Close", exact: true }).click();
  const prompt = page.getByRole("dialog", {
    name: "Unsaved changes",
    exact: true,
  });
  await expect(prompt).toBeVisible();
  await prompt.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    note.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Unsaved text");
  await note.getByRole("button", { name: "Close", exact: true }).click();
  await prompt.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(note).toHaveCount(0);
});
