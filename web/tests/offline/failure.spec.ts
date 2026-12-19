import { readFile, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

for (const distinctCache of [true, false])
  test(`failed update retains active shell and user cache (distinct cache: ${distinctCache})`, async ({
    page,
  }) => {
    const workerPath = "apps/web/dist-offline/sw.js";
    const original = await readFile(workerPath, "utf8");
    try {
      await page.goto("/");
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await page.reload();
      const before = await page.evaluate(async () => {
        const unrelated = await caches.open("user-owned-cache");
        await unrelated.put("/user-owned", new Response("do not delete"));
        return caches.keys();
      });
      await writeFile(
        workerPath,
        (distinctCache
          ? original.replace(
              /rndm-shell-([a-f0-9]+)/g,
              "rndm-shell-failed-install",
            )
          : original
        ).replace('"/index.html"', '"/assets/does-not-exist.js"'),
      );
      const result = await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) throw new Error("No worker registration");
        const failure = new Promise<string>((resolve) =>
          registration.addEventListener(
            "updatefound",
            () => {
              const worker = registration.installing;
              worker?.addEventListener("statechange", () => {
                if (worker.state === "redundant") resolve(worker.state);
              });
            },
            { once: true },
          ),
        );
        await registration.update();
        return failure;
      });
      expect(result).toBe("redundant");
      expect(await page.evaluate(() => caches.keys())).toEqual(before);
      expect(
        await page.evaluate(async () =>
          (
            await (await caches.open("user-owned-cache")).match("/user-owned")
          )?.text(),
        ),
      ).toBe("do not delete");
      await page.context().setOffline(true);
      await page.reload();
      await expect(
        page.getByRole("region", { name: "Desktop tasks", exact: true }),
      ).toBeVisible();
    } finally {
      await writeFile(workerPath, original);
    }
  });
