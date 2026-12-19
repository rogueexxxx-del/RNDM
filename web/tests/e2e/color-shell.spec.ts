import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

async function launch(page: Page, name: string) {
  const before = new Set(
    await page
      .locator("[data-window-id]")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-window-id")),
      ),
  );
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name, exact: true }).click();
  const added = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(added).not.toHaveCount(0);
  const ids = await added.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("data-window-id")),
  );
  const id = ids.find((value) => !before.has(value));
  if (!id) throw new Error("No new window");
  return page.locator(`[data-window-id="${id}"]`);
}
test("COLOR opens from Start, round-trips Projects and portable backups, and sends real colors to BRIEF", async ({
  page,
}, info) => {
  await page.goto("/");
  const color = await launch(page, "COLOR");
  await color.getByRole("button", { name: "Generate", exact: true }).click();
  const seed = await color.getByLabel("Seed", { exact: true }).inputValue();
  expect(seed).not.toMatch(/[0-9]/);
  const colors = await color
    .locator(".color-swatch input[type=text]")
    .evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLInputElement).value),
    );
  await color.getByRole("button", { name: "Save", exact: true }).click();
  await expect(color.getByRole("status")).toContainText("Saved locally");
  const projects = await launch(page, "Projects");
  const title = `Palette ${seed}`;
  const entry = projects.getByRole("region", { name: title, exact: true });
  await expect(entry).toHaveCount(1);
  const pending = page.waitForEvent("download");
  await entry.getByRole("button", { name: "Export", exact: true }).click();
  const archive = await pending;
  await archive.saveAs(info.outputPath("palette.rndm"));
  const bytes = await readFile(info.outputPath("palette.rndm"));
  expect(bytes.subarray(0, 2).toString()).toBe("PK");
  await projects.locator("input[type=file]").setInputFiles({
    name: "palette.rndm",
    mimeType: "application/octet-stream",
    buffer: bytes,
  });
  await expect(projects.getByRole("status")).toContainText(
    "Imported project copy",
  );
  await expect(
    projects.getByRole("region", { name: title, exact: true }),
  ).toHaveCount(2);
  const ids = new Set(
    await page
      .locator("[data-window-id]")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-window-id")),
      ),
  );
  await projects
    .getByRole("region", { name: title, exact: true })
    .first()
    .getByRole("button", { name: "Open", exact: true })
    .click();
  await expect(
    page.locator("[data-window-id]").filter({
      has: page.getByRole("heading", { name: "COLOR", exact: true }),
    }),
  ).toHaveCount(2);
  const newId = (
    await page
      .locator("[data-window-id]")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-window-id")),
      )
  ).find((value) => !ids.has(value));
  if (!newId) throw new Error("Restored window missing");
  const restored = page.locator(`[data-window-id="${newId}"]`);
  await expect(restored.getByLabel("Seed", { exact: true })).toHaveValue(seed);
  expect(
    await restored
      .locator(".color-swatch input[type=text]")
      .evaluateAll((nodes) =>
        nodes.map((node) => (node as HTMLInputElement).value),
      ),
  ).toEqual(colors);
  await restored
    .getByRole("button", { name: "Send to BRIEF", exact: true })
    .click();
  const brief = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "BRIEF", exact: true }) });
  await expect(
    brief.getByRole("textbox", { name: "palette", exact: true }),
  ).toHaveValue(colors.join(", "));
  await expect(brief.getByLabel("Lock palette", { exact: true })).toBeChecked();
  await brief.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(
    brief.getByRole("textbox", { name: "palette", exact: true }),
  ).toHaveValue(colors.join(", "));
  await page.screenshot({
    path: info.outputPath("color-brief-integrated.png"),
  });
});
