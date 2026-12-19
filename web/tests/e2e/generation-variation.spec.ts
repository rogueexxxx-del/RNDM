import { expect, test } from "@playwright/test";

for (const app of ["BRIEF", "WORD"] as const) {
  test(`${app} Generate varies results by default and a locked seed replays them`, async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("region", { name: "Desktop tasks", exact: true })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    await page.getByRole("menuitem", { name: app, exact: true }).click();
    const win = page
      .locator("[data-window-id]")
      .filter({ has: page.getByRole("heading", { name: app, exact: true }) });
    const seed = win.getByLabel("Seed", { exact: true }),
      generate = win.getByRole("button", { name: "Generate", exact: true });
    const results = () =>
      win
        .locator(
          app === "BRIEF"
            ? ".creative-field textarea"
            : '.creative-word-row input[type="text"]',
        )
        .evaluateAll((nodes) =>
          nodes.map((node) => (node as HTMLInputElement).value),
        );
    const previousSeed = await seed.inputValue(),
      previous = await results();
    await generate.click();
    await expect(seed).not.toHaveValue(previousSeed);
    expect(await results()).not.toEqual(previous);
    const firstSeed = await seed.inputValue(),
      first = await results();
    await generate.click();
    await expect(seed).not.toHaveValue(firstSeed);
    expect(await results()).not.toEqual(first);
    await seed.fill("repeatable-user-seed");
    await expect(
      win.getByRole("checkbox", { name: "Lock seed", exact: true }),
    ).toBeChecked();
    await generate.click();
    const replay = await results();
    await generate.click();
    await expect(seed).toHaveValue("repeatable-user-seed");
    expect(await results()).toEqual(replay);
    const locked =
      app === "BRIEF"
        ? win.getByLabel("name", { exact: true })
        : win.getByLabel("Word 1", { exact: true });
    await locked.fill("Keep this edited name");
    await win
      .getByRole("checkbox", { name: "Lock seed", exact: true })
      .uncheck();
    await generate.click();
    await expect(locked).toHaveValue("Keep this edited name");
    await expect(seed).not.toHaveValue("repeatable-user-seed");
    await win.locator(".creative-history button").first().click();
    await expect(seed).toHaveValue(firstSeed);
    expect(await results()).toEqual(first);
    await generate.click();
    await expect(seed).not.toHaveValue(firstSeed);
  });
}
