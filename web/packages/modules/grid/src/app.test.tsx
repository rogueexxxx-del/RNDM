import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GridApp } from "../../../../apps/web/src/creative/GridApp";
import { DEFAULT_GRID } from "../../../engines/geometry/src/index";
import { ProjectRepository } from "../../../storage/src/projects";
import { createGridDocument } from "./index";

it("preserves empty drafts and valid geometry until every input is valid", () => {
  render(<GridApp onDirty={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Width", { exact: true }), {
    target: { value: "" },
  });
  expect(screen.getByRole("alert").textContent).toContain("finite");
  fireEvent.click(screen.getByRole("combobox", { name: "Mode" }));
  fireEvent.click(screen.getByRole("option", { name: "modular" }));
  expect(screen.getByLabelText("Width", { exact: true })).toHaveProperty(
    "value",
    "",
  );
  expect(screen.getByRole("alert").textContent).toContain("finite");
  expect(
    screen
      .getByRole("img", { name: "Grid preview" })
      .getAttribute("data-width"),
  ).toBe("800");
  fireEvent.change(screen.getByLabelText("Width", { exact: true }), {
    target: { value: "900" },
  });
  expect(screen.queryByRole("alert")).toBeNull();
});

it("restores exact history inputs and resolved geometry", () => {
  const initial = createGridDocument(DEFAULT_GRID, { columns: true });
  render(<GridApp onDirty={vi.fn()} initialData={initial} />);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Grid history" }));
  fireEvent.click(
    screen.getByRole("option", {
      name: `1. ${DEFAULT_GRID.mode} ${DEFAULT_GRID.seed}`,
    }),
  );
  expect(screen.getByLabelText("Seed", { exact: true })).toHaveProperty(
    "value",
    DEFAULT_GRID.seed,
  );
  expect(screen.getByLabelText("Columns", { exact: true })).toHaveProperty(
    "value",
    "4",
  );
  expect(screen.getByLabelText("Lock Columns", { exact: true })).toHaveProperty(
    "checked",
    true,
  );
});

it("retains a full history and leaves saving available", () => {
  const initial = createGridDocument(DEFAULT_GRID, {});
  initial.history = Array.from({ length: 50 }, () => ({
    inputs: { ...initial.inputs },
    locks: {},
    output: structuredClone(initial.output),
  }));
  render(<GridApp onDirty={vi.fn()} initialData={initial} />);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect(screen.getByRole("status").textContent).toContain(
    "existing snapshots were kept",
  );
  expect(screen.getByLabelText("Seed", { exact: true })).toHaveProperty(
    "value",
    DEFAULT_GRID.seed,
  );
  expect(screen.getByRole("button", { name: "Save" })).not.toHaveProperty(
    "disabled",
    true,
  );
});

it.each(["950", ""])(
  "saves a snapshot without clearing later draft %s",
  async (value) => {
    const onDirty = vi.fn();
    let finish: (
      value: Awaited<ReturnType<ProjectRepository["load"]>>,
    ) => void = () => {};
    const save = vi
      .spyOn(ProjectRepository.prototype, "save")
      .mockResolvedValue({ project: { id: "snapshot-test" } } as Awaited<
        ReturnType<ProjectRepository["save"]>
      >);
    const load = vi
      .spyOn(ProjectRepository.prototype, "load")
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      );
    try {
      render(<GridApp onDirty={onDirty} />);
      fireEvent.change(screen.getByLabelText("Width", { exact: true }), {
        target: { value: "900" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(load).toHaveBeenCalled());
      fireEvent.change(screen.getByLabelText("Width", { exact: true }), {
        target: { value },
      });
      const payload = save.mock.calls[0]?.[0].payload;
      expect(payload).toMatchObject({
        inputs: { width: 900 },
        output: { width: 900 },
      });
      finish({ assets: [{ payload }] } as Awaited<
        ReturnType<ProjectRepository["load"]>
      >);
      await waitFor(() =>
        expect(screen.getByRole("status").textContent).toContain(
          "Snapshot saved; newer changes remain unsaved.",
        ),
      );
      expect(onDirty).not.toHaveBeenCalledWith(false);
      expect(
        screen
          .getByRole("img", { name: "Grid preview" })
          .getAttribute("data-width"),
      ).toBe(value === "950" ? "950" : "900");
    } finally {
      save.mockRestore();
      load.mockRestore();
    }
  },
);

it("does not clear dirty state when save readback fails", async () => {
  const onDirty = vi.fn();
  const save = vi
    .spyOn(ProjectRepository.prototype, "save")
    .mockResolvedValue({ project: { id: "grid-readback-test" } } as Awaited<
      ReturnType<ProjectRepository["save"]>
    >);
  const load = vi
    .spyOn(ProjectRepository.prototype, "load")
    .mockResolvedValue(undefined);
  try {
    render(<GridApp onDirty={onDirty} />);
    fireEvent.change(screen.getByLabelText("Width", { exact: true }), {
      target: { value: "900" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain(
        "Save failed: Saved readback differs.",
      ),
    );
    expect(onDirty).not.toHaveBeenCalledWith(false);
  } finally {
    save.mockRestore();
    load.mockRestore();
  }
});
