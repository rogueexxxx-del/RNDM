import { expect, test } from "@playwright/test";

test("project snapshots export real archives and restore independently", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Projects", exact: true }).click();
  const app = page.locator("[data-window-id]").filter({
    has: page.getByRole("heading", { name: "Projects", exact: true }),
  });
  await app.getByRole("menuitem", { name: "File", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "New project", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "New project", exact: true });
  await dialog
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Snapshot test");
  await dialog
    .getByRole("textbox", { name: "Notes", exact: true })
    .fill("Durable project note");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    app.getByRole("heading", { name: "Snapshot test", exact: true }),
  ).toHaveCount(1);
  await app.getByRole("menuitem", { name: "Storage", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Storage status", exact: true })
    .click();
  const storage = page.getByRole("dialog", {
    name: "Storage status",
    exact: true,
  });
  await expect(storage).toContainText("MiB");
  const keep = storage.getByRole("button", {
    name: "Keep local storage",
    exact: true,
  });
  if (await keep.isEnabled()) {
    if (test.info().project.use.browserName === "firefox")
      await page.context().grantPermissions(["persistent-storage"]);
    await keep.click();
    await expect(storage).toContainText(
      /Persistent storage (?:granted|was not granted)|Storage permission is still pending/,
    );
  }
  await storage
    .getByRole("button", { name: "Close", exact: true })
    .last()
    .click();
  const downloadReady = page.waitForEvent("download");
  await app.getByRole("button", { name: "Export", exact: true }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toMatch(/\.rndm$/);
  const path = await download.path();
  if (!path) throw new Error("Missing archive");
  const { readFile } = await import("node:fs/promises");
  const data = await readFile(path);
  expect(data.subarray(0, 2).toString()).toBe("PK");
  const ready = page.waitForEvent("filechooser");
  await app.getByRole("menuitem", { name: "File", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Import project", exact: true })
    .click();
  await (await ready).setFiles({
    name: "restored.rndm",
    mimeType: "application/zip",
    buffer: data,
  });
  await expect(
    app.getByRole("heading", { name: "Snapshot test", exact: true }),
  ).toHaveCount(2);
  await app.getByRole("button", { name: "Open", exact: true }).first().click();
  await expect(
    page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Durable project note");
});
