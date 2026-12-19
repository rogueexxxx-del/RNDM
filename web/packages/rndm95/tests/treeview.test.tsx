import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { type TreeNode95, TreeView95 } from "../src/treeview";

const nodes: readonly TreeNode95[] = Object.freeze([
  {
    id: "root",
    label: "Documents",
    children: Object.freeze([
      { id: "locked", label: "Locked", disabled: true },
      { id: "alpha", label: "Alpha" },
      { id: "beta", label: "Beta" },
    ]),
  },
  { id: "off", label: "Unavailable", disabled: true },
  { id: "archive", label: "Archive" },
]);

test("collapsed branches expose semantic tree items and one roving tab stop", async () => {
  const user = userEvent.setup();
  render(
    <TreeView95
      label="Folders"
      nodes={nodes}
      value="root"
      onValueChange={vi.fn()}
    />,
  );
  expect(screen.getByRole("tree", { name: "Folders" })).toBeTruthy();
  expect(screen.queryByRole("treeitem", { name: "Alpha" })).toBeNull();
  const root = screen.getByRole("treeitem", { name: "Documents" });
  expect(root.getAttribute("aria-expanded")).toBe("false");
  expect(
    screen.getAllByRole("treeitem").filter((item) => item.tabIndex === 0),
  ).toEqual([root]);
  await user.tab();
  expect(document.activeElement).toBe(root);
});

test("keyboard expansion and traversal keep focus separate from controlled selection", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <TreeView95
      label="Folders"
      nodes={nodes}
      value="root"
      onValueChange={change}
    />,
  );
  const item = (name: string) => screen.getByRole("treeitem", { name });
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(item("Documents").getAttribute("aria-expanded")).toBe("true");
  await user.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(item("Alpha"));
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(item("Beta"));
  await user.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(item("Alpha"));
  await user.keyboard("{End}");
  expect(document.activeElement).toBe(item("Archive"));
  await user.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(item("Beta"));
  expect(change).not.toHaveBeenCalled();
  await user.keyboard("{Enter} ");
  expect(change.mock.calls).toEqual([["beta"], ["beta"]]);
  expect(item("Documents").getAttribute("aria-selected")).toBe("true");
  await user.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(item("Documents"));
  await user.keyboard("{ArrowLeft}");
  expect(screen.queryByRole("treeitem", { name: "Alpha" })).toBeNull();
  await user.keyboard("{End}{Home}");
  expect(document.activeElement).toBe(item("Documents"));
});

test("typeahead cycles visible enabled matches and resets after navigation", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <TreeView95
      label="Folders"
      nodes={nodes}
      value="root"
      defaultExpanded={["root"]}
      onValueChange={change}
    />,
  );
  await user.tab();
  await user.keyboard("a");
  expect(document.activeElement).toBe(
    screen.getByRole("treeitem", { name: "Alpha" }),
  );
  await user.keyboard("a");
  expect(document.activeElement).toBe(
    screen.getByRole("treeitem", { name: "Archive" }),
  );
  await user.keyboard("rc");
  expect(document.activeElement).toBe(
    screen.getByRole("treeitem", { name: "Archive" }),
  );
  await user.keyboard("{Home}be");
  expect(document.activeElement).toBe(
    screen.getByRole("treeitem", { name: "Beta" }),
  );
  expect(change).not.toHaveBeenCalled();
});

test("pointer selection is controlled, expansion does not select, and disabled nodes are inert", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <TreeView95
      label="Folders"
      nodes={nodes}
      value="root"
      onValueChange={change}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Expand Documents" }));
  expect(change).not.toHaveBeenCalled();
  await user.click(screen.getByText("Alpha"));
  expect(change).toHaveBeenLastCalledWith("alpha");
  expect(document.activeElement).toBe(
    screen.getByRole("treeitem", { name: "Alpha" }),
  );
  expect(
    screen
      .getByRole("treeitem", { name: "Alpha" })
      .getAttribute("aria-selected"),
  ).toBe("false");
  change.mockClear();
  await user.click(screen.getByText("Locked"));
  expect(change).not.toHaveBeenCalled();
});

test("disabled and empty trees have no selection side effects", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const view = render(
    <TreeView95
      label="Folders"
      nodes={nodes}
      value="root"
      onValueChange={change}
      disabled
    />,
  );
  expect(
    screen.getAllByRole("treeitem").every((item) => item.tabIndex === -1),
  ).toBe(true);
  await user.click(screen.getByText("Documents"));
  await user.click(screen.getByRole("button", { name: "Expand Documents" }));
  expect(screen.queryByRole("group")).toBeNull();
  view.rerender(
    <TreeView95 label="Folders" nodes={[]} value="" onValueChange={change} />,
  );
  await user.tab();
  await user.keyboard("{ArrowDown}{Home}{End}{ArrowRight}{ArrowLeft}{Enter} a");
  expect(screen.queryAllByRole("treeitem")).toHaveLength(0);
  expect(change).not.toHaveBeenCalled();
});

test("local expansion survives hiding and rerendering and defaults are initial only", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const view = render(
    <section>
      <TreeView95
        label="Folders"
        nodes={nodes}
        value="root"
        onValueChange={change}
      />
    </section>,
  );
  await user.click(screen.getByRole("button", { name: "Expand Documents" }));
  view.rerender(
    <section hidden>
      <TreeView95
        label="Folders"
        nodes={nodes}
        value="alpha"
        defaultExpanded={[]}
        onValueChange={change}
      />
    </section>,
  );
  view.rerender(
    <section>
      <TreeView95
        label="Folders"
        nodes={nodes}
        value="alpha"
        defaultExpanded={[]}
        onValueChange={change}
      />
    </section>,
  );
  expect(
    screen
      .getByRole("treeitem", { name: "Alpha" })
      .getAttribute("aria-selected"),
  ).toBe("true");
  expect(screen.getByRole("group")).toBeTruthy();
});
