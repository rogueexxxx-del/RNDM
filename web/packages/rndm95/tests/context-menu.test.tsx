import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { ContextMenu95 } from "../src/index";

test("context menus open by keyboard, skip disabled commands and restore the trigger after selection", async () => {
  const selected = vi.fn();
  const user = userEvent.setup();
  render(
    <ContextMenu95
      label="Preview commands"
      items={[
        {
          id: "disabled",
          label: "Unavailable",
          disabled: true,
          onSelect: vi.fn(),
        },
        { id: "grid", label: "Show grid", checked: true, onSelect: selected },
      ]}
    >
      {(props) => (
        <button type="button" {...props}>
          Preview
        </button>
      )}
    </ContextMenu95>,
  );
  const trigger = screen.getByRole("button", { name: "Preview" });
  await user.tab();
  await user.keyboard("{Shift>}{F10}{/Shift}");
  const command = screen.getByRole("menuitemcheckbox", { name: "Show grid" });
  expect(document.activeElement).toBe(command);
  await user.keyboard("{Enter}");
  expect(selected).toHaveBeenCalledOnce();
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

test("a disabled-only context menu remains keyboard dismissible", async () => {
  const user = userEvent.setup();
  render(
    <ContextMenu95
      label="Unavailable commands"
      items={[
        {
          id: "disabled",
          label: "Unavailable",
          disabled: true,
          onSelect: vi.fn(),
        },
      ]}
    >
      {(props) => (
        <button type="button" {...props}>
          Preview
        </button>
      )}
    </ContextMenu95>,
  );
  await user.tab();
  await user.keyboard("{Shift>}{F10}{/Shift}");
  expect(document.activeElement).toBe(screen.getByRole("menu"));
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Preview" }),
  );
});
