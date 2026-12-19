import { expect, test } from "@playwright/test";

test("preview context menus execute commands, preserve document fields and dismiss without stealing focus", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByLabel("Document name").fill("Keep this draft");
  const preview = page.getByRole("img", { name: /preview, density/ });
  await preview.click({ button: "right" });
  await page
    .getByRole("menuitemcheckbox", { name: "Show grid", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Show grid", exact: true }),
  ).not.toBeChecked();
  await expect(preview).toBeFocused();
  await page.keyboard.press("Shift+F10");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await page
    .getByRole("menuitemradio", { name: "Portrait", exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: "Portrait", exact: true }),
  ).toBeChecked();
  await preview.click({ button: "right" });
  await page
    .getByRole("menuitem", { name: "Reset preview", exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: "Landscape", exact: true }),
  ).toBeChecked();
  await expect(page.getByLabel("Document name")).toHaveValue("Keep this draft");
  await preview.click({ button: "right" });
  await page.getByLabel("Document name").click();
  await expect(
    page.getByRole("menu", { name: "Preview", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Document name")).toBeFocused();
});

test("context menus fit the viewport near the bottom edge at 200 percent scale", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Interface scale:", exact: true })
    .click();
  await page.getByRole("option", { name: "200%", exact: true }).click();
  await page.getByRole("tab", { name: "General", exact: true }).click();
  const preview = page.getByRole("img", { name: /preview, density/ });
  await preview.focus();
  await page.keyboard.press("Shift+F10");
  const menu = page.getByRole("menu", { name: "Preview", exact: true });
  await expect(menu).toBeVisible();
  const bounds = await menu.boundingBox();
  expect(bounds).not.toBeNull();
  if (bounds) {
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(844);
  }
  await page.keyboard.press("Escape");
  await expect(preview).toBeFocused();
});

