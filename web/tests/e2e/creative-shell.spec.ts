import { expect, test } from "@playwright/test";

async function launch(page: import("@playwright/test").Page, name: string) {
  await page
    .getByRole("region", { name: "Desktop tasks", exact: true })
    .getByRole("button", { name: "Start", exact: true })
    .click();
  await page.getByRole("menuitem", { name, exact: true }).click();
  return page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name, exact: true }) })
    .last();
}
test("WORD hands edited names to BRIEF and saved creative projects reopen", async ({
  page,
}) => {
  await page.goto("/");
  const word = await launch(page, "WORD");
  await word.getByLabel("Word 1", { exact: true }).fill("Orbit Workshop");
  await word
    .getByRole("button", { name: "Send to Brief", exact: true })
    .first()
    .click();
  const brief = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "BRIEF", exact: true }) });
  await expect(brief.getByLabel("name", { exact: true })).toHaveValue(
    "Orbit Workshop",
  );
  await expect(brief.getByLabel("Lock name", { exact: true })).toBeChecked();
  await brief.getByRole("button", { name: "Generate", exact: true }).click();
  await brief.getByRole("button", { name: "Save", exact: true }).click();
  await expect(brief.getByRole("status")).toContainText("Saved locally");
  await brief.getByRole("button", { name: "Close", exact: true }).click();
  const projects = await launch(page, "Projects");
  await expect(
    projects.getByRole("heading", { name: "Orbit Workshop", exact: true }),
  ).toBeVisible();
  await projects.getByRole("button", { name: "Open", exact: true }).click();
  const reopened = page
    .locator("[data-window-id]")
    .filter({ has: page.getByRole("heading", { name: "BRIEF", exact: true }) });
  await expect(reopened.getByLabel("name", { exact: true })).toHaveValue(
    "Orbit Workshop",
  );
  await expect(reopened.getByLabel("Lock name", { exact: true })).toBeChecked();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    reopened.getByRole("button", { name: "Generate", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("brief-desktop-integrated-small.png"),
  });
});
