import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Toolbar95 } from "../src/toolbar";

test("toolbar roves over enabled native buttons and activates with keyboard and pointer", async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  render(
    <Toolbar95
      label="Tools"
      items={[
        { id: "open", label: "Open", onSelect: select },
        { id: "sep", separator: true },
        {
          id: "disabled",
          label: "Unavailable",
          disabled: true,
          onSelect: select,
        },
        { id: "bold", label: "Bold", pressed: true, onSelect: select },
      ]}
    />,
  );
  expect(screen.getByRole("toolbar", { name: "Tools" })).toBeTruthy();
  const open = screen.getByRole("button", { name: "Open" });
  const bold = screen.getByRole("button", { name: "Bold", pressed: true });
  await user.tab();
  expect(document.activeElement).toBe(open);
  expect(screen.getByRole("tooltip").textContent).toBe("Open");
  expect(open.hasAttribute("title")).toBe(false);
  await user.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(bold);
  await user.keyboard("{ArrowRight}{End}{Home}");
  expect(document.activeElement).toBe(open);
  await user.keyboard("{ArrowLeft}{Enter} ");
  expect(select).toHaveBeenCalledTimes(2);
  await user.click(open);
  await user.click(screen.getByRole("button", { name: "Unavailable" }));
  expect(select).toHaveBeenCalledTimes(3);
  expect(open.hasAttribute("aria-pressed")).toBe(false);
});

test("toolbar repairs the tab stop when the active item becomes disabled", async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const view = render(
    <Toolbar95
      label="Tools"
      items={[
        { id: "a", label: "A", onSelect },
        { id: "b", label: "B", onSelect },
      ]}
    />,
  );
  await user.click(screen.getByRole("button", { name: "B" }));
  view.rerender(
    <Toolbar95
      label="Tools"
      items={[
        { id: "a", label: "A", onSelect },
        { id: "b", label: "B", disabled: true, onSelect },
      ]}
    />,
  );
  expect(screen.getByRole("button", { name: "A" }).tabIndex).toBe(0);
});
