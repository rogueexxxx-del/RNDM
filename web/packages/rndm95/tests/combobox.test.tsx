import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";

test("disabling an open combo cancels the popup and re-enabling does not reopen it", async () => {
  const onValueChange = vi.fn();
  const props = {
    id: "mode",
    label: "Mode",
    value: "one",
    options: [
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
    ],
    onValueChange,
  };
  const user = userEvent.setup();
  const view = render(<ComboBox95 {...props} />);
  await user.click(screen.getByRole("combobox", { name: "Mode" }));
  expect(screen.queryByRole("listbox")).not.toBeNull();
  view.rerender(<ComboBox95 {...props} disabled />);
  expect(screen.queryByRole("listbox")).toBeNull();
  view.rerender(<ComboBox95 {...props} />);
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(onValueChange).not.toHaveBeenCalled();
});

import { ComboBox95 } from "../src/index";

function Harness() {
  const [value, setValue] = useState("100");
  return (
    <>
      <ComboBox95
        id="scale"
        label="Scale"
        value={value}
        onValueChange={setValue}
        options={[
          { value: "100", label: "100%" },
          { value: "125", label: "125%" },
          { value: "150", label: "150%", disabled: true },
          { value: "200", label: "200%" },
        ]}
      />
      <input aria-label="Next field" />
    </>
  );
}

test("a select-only combo previews keyboard choices, cancels with Escape and commits with Enter or typeahead", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const combo = screen.getByRole("combobox", { name: "Scale" });
  await user.tab();
  expect(document.activeElement).toBe(combo);
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(combo.textContent).toBe("100%");
  expect(combo.getAttribute("aria-activedescendant")).toBe(
    screen.getByRole("option", { name: "125%" }).id,
  );
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(combo.textContent).toBe("100%");
  await user.keyboard("{ArrowDown}{End}{Enter}");
  expect(combo.textContent).toBe("200%");
  await user.keyboard("1{Enter}");
  expect(combo.textContent).toBe("100%");
  await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");
  expect(combo.textContent).toBe("200%");
  await user.keyboard("{ArrowDown}{ArrowUp}");
  await user.tab();
  expect(combo.textContent).toBe("125%");
  expect(document.activeElement).toBe(screen.getByLabelText("Next field"));
});
