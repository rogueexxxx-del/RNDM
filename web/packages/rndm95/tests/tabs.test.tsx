import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType, ReactNode } from "react";
import { expect, test } from "vitest";
import * as library from "../src/index";

test("switching tabs preserves a panel's local draft state", async () => {
  const { Tabs95 } = library;
  const user = userEvent.setup();
  render(
    <Tabs95
      label="Drafts"
      tabs={[
        {
          id: "draft",
          label: "Draft",
          content: <input aria-label="Draft text" defaultValue="" />,
        },
        { id: "other", label: "Other", content: <p>Another panel</p> },
      ]}
    />,
  );
  await user.type(screen.getByLabelText("Draft text"), "Keep this draft");
  await user.click(screen.getByRole("tab", { name: "Other" }));
  await user.click(screen.getByRole("tab", { name: "Draft" }));
  expect((screen.getByLabelText("Draft text") as HTMLInputElement).value).toBe(
    "Keep this draft",
  );
});

test("tabs support arrow navigation, a single tab stop, and matching visible panels", async () => {
  const controls = library as unknown as Record<
    string,
    ComponentType<{
      label: string;
      tabs: { id: string; label: string; content: ReactNode }[];
    }>
  >;
  expect(controls.Tabs95, "Tabs95 is not implemented yet").toBeTypeOf(
    "function",
  );
  const Tabs = controls.Tabs95;
  if (!Tabs) throw new Error("Tabs95 missing");
  render(
    <Tabs
      label="Properties"
      tabs={[
        { id: "one", label: "General", content: "General settings" },
        { id: "two", label: "Display", content: "Display settings" },
      ]}
    />,
  );
  const user = userEvent.setup();
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole("tab", { name: "General" }),
  );
  await user.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(
    screen.getByRole("tab", { name: "Display" }),
  );
  expect(
    screen.getByRole("tab", { name: "Display" }).getAttribute("aria-selected"),
  ).toBe("true");
  expect(screen.getByRole("tabpanel").textContent).toBe("Display settings");
  await user.keyboard("{Home}");
  expect(screen.getByRole("tabpanel").textContent).toBe("General settings");
});
