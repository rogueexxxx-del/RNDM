import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";

test("read-only and disabled spin controls never change the value", async () => {
  const onValueChange = vi.fn();
  const props = {
    id: "amount",
    label: "Amount",
    value: 2,
    min: 1,
    max: 3,
    onValueChange,
  };
  const user = userEvent.setup();
  const view = render(<SpinBox95 {...props} readOnly />);
  const input = screen.getByRole("spinbutton", {
    name: "Amount",
  }) as HTMLInputElement;
  expect(input.readOnly).toBe(true);
  await user.click(screen.getByRole("button", { name: "Increase Amount" }));
  input.focus();
  await user.keyboard("{ArrowUp}{End}");
  expect(onValueChange).not.toHaveBeenCalled();
  view.rerender(<SpinBox95 {...props} disabled />);
  expect(input.disabled).toBe(true);
  expect(
    screen
      .getAllByRole("button")
      .every((button) => (button as HTMLButtonElement).disabled),
  ).toBe(true);
});

import { SpinBox95 } from "../src/index";

function Harness() {
  const [value, setValue] = useState<number | "">(2);
  return (
    <SpinBox95
      id="copies"
      label="Copies"
      min={1}
      max={3}
      value={value}
      onValueChange={setValue}
    />
  );
}

test("spin buttons and keyboard stepping update the value within bounds while typed invalid values remain available for validation", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const input = screen.getByRole("spinbutton", {
    name: "Copies",
  }) as HTMLInputElement;
  await user.click(screen.getByRole("button", { name: "Increase Copies" }));
  expect(input.value).toBe("3");
  expect(
    (
      screen.getByRole("button", {
        name: "Increase Copies",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  await user.click(screen.getByRole("button", { name: "Decrease Copies" }));
  expect(input.value).toBe("2");
  expect(document.activeElement).toBe(input);
  await user.keyboard("{ArrowDown}");
  expect(input.value).toBe("1");
  expect(
    (
      screen.getByRole("button", {
        name: "Decrease Copies",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  await user.keyboard("{End}");
  expect(input.value).toBe("3");
  await user.keyboard("{Home}");
  expect(input.value).toBe("1");
  await user.clear(input);
  await user.type(input, "100");
  expect(input.value).toBe("100");
  expect(input.validity.rangeOverflow).toBe(true);
});
