import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { ListBox95 } from "../src/index";

test("disabled and empty lists do not emit selection changes", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const view = render(
    <ListBox95
      label="Items"
      value="one"
      options={[{ value: "one", label: "One" }]}
      onValueChange={onValueChange}
      disabled
    />,
  );
  expect(screen.getByRole("listbox").tabIndex).toBe(-1);
  await user.click(screen.getByRole("option", { name: "One" }));
  expect(onValueChange).not.toHaveBeenCalled();
  view.rerender(
    <ListBox95
      label="Items"
      value=""
      options={[]}
      onValueChange={onValueChange}
    />,
  );
  screen.getByRole("listbox").focus();
  await user.keyboard("{ArrowDown}{Home}{End}a");
  expect(screen.queryAllByRole("option")).toHaveLength(0);
  expect(
    screen.getByRole("listbox").hasAttribute("aria-activedescendant"),
  ).toBe(false);
  expect(onValueChange).not.toHaveBeenCalled();
});

function Harness() {
  const [value, setValue] = useState("blocks");
  return (
    <ListBox95
      label="Primitive"
      value={value}
      onValueChange={setValue}
      options={[
        { value: "blocks", label: "Blocks" },
        { value: "unavailable", label: "Unavailable", disabled: true },
        { value: "stripes", label: "Stripes" },
        { value: "steps", label: "Steps" },
      ]}
    />
  );
}

test("single-selection list uses one tab stop and skips disabled options with keyboard and pointer selection", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const list = screen.getByRole("listbox", { name: "Primitive" });
  await user.tab();
  expect(document.activeElement).toBe(list);
  await user.keyboard("{ArrowDown}");
  expect(
    screen
      .getByRole("option", { name: "Stripes" })
      .getAttribute("aria-selected"),
  ).toBe("true");
  await user.keyboard("{End}");
  expect(
    screen.getByRole("option", { name: "Steps" }).getAttribute("aria-selected"),
  ).toBe("true");
  await user.keyboard("{Home}");
  expect(
    screen
      .getByRole("option", { name: "Blocks" })
      .getAttribute("aria-selected"),
  ).toBe("true");
  await user.click(screen.getByRole("option", { name: "Steps" }));
  expect(document.activeElement).toBe(list);
  expect(
    screen.getByRole("option", { name: "Steps" }).getAttribute("aria-selected"),
  ).toBe("true");
});

test("list typeahead cycles repeated letters and matches multi-character prefixes", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.tab();
  await user.keyboard("s");
  expect(
    screen
      .getByRole("option", { name: "Stripes" })
      .getAttribute("aria-selected"),
  ).toBe("true");
  await user.keyboard("s");
  expect(
    screen.getByRole("option", { name: "Steps" }).getAttribute("aria-selected"),
  ).toBe("true");
  await user.keyboard("te");
  expect(
    screen.getByRole("option", { name: "Steps" }).getAttribute("aria-selected"),
  ).toBe("true");
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("aria-activedescendant")).toBe(
    screen.getByRole("option", { name: "Steps" }).id,
  );
  await user.keyboard("{Home}s");
  expect(
    screen
      .getByRole("option", { name: "Stripes" })
      .getAttribute("aria-selected"),
  ).toBe("true");
});
