import { expect, test } from "@playwright/test";

test("BRIEF receives a validated palette copy with optional name, then generates a coherent locked food brief", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.addScriptTag({
    type: "module",
    content: `import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {BriefApp} from '/src/creative/BriefApp.tsx';document.body.replaceChildren();const host=document.createElement('div');host.style.cssText='height:850px;width:1100px';document.body.append(host);ReactDOM.createRoot(host,{identifierPrefix:'context'}).render(React.createElement(BriefApp,{onDirty:()=>{},initialData:{name:'Pantry project',palette:['#123456','#ABCDEF']}}));`,
  });
  await expect(
    page.getByRole("textbox", { name: "palette", exact: true }),
  ).toHaveValue("#123456, #ABCDEF");
  await expect(
    page.getByRole("checkbox", { name: "Lock palette", exact: true }),
  ).toBeChecked();
  await page
    .getByRole("textbox", { name: "industry", exact: true })
    .fill("Community food");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "background", exact: true }),
  ).toHaveValue(/food|pantry|produce|co-op/);
  await expect(
    page.getByRole("textbox", { name: "name", exact: true }),
  ).toHaveValue("Pantry project");
  await expect(
    page.getByRole("textbox", { name: "palette", exact: true }),
  ).toHaveValue("#123456, #ABCDEF");
});
