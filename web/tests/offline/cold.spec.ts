import { readFile, writeFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

async function note(page: Page) {
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Scratchpad", exact: true }).click();
  return page
    .locator("[data-window-id]")
    .filter({
      has: page.getByRole("textbox", { name: "Scratchpad text", exact: true }),
    })
    .last();
}
test("production cold offline boot preserves saved notes and only precaches allowlisted shell", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const first = await note(page);
  await first
    .getByRole("textbox", { name: "Scratchpad text", exact: true })
    .fill("Cold offline persisted text");
  await first.getByRole("menuitem", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Save", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Save scratchpad",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Offline note");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(first.getByRole("status")).toContainText("Saved");
  await page.close();
  await context.setOffline(true);
  const fresh = await context.newPage();
  const cdp = await context.newCDPSession(fresh);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await fresh.goto("/");
  const reopened = await note(fresh);
  await reopened.getByRole("menuitem", { name: "File", exact: true }).click();
  await fresh.getByRole("menuitem", { name: "Open", exact: true }).click();
  await fresh
    .getByRole("dialog", { name: "Open scratchpad", exact: true })
    .getByRole("button", { name: "Offline note", exact: true })
    .click();
  await expect(
    reopened.getByRole("textbox", { name: "Scratchpad text", exact: true }),
  ).toHaveValue("Cold offline persisted text");
  const cached = await fresh.evaluate(async () => {
    await Promise.all(
      ["/api/private", "/unknown", "/assets/not-present.js"].map((path) =>
        fetch(path).catch(() => undefined),
      ),
    );
    const keys = await caches.keys();
    return (
      await Promise.all(
        keys.map(async (key) =>
          (
            await (await caches.open(key)).keys()
          ).map((request) => new URL(request.url).pathname),
        ),
      )
    ).flat();
  });
  expect(cached).toContain("/index.html");
  expect(
    cached.every(
      (path) => path === "/index.html" || path.startsWith("/assets/"),
    ),
  ).toBe(true);
  expect(cached).not.toContain("/api/private");
  expect(cached).not.toContain("/unknown");
  expect(cached).not.toContain("/assets/not-present.js");
  await fresh.goto("/gallery");
  await expect(fresh.locator("#root")).not.toBeEmpty();
  await expect(fresh.goto("/unknown")).rejects.toThrow();
});
test("production Generate advances the seed rather than repeating the previous result", async ({
  page,
}) => {
  await page.goto("/");
  for (const name of ["BRIEF", "WORD"]) {
    await page
      .getByRole("region", { name: "Desktop tasks", exact: true })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    await page.getByRole("menuitem", { name, exact: true }).click();
    const app = page
      .locator("[data-window-id]")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    const seed = app.getByLabel("Seed", { exact: true }),
      old = await seed.inputValue();
    await app.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(seed).not.toHaveValue(old);
    await expect(
      app.getByRole("checkbox", { name: "Lock seed", exact: true }),
    ).not.toBeChecked();
  }
});

test("production COLOR and GRID cold-boot, generate, save and export offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.close();
  await context.setOffline(true);
  const fresh = await context.newPage();
  const cdp = await context.newCDPSession(fresh);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await fresh.goto("/");
  for (const name of ["COLOR", "GRID"]) {
    await fresh
      .getByRole("region", { name: "Desktop tasks", exact: true })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    await fresh.getByRole("menuitem", { name, exact: true }).click();
    const app = fresh
      .locator("[data-window-id]")
      .filter({ has: fresh.getByRole("heading", { name, exact: true }) });
    const seed = app.getByLabel("Seed", { exact: true }),
      old = await seed.inputValue();
    await app.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(seed).not.toHaveValue(old);
    expect(await seed.inputValue()).not.toMatch(/[0-9]/);
    await app.getByRole("button", { name: "Save", exact: true }).click();
    await expect(app.getByRole("status")).toContainText("Saved locally");
    if (name === "COLOR")
      await app.getByRole("menuitem", { name: "File", exact: true }).click();
    const pending = fresh.waitForEvent("download");
    if (name === "COLOR")
      await fresh
        .getByRole("menuitem", { name: "Export SVG", exact: true })
        .click();
    else
      await app
        .getByRole("button", { name: "Export SVG", exact: true })
        .click();
    const file = await pending;
    const path = await file.path();
    if (!path) throw new Error("Missing offline download");
    expect((await readFile(path, "utf8")).startsWith("<svg")).toBe(true);
  }
  await fresh.close();
  const reopened = await context.newPage();
  const second = await context.newCDPSession(reopened);
  await second.send("Network.enable");
  await second.send("Network.setCacheDisabled", { cacheDisabled: true });
  await reopened.goto("/");
  await reopened
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await reopened
    .getByRole("menuitem", { name: "Projects", exact: true })
    .click();
  await expect(reopened.locator(".project-entry")).toHaveCount(2);
});

test("updated worker waits while dirty tabs remain and activates only after closure", async ({
  page,
  context,
}) => {
  const workerPath = "apps/web/dist-offline/sw.js";
  const original = await readFile(workerPath, "utf8");
  try {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    const editor = await note(page);
    await editor
      .getByRole("textbox", { name: "Scratchpad text", exact: true })
      .fill("Dirty unsaved update test");
    await page.evaluate(() => {
      (window as Window & { offlineEvents?: string[] }).offlineEvents = [];
      window.addEventListener("rndm-offline", (event) => {
        (window as Window & { offlineEvents?: string[] }).offlineEvents?.push(
          (event as CustomEvent).detail.state,
        );
      });
    });
    await writeFile(
      workerPath,
      original.replace(/rndm-shell-([a-f0-9]+)/g, "rndm-shell-update-test"),
    );
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) throw new Error("Missing service worker registration");
      await registration.update();
    });
    await expect
      .poll(() =>
        page.evaluate(
          async () =>
            !!(await navigator.serviceWorker.getRegistration())?.waiting,
        ),
      )
      .toBe(true);
    await expect(
      editor.getByRole("textbox", { name: "Scratchpad text", exact: true }),
    ).toHaveValue("Dirty unsaved update test");
    expect(
      await page.evaluate(
        () => (window as Window & { offlineEvents?: string[] }).offlineEvents,
      ),
    ).toContain("update");
    expect(await page.evaluate(() => caches.keys())).toHaveLength(2);
    await page.close();
    const fresh = await context.newPage();
    await fresh.goto("/");
    await expect
      .poll(() => fresh.evaluate(() => caches.keys()))
      .toEqual(["rndm-shell-update-test"]);
  } finally {
    await writeFile(workerPath, original);
  }
});
