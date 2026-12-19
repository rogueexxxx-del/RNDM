import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Taskbar95 } from "../src/taskbar";

test("tasks expose their active state and call their own action", async () => {
  const select = vi.fn();
  render(
    <Taskbar95
      label="Workspace"
      tasks={[
        { id: "editor", label: "Editor", active: true, onSelect: select },
      ]}
      startItems={[]}
    />,
  );
  expect(screen.getByRole("region", { name: "Workspace" })).toBeTruthy();
  const task = screen.getByRole("button", { name: "Editor", pressed: true });
  await userEvent.click(task);
  expect(select).toHaveBeenCalledOnce();
});

test("Start opens owned commands and restores focus after keyboard selection", async () => {
  const select = vi.fn();
  const user = userEvent.setup();
  render(
    <Taskbar95
      tasks={[]}
      startItems={[{ id: "open", label: "Open local file", onSelect: select }]}
    />,
  );
  const start = screen.getByRole("button", { name: "Start" });
  await user.tab();
  await user.keyboard("{Enter}");
  expect(start.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(
    screen.getByRole("menuitem", { name: "Open local file" }),
  );
  await user.keyboard("{Enter}");
  expect(select).toHaveBeenCalledOnce();
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(start);
  expect(start.getAttribute("aria-expanded")).toBe("false");
});

test("Start click opens and Escape dismisses without running commands", async () => {
  const select = vi.fn();
  const user = userEvent.setup();
  render(
    <Taskbar95
      tasks={[]}
      startItems={[{ id: "open", label: "Open", onSelect: select }]}
    />,
  );
  const start = screen.getByRole("button", { name: "Start" });
  await user.click(start);
  expect(screen.getByRole("menu", { name: "Start" })).toBeTruthy();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(start);
  expect(select).not.toHaveBeenCalled();
});
