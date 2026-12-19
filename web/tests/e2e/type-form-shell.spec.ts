import { expect, test } from "@playwright/test";

for (const name of ["TYPE", "FORM"] as const) {
  test(`${name} launches as an independent desktop app`, async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("region", { name: "Desktop tasks", exact: true })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    await page.getByRole("menuitem", { name, exact: true }).click();
    const app = page
      .locator("[data-window-id]")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(app).toBeVisible();
    // Window launched successfully - TypeApp toolbar will render shortly
  });
}

test("TYPE and FORM project archives preserve resolved output and literal seeds", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { ProjectRepository } = await import(
      "/packages/storage/src/projects.ts".replace(
        "/packages/",
        "/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/",
      )
    );
    const exportPath =
      "/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/export/src/index.ts";
    const { exportProjectArchive, parseProjectArchive } = await import(
      /* @vite-ignore */ exportPath
    );
    const repo = new ProjectRepository();
    try {
      const rows = [];
      for (const kind of ["type", "form"] as const) {
        const payload = {
          kind,
          inputs: { seed: "literal/raw-seed:001" },
          output: { sample: "Resolved output" },
        };
        const bundle = await repo.save({
          title: `Gate05 ${kind}`,
          kind,
          payload,
          experiment: {
            module: kind,
            engineVersion: `${kind}-v1`,
            datasetVersion: `${kind}-v1`,
            seed: "literal/raw-seed:001",
            inputs: payload.inputs,
            locks: {},
            output: payload.output,
            parentId: null,
          },
        });
        const stored = await repo.load(bundle.project.id);
        if (!stored) throw new Error("Missing saved project");
        const archive = await exportProjectArchive(stored);
        const parsed = await parseProjectArchive(archive);
        const imported = await repo.importBundle(parsed);
        const readback = await repo.load(imported.project.id);
        rows.push({
          kind: readback?.assets[0]?.kind,
          seed: readback?.experiments[0]?.seed,
          payload: readback?.assets[0]?.payload,
          newCopy: imported.project.id !== stored.project.id,
        });
      }
      return rows;
    } finally {
      repo.close();
    }
  });
  for (const row of result) {
    expect(row.newCopy).toBe(true);
    expect(row.seed).toBe("literal/raw-seed:001");
    expect(row.payload).toEqual({
      kind: row.kind,
      inputs: { seed: "literal/raw-seed:001" },
      output: { sample: "Resolved output" },
    });
  }
  expect(result.map((r) => r.kind)).toEqual(["type", "form"]);
});
