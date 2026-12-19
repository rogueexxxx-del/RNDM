import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { type ListRow95, ListView95 } from "../src/listview";

const columns = [
  { id: "name", label: "Name" },
  { id: "size", label: "Size" },
];
const rows: readonly ListRow95[] = Object.freeze([
  Object.freeze({ id: "b", cells: Object.freeze({ name: "Beta", size: 10 }) }),
  Object.freeze({ id: "a", cells: Object.freeze({ name: "Alpha", size: 2 }) }),
  Object.freeze({ id: "c", cells: Object.freeze({ name: "Alpha", size: 2 }) }),
]);
function Harness() {
  const [value, setValue] = useState("b");
  return (
    <ListView95
      label="Files"
      columns={columns}
      rows={[
        ...rows,
        { id: "off", cells: { name: "Absent", size: 0 }, disabled: true },
      ]}
      value={value}
      onValueChange={setValue}
    />
  );
}

test("pointer and sorted keyboard navigation select enabled rows with one row tab stop", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const beta = screen.getByRole("button", { name: "Beta" });
  const alphas = screen.getAllByRole("button", { name: "Alpha" });
  expect([beta, ...alphas].filter((button) => button.tabIndex === 0)).toEqual([
    beta,
  ]);
  await user.click(screen.getByText("10"));
  expect(document.activeElement).toBe(beta);
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(alphas[0]);
  expect(alphas[0]?.getAttribute("aria-pressed")).toBe("true");
  await user.keyboard("{End}{ArrowDown}");
  expect(document.activeElement).toBe(alphas[1]);
  await user.keyboard("{ArrowUp}{Home}");
  expect(document.activeElement).toBe(beta);
  await user.click(screen.getByRole("button", { name: "Name" }));
  beta.focus();
  await user.keyboard("{Home}");
  expect(document.activeElement).toBe(alphas[0]);
  await user.keyboard("{End}");
  expect(document.activeElement).toBe(beta);
  expect(
    screen
      .getAllByRole("row")
      .every((row) => !row.hasAttribute("aria-selected")),
  ).toBe(true);
});

test("typeahead cycles repeated letters and refines prefixes, resetting after navigation", async () => {
  const user = userEvent.setup();
  render(<Harness />);
  screen.getByRole("button", { name: "Beta" }).focus();
  const alphas = screen.getAllByRole("button", { name: "Alpha" });
  await user.keyboard("a");
  expect(document.activeElement).toBe(alphas[0]);
  await user.keyboard("a");
  expect(document.activeElement).toBe(alphas[1]);
  await user.keyboard("lp");
  expect(document.activeElement).toBe(alphas[1]);
  await user.keyboard("{Home}b");
  expect(
    screen.getByRole("button", { name: "Beta" }).getAttribute("aria-pressed"),
  ).toBe("true");
});

test("disabled, missing selection, removed rows, empty rows and zero columns are safe", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const props = {
    label: "Files",
    columns,
    rows,
    value: "missing",
    onValueChange: change,
  };
  const view = render(<ListView95 {...props} />);
  expect(screen.getByRole("button", { name: "Beta" }).tabIndex).toBe(0);
  view.rerender(<ListView95 {...props} disabled />);
  await user.click(screen.getByText("10"));
  await user.click(screen.getByRole("button", { name: "Beta" }));
  expect(change).not.toHaveBeenCalled();
  view.rerender(
    <ListView95
      {...props}
      rows={[{ id: "off", cells: { name: "Off" }, disabled: true }]}
    />,
  );
  expect(screen.getByRole("button", { name: "Off" }).tabIndex).toBe(-1);
  await user.click(screen.getByRole("button", { name: "Off" }));
  expect(change).not.toHaveBeenCalled();
  view.rerender(<ListView95 {...props} rows={[]} />);
  expect(screen.getByText("No items")).toBeTruthy();
  view.rerender(<ListView95 {...props} columns={[]} />);
  expect(screen.queryAllByRole("button")).toHaveLength(0);
  expect(screen.getAllByRole("row")).toHaveLength(2);
});

const names = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent);

test("sorts strings and typed numbers stably in both directions without mutating input", async () => {
  const user = userEvent.setup();
  render(
    <ListView95
      label="Files"
      columns={columns}
      rows={rows}
      value="b"
      onValueChange={() => {}}
    />,
  );
  expect(names()).toEqual(["Beta", "Alpha", "Alpha"]);
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Alpha", "Alpha", "Beta"]);
  expect(
    screen
      .getByRole("columnheader", { name: "Name" })
      .getAttribute("aria-sort"),
  ).toBe("ascending");
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Beta", "Alpha", "Alpha"]);
  await user.click(screen.getByRole("button", { name: "Size" }));
  expect(
    screen
      .getAllByRole("button", { pressed: false })
      .map((button) => button.textContent),
  ).toEqual(["Alpha", "Alpha"]);
  expect(names()).toEqual(["Alpha", "Alpha", "Beta"]);
  await user.click(screen.getByRole("button", { name: "Size" }));
  expect(names()).toEqual(["Beta", "Alpha", "Alpha"]);
  expect(rows.map((row) => row.id)).toEqual(["b", "a", "c"]);
  expect(
    screen
      .getByRole("columnheader", { name: "Size" })
      .getAttribute("aria-sort"),
  ).toBe("descending");
});
