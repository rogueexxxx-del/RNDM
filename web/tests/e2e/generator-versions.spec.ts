import { expect, test } from "@playwright/test";
import type { Project } from "../../packages/storage/src/projects";

for (const app of ["Word", "Brief"] as const)
  test(`${app} legacy replay, upgrade, saved metadata and old history restore`, async ({
    page,
  }) => {
    await page.goto("/gallery");
    await page.addScriptTag({
      type: "module",
      content: `
 import React from '/node_modules/.vite/deps/react.js';
 import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';
 import {${app}App} from '/src/creative/${app}App.tsx';
 import {${app === "Word" ? "generateWords" : "generateBrief"}} from '/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/${app === "Word" ? "engines/language" : "modules/brief"}/src/legacy.ts';
 const inputs=${JSON.stringify(app === "Word" ? { seed: "  old manual seed  ", mode: "names", count: 3 } : { seed: "  old manual seed  ", mode: "realistic", discipline: "branding" })};
 const result=${app === "Word" ? "generateWords" : "generateBrief"}(inputs);
 const snapshot={inputs,${app === "Word" ? "words:result.words" : "output:result.output"},locks:{}};
 window.legacySnapshot=snapshot;
 document.body.replaceChildren();const host=document.createElement('div');host.style.cssText='height:850px;width:1100px';document.body.append(host);
 ReactDOM.createRoot(host,{identifierPrefix:'versions-${app}'}).render(React.createElement(${app}App,{onDirty:()=>{},initialData:{kind:'${app.toLowerCase()}',...snapshot,history:[snapshot]}}));`,
    });
    const field =
      app === "Word"
        ? page.getByRole("textbox", { name: "Word 1", exact: true })
        : page.getByRole("textbox", { name: "name", exact: true });
    const old = await field.inputValue();
    await expect(
      page.getByRole("textbox", { name: "Seed", exact: true }),
    ).toHaveValue("  old manual seed  ");
    await page
      .getByRole("checkbox", { name: "Lock seed", exact: true })
      .check();
    await page.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(field).toHaveValue(old);
    await page.getByRole("menuitem", { name: "File", exact: true }).click();
    await page
      .getByRole("menuitem", { name: "Use latest generator", exact: true })
      .click();
    await expect(field).not.toHaveValue(old);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Saved locally");
    const savedIds: string[] = [];
    const readSaved = async () => {
      const bundle = await page.evaluate(async (knownIds: string[]) => {
        const path =
          "/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/storage/src/projects.ts";
        const { ProjectRepository } = await import(path);
        const repo = new ProjectRepository();
        const list = (await repo.list()) as Project[];
        const added = list.filter((project) => !knownIds.includes(project.id));
        if (added.length !== 1)
          throw new Error(
            `Expected one new saved snapshot, got ${added.length}`,
          );
        const project = added[0];
        if (!project) throw new Error("No saved project");
        const bundle = await repo.load(project.id);
        repo.close();
        return bundle;
      }, savedIds);
      if (!bundle) throw new Error("Saved snapshot not readable");
      savedIds.push(bundle.project.id);
      return bundle;
    };
    const saved = await readSaved();
    expect(saved?.experiments[0]?.engineVersion).toBe(
      app === "Word" ? "language-v2" : "brief-v3",
    );
    expect(saved?.experiments[0]?.datasetVersion).toBe(
      app === "Word" ? "original-en-v2" : "brief-profiles-v3+original-en-v2",
    );
    await page.getByRole("button", { name: /^1\. / }).click();
    await expect(field).toHaveValue(old);
    await page.getByRole("button", { name: "Generate", exact: true }).click();
    await expect(field).toHaveValue(old);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Saved locally");
    const restored = await readSaved();
    expect(restored?.experiments[0]?.engineVersion).toBe(
      app === "Word" ? "language-v1" : "brief-v2",
    );
    expect(restored?.experiments[0]?.datasetVersion).toBe(
      app === "Word" ? "original-en-v1" : "brief-prompts-v2+original-en-v1",
    );
    await page.getByRole("menuitem", { name: "File", exact: true }).click();
    await expect(
      page.getByRole("menuitem", { name: "Use latest generator", exact: true }),
    ).toBeVisible();
  });
