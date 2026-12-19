import { expect, test } from "@playwright/test";

for (const name of ["BRIEF", "WORD"])
  test(`${name} uses readable seed names and preserves manual seeds`, async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("region", { name: "Desktop tasks", exact: true })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    await page.getByRole("menuitem", { name, exact: true }).click();
    const app = page
      .locator("[data-window-id]")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    const seed = app.getByLabel("Seed", { exact: true });
    await app.getByRole("button", { name: "Generate", exact: true }).click();
    const first = await seed.inputValue();
    expect(first).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+(?: [A-Z]+)?$/);
    await expect(app.locator(".creative-history button").first()).toContainText(
      first,
    );
    await app.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(seed).not.toHaveValue(first);
    await seed.fill("my/exact-seed:001");
    await app.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(seed).toHaveValue("my/exact-seed:001");
    await expect(
      app.getByRole("checkbox", { name: "Lock seed", exact: true }),
    ).toBeChecked();
  });
