import { expect, type Locator, type Page, test } from "@playwright/test";

async function newNote(page: Page) {
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Scratchpad", exact: true }).click();
  const id = await page
    .locator("[data-window-id]")
    .filter({
      has: page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
    })
    .last()
    .getAttribute("data-window-id");
  return page.locator(`[data-window-id="${id}"]`);
}
async function command(note: Locator, name: string) {
  await note.getByRole("heading", { level: 2 }).first().click();
  await note.getByRole("menuitem", { name: "File", exact: true }).click();
  await note.page().getByRole("menuitem", { name, exact: true }).click();
}
test("backup download restores a new document and corrupt files preserve the current text", async ({
  page,
}) => {
  await page.goto("/");
  const note = await newNote(page);
  await note
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Portable backup content.");
  await command(note, "Save");
  const save = page.getByRole("dialog", {
    name: "Save scratchpad",
    exact: true,
  });
  await save
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Backup source");
  await save.getByRole("button", { name: "Save", exact: true }).click();
  await expect(note.getByRole("status")).toContainText("Saved");
  const downloadReady = page.waitForEvent("download");
  await command(note, "Export backup");
  const download = await downloadReady;
  expect(download.suggestedFilename()).toMatch(/\.rndm-note\.json$/);
  const path = await download.path();
  if (!path) throw new Error("Missing backup file");
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile(path);
  const original = JSON.parse(bytes.toString()) as { note: { id: string } };
  const target = await newNote(page);
  const chooserReady = page.waitForEvent("filechooser");
  await command(target, "Import backup");
  await (await chooserReady).setFiles({
    name: "restore.rndm-note.json",
    mimeType: "application/json",
    buffer: bytes,
  });
  await expect(
    target.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Portable backup content.");
  await expect(target.getByRole("status")).toContainText("Imported");
  const ids = await page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const request = indexedDB.open("rndm-scratchpad");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("projects");
          const rows = tx.objectStore("projects").getAllKeys();
          tx.oncomplete = () => {
            resolve(rows.result.map(String));
            db.close();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
  );
  expect(ids).toHaveLength(2);
  expect(ids).toContain(original.note.id);
  const corruptChooser = page.waitForEvent("filechooser");
  await command(target, "Import backup");
  await (await corruptChooser).setFiles({
    name: "corrupt.rndm-note.json",
    mimeType: "application/json",
    buffer: Buffer.from("{broken"),
  });
  await expect(target.getByRole("status")).toContainText("not valid JSON");
  await expect(
    target.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Portable backup content.");
});

test("stale saves from another tab never overwrite newer text", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const a = await newNote(page);
  await a
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Original");
  await command(a, "Save");
  const save = page.getByRole("dialog", {
    name: "Save scratchpad",
    exact: true,
  });
  await save
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Concurrent note");
  await save.getByRole("button", { name: "Save", exact: true }).click();
  await expect(a.getByRole("status")).toContainText("Saved");
  const other = await context.newPage();
  await other.goto("/");
  const b = await newNote(other);
  await command(b, "Open");
  await other
    .getByRole("dialog", { name: "Open scratchpad", exact: true })
    .getByRole("button", { name: "Concurrent note", exact: true })
    .click();
  await expect(
    b.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Original");
  await a
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Latest committed text");
  await command(a, "Save");
  await expect(a.getByRole("status")).toContainText("Saved");
  await b
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Stale unsaved text");
  await command(b, "Save");
  await expect(b.getByRole("status")).toContainText(
    "changed since it was loaded",
  );
  await expect(
    b.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Stale unsaved text");
  const fresh = await newNote(page);
  await command(fresh, "Open");
  await page
    .getByRole("dialog", { name: "Open scratchpad", exact: true })
    .getByRole("button", { name: "Concurrent note", exact: true })
    .click();
  await expect(
    fresh.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Latest committed text");
  await command(b, "Save as");
  const recovery = other.getByRole("dialog", {
    name: "Save scratchpad",
    exact: true,
  });
  await recovery
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Recovered draft");
  await recovery.getByRole("button", { name: "Save", exact: true }).click();
  await expect(b.getByRole("status")).toContainText("Saved");
  await expect(
    b.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Stale unsaved text");
});

test("a failed asset write rolls back its project and preserves the draft", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (
      ...args: Parameters<IDBObjectStore["add"]>
    ) {
      if (this.name === "assets")
        throw new DOMException("Injected quota failure", "QuotaExceededError");
      return add.apply(this, args);
    };
  });
  await page.goto("/");
  const note = await newNote(page);
  await note
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Must not disappear");
  await command(note, "Save");
  const dialog = page.getByRole("dialog", {
    name: "Save scratchpad",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Interrupted save");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("QuotaExceededError");
  await expect(
    note.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Must not disappear");
  const counts = await page.evaluate(
    () =>
      new Promise<number[]>((resolve, reject) => {
        const request = indexedDB.open("rndm-scratchpad");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction(["projects", "assets"]);
          const p = tx.objectStore("projects").count(),
            a = tx.objectStore("assets").count();
          tx.oncomplete = () => {
            resolve([p.result, a.result]);
            db.close();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
  );
  expect(counts).toEqual([0, 0]);
});

test("opening or importing cannot silently replace an unsaved draft", async ({
  page,
}) => {
  await page.goto("/");
  const note = await newNote(page);
  const editor = note.getByRole("textbox", {
    name: "Scratchpad text",
    exact: true,
  });
  await editor.fill("Keep this draft");
  await command(note, "Open");
  await page
    .getByRole("dialog", { name: "Unsaved changes", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await expect(editor).toHaveValue("Keep this draft");
  const fixture = Buffer.from(
    JSON.stringify({
      format: "rndm-note",
      version: 1,
      note: {
        id: "11111111-1111-4111-8111-111111111111",
        title: "Imported fixture",
        text: "Imported replacement",
        revision: 1,
        createdAt: "2026-12-09T00:00:00.000Z",
        updatedAt: "2026-12-09T00:00:00.000Z",
      },
    }),
  );
  const choose = async () => {
    const ready = page.waitForEvent("filechooser");
    await command(note, "Import backup");
    await (await ready).setFiles({
      name: "fixture.rndm-note.json",
      mimeType: "application/json",
      buffer: fixture,
    });
  };
  await choose();
  await page
    .getByRole("dialog", { name: "Unsaved changes", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await expect(editor).toHaveValue("Keep this draft");
  await choose();
  await page
    .getByRole("dialog", { name: "Unsaved changes", exact: true })
    .getByRole("button", { name: "Discard", exact: true })
    .click();
  await expect(editor).toHaveValue("Imported replacement");
  await expect(note.getByRole("status")).toContainText("Imported");
  await page.setViewportSize({ width: 390, height: 844 });
  await command(note, "Open");
  const dialog = page.getByRole("dialog", {
    name: "Open scratchpad",
    exact: true,
  });
  await expect(
    dialog.getByRole("button", { name: "Imported fixture", exact: true }),
  ).toBeVisible();
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.screenshot({
    path: test.info().outputPath("storage-open-mobile.png"),
  });
  expect(
    (
      await new AxeBuilder({ page })
        .include("dialog[open]")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test("saved scratchpads survive close and browser reload", async ({ page }) => {
  await page.goto("/");
  const note = await newNote(page);
  await note
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("A real locally saved document.");
  await command(note, "Save");
  const save = page.getByRole("dialog", {
    name: "Save scratchpad",
    exact: true,
  });
  await save
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Local persistence");
  await save.getByRole("button", { name: "Save", exact: true }).click();
  await expect(note.getByRole("status")).toContainText("Saved");
  await note.getByRole("button", { name: "Close", exact: true }).click();
  await page.reload();
  await page.context().setOffline(true);
  const fresh = await newNote(page);
  await command(fresh, "Open");
  await page
    .getByRole("dialog", { name: "Open scratchpad", exact: true })
    .getByRole("button", { name: "Local persistence", exact: true })
    .click();
  await expect(
    fresh.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("A real locally saved document.");
});
