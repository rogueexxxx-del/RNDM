import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { SplitPane95 } from "../src/split-pane";

function Harness({
  orientation = "vertical",
}: {
  orientation?: "vertical" | "horizontal";
}) {
  const [value, setValue] = useState(35);
  return (
    <SplitPane95
      label="Navigation size"
      value={value}
      onValueChange={setValue}
      first={<span>Navigation</span>}
      second={<span>Contents</span>}
      orientation={orientation}
    />
  );
}

test("split panes resize from the keyboard within bounds in both orientations", async () => {
  const user = userEvent.setup();
  const view = render(<Harness />);
  const separator = screen.getByRole("separator", { name: "Navigation size" });
  await user.tab();
  expect(document.activeElement).toBe(separator);
  await user.keyboard("{ArrowRight}");
  expect(separator.getAttribute("aria-valuenow")).toBe("36");
  await user.keyboard("{End}{ArrowRight}");
  expect(separator.getAttribute("aria-valuenow")).toBe("80");
  await user.keyboard("{Home}");
  expect(separator.getAttribute("aria-valuenow")).toBe("20");
  view.rerender(<Harness orientation="horizontal" />);
  await user.keyboard("{ArrowDown}");
  expect(separator.getAttribute("aria-valuenow")).toBe("21");
  expect(separator.getAttribute("aria-orientation")).toBe("horizontal");
});

test("disabled splitters do not change pane size", async () => {
  const onValueChange = vi.fn();
  const user = userEvent.setup();
  render(
    <SplitPane95
      label="Navigation size"
      value={35}
      onValueChange={onValueChange}
      first="Navigation"
      second="Contents"
      disabled
    />,
  );
  const separator = screen.getByRole("separator");
  expect(separator.tabIndex).toBe(-1);
  separator.focus();
  await user.keyboard("{End}{ArrowRight}");
  expect(separator.getAttribute("aria-valuenow")).toBe("35");
  expect(onValueChange).not.toHaveBeenCalled();
});
