import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ProgressBar95 } from "../src/progress";

test("progress exposes controlled determinate values and clips its segments", () => {
  const view = render(<ProgressBar95 label="Copying" value={25} max={50} />);
  const bar = screen.getByRole("progressbar", { name: "Copying" });
  expect(bar.getAttribute("aria-valuenow")).toBe("25");
  expect(bar.getAttribute("aria-valuemin")).toBe("0");
  expect(bar.getAttribute("aria-valuemax")).toBe("50");
  expect((bar.firstElementChild as HTMLElement).style.width).toBe("50%");
  view.rerender(<ProgressBar95 label="Copying" value={100} max={50} />);
  expect(bar.getAttribute("aria-valuenow")).toBe("50");
});

test.each([
  [-5, 100, 0, 100],
  [NaN, 100, 0, 100],
  [Infinity, 100, 0, 100],
  [5, 0, 5, 100],
  [5, -1, 5, 100],
  [5, Infinity, 5, 100],
  [5, NaN, 5, 100],
])("progress normalizes value %s and max %s", (value, max, expected, limit) => {
  render(<ProgressBar95 label="Task" value={value} max={max} />);
  const bar = screen.getByRole("progressbar", { name: "Task" });
  expect(bar.getAttribute("aria-valuenow")).toBe(String(expected));
  expect(bar.getAttribute("aria-valuemax")).toBe(String(limit));
});