test("custom list selection updates the preview and retains selection across tabs", async ({
  page,
}) => {
  await page.goto("/gallery");
  const list = page.getByRole("listbox", { name: "Primitive:", exact: true });
  await expect(list.locator("button[role=option]")).toHaveCount(3);
  await list.focus();
  await page.keyboard.press("End");
  await expect(
    list.getByRole("option", { name: "Steps", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("img", { name: /steps preview/ })).toBeVisible();
  await page.keyboard.type("str");
  await expect(
    page.getByRole("img", { name: /stripes preview/ }),
  ).toBeVisible();
  await list.getByRole("option", { name: "Blocks", exact: true }).click();
  await expect(list).toBeFocused();
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page.getByRole("tab", { name: "General", exact: true }).click();
  await expect(
    list.getByRole("option", { name: "Blocks", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
});

test("validation reveals and focuses invalid fields even when their tab is hidden", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByLabel("Copies:", { exact: true }).fill("");
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page
    .getByRole("button", { name: "Apply settings", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "General", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Copies:", { exact: true })).toBeFocused();
  await page.getByLabel("Copies:", { exact: true }).fill("2");
  await page.getByLabel("Document name").fill("");
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page
    .getByRole("button", { name: "Apply settings", exact: true })
    .click();
  await expect(page.getByLabel("Document name")).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Enter a document name.");
});

test("custom combo and spin controls keep keyboard, cancellation and range behavior", async ({
  page,
}) => {
  await page.goto("/gallery");
  const copies = page.getByRole("spinbutton", { name: "Copies:", exact: true });
  await expect(
    page.getByRole("button", { name: "Increase Copies:", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Increase Copies:", exact: true })
    .click();
  await expect(copies).toHaveValue("2");
  await expect(copies).toBeFocused();
  await page.keyboard.press("End");
  await expect(copies).toHaveValue("99");
  await expect(
    page.getByRole("button", { name: "Increase Copies:", exact: true }),
  ).toBeDisabled();
  await copies.fill("");
  await expect(copies).toHaveValue("");
  await copies.pressSequentially("2");
  await expect(copies).toHaveValue("2");
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  const scale = page.getByRole("combobox", {
    name: "Interface scale:",
    exact: true,
  });
  await expect(scale).toHaveAttribute("aria-haspopup", "listbox");
  await scale.click();
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(scale).toHaveText("100%");
  await scale.click();
  await page.getByRole("option", { name: "125%", exact: true }).click();
  await expect(scale).toHaveText("125%");
  await expect(scale).toBeFocused();
  await scale.click();
  await page.keyboard.press("Home");
  await page.getByRole("tab", { name: "General", exact: true }).click();
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(scale).toHaveText("125%");
  await expect(page.getByRole("status")).toHaveText("Interface scale: 125%.");
});

test("menus dismiss without stealing focus and nested popups stay inside a scaled small viewport", async ({
  page,
}) => {
  await page.goto("/gallery");
  const file = page.getByRole("menuitem", { name: "File", exact: true });
  await file.click();
  await page.getByLabel("Document name").click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByLabel("Document name")).toBeFocused();
  await file.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(
    page.getByRole("tab", { name: "General", exact: true }),
  ).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page.getByLabel("Interface scale:", { exact: true }).click();
  await page.getByRole("option", { name: "200%", exact: true }).click();
  await page.getByRole("tab", { name: "General", exact: true }).click();
  await page.getByRole("menuitem", { name: "View", exact: true }).click();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("menuitemradio", { name: "100%", exact: true }),
  ).toBeFocused();
  for (const popup of await page.getByRole("menu").all()) {
    const bounds = await popup.boundingBox();
    expect(bounds).not.toBeNull();
    if (!bounds) throw new Error("Menu has no bounds");
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("File, View and Help menus execute real commands including nested scale selection", async ({
  page,
}) => {
  await page.goto("/gallery");
  await expect(page.getByRole("menubar", { name: "Commands" })).toBeVisible();
  await page.getByLabel("Document name").fill("Changed draft");
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Reset settings", exact: true })
    .click();
  await expect(page.getByLabel("Document name")).toHaveValue(
    "Untitled experiment",
  );
  await expect(page.getByRole("status")).toHaveText("Settings reset.");
  await page.getByRole("menuitem", { name: "View", exact: true }).click();
  await page.getByRole("menuitem", { name: "Scale", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "125%", exact: true }).click();
  await expect(page.getByLabel("Interface scale:", { exact: true })).toHaveText(
    "125%",
  );
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.getByRole("menuitem", { name: "View", exact: true }).click();
  await page
    .getByRole("menuitemcheckbox", { name: "Show grid", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Show grid", exact: true }),
  ).not.toBeChecked();
  await page.getByRole("menuitem", { name: "Help", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "About RNDM95", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "About RNDM95" }),
  ).toBeVisible();
});

test("the default interface contains only useful labels, without decorative slashes or promotional copy", async ({
  page,
}) => {
  await page.goto("/gallery");
  await expect(page.getByText("RNDM / STUDY 001", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("RNDM95");
  const text = (await page.locator("#root").textContent()) ?? "";
  expect(text).not.toContain("/");
  expect(text).not.toMatch(
    /DESIGN SYSTEM|Random by design|Select a category|live control specimen|Local session|Pressed|Raised/,
  );
  await expect(
    page.getByRole("tab", { name: "Information", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Document name")).toBeVisible();
});

test("modal traps keyboard focus, closes with Escape, and returns focus to its opener", async ({
  page,
}) => {
  await page.goto("/gallery");
  const opener = page.getByRole("menuitem", { name: "Help", exact: true });
  await expect(opener).toBeVisible();
  await opener.click();
  await page
    .getByRole("menuitem", { name: "About RNDM95", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "About RNDM95" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "OK", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Window menu" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    dialog.getByRole("menu", { name: "Window", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Window menu" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Close dialog" }),
  ).toBeFocused();
  await dialog.getByRole("button", { name: "Window menu" }).click();
  await dialog.getByRole("menuitem", { name: "Close", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await opener.click();
  await page
    .getByRole("menuitem", { name: "About RNDM95", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test("gallery controls apply real input changes and keyboard tabs switch panels", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByLabel("Document name").fill("My first RNDM document");
  await page
    .getByRole("button", { name: "Apply settings", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Applied: My first RNDM document",
  );
  await page.getByRole("tab", { name: "General", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Display", exact: true }),
  ).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Interface scale");
});

test("interface scaling stays usable without horizontal viewport overflow", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const scale of ["100", "125", "150", "200"]) {
      await page.getByLabel("Interface scale:", { exact: true }).click();
      await page
        .getByRole("option", { name: `${scale}%`, exact: true })
        .click();
      for (const tab of ["General", "Display"]) {
        await page.getByRole("tab", { name: tab, exact: true }).click();
        await expect
          .poll(
            () =>
              page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth,
              ),
            { message: `${tab} at ${width}px / ${scale}% must not overflow` },
          )
          .toBe(true);
      }
    }
  }
});
