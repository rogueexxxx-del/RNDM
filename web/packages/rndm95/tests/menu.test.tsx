import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { expect, test, vi } from "vitest";
import * as library from "../src/index";

type Item = {
  id: string;
  label: string;
  disabled?: boolean;
  onSelect?: () => void;
  items?: Item[];
  kind?: "radio";
  checked?: boolean;
};

test("a keyboard user can execute commands, skip disabled items, traverse nested menus and return focus", async () => {
  const controls = library as unknown as {
    MenuBar95?: ComponentType<{
      label: string;
      menus: { id: string; label: string; items: Item[] }[];
    }>;
  };
  expect(controls.MenuBar95, "MenuBar95 is not implemented yet").toBeTypeOf(
    "function",
  );
  const MenuBar = controls.MenuBar95;
  if (!MenuBar) throw new Error("MenuBar95 missing");
  const reset = vi.fn();
  const scale = vi.fn();
  const user = userEvent.setup();
  render(
    <MenuBar
      label="Commands"
      menus={[
        {
          id: "file",
          label: "File",
          items: [
            { id: "reset", label: "Reset settings", onSelect: reset },
            { id: "disabled", label: "Unavailable", disabled: true },
            { id: "last", label: "Last command", onSelect: reset },
          ],
        },
        {
          id: "view",
          label: "View",
          items: [
            {
              id: "scale",
              label: "Scale",
              items: [
                {
                  id: "100",
                  label: "100%",
                  kind: "radio",
                  checked: true,
                  onSelect: scale,
                },
                {
                  id: "125",
                  label: "125%",
                  kind: "radio",
                  checked: false,
                  onSelect: scale,
                },
              ],
            },
          ],
        },
      ]}
    />,
  );
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole("menuitem", { name: "File" }),
  );
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(document.activeElement).toBe(
    screen.getByRole("menuitem", { name: "Last command" }),
  );
  await user.keyboard("{Home}{Enter}");
  expect(reset).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("menuitem", { name: "File" }),
  );
  await user.keyboard("{ArrowRight}{ArrowDown}{ArrowRight}");
  expect(document.activeElement).toBe(
    screen.getByRole("menuitemradio", { name: "100%" }),
  );
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(
    screen.getByRole("menuitem", { name: "Scale" }),
  );
  await user.keyboard("{ArrowRight}{ArrowDown}{Enter}");
  expect(scale).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("menuitem", { name: "View" }),
  );
});
