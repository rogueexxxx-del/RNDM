import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FormApp } from "../../../../apps/web/src/creative/FormApp";
import { ProjectRepository } from "../../../storage/src/projects";
import { createFormDocument, DEFAULT_FORM, formSvg } from "./index";

it("retains last valid preview and numeric drafts across other edits", () => {
  render(
    <FormApp
      onDirty={vi.fn()}
      initialData={createFormDocument(DEFAULT_FORM)}
    />,
  );
  const preview = () =>
    screen.getByRole("img", { name: "Form preview" }).getAttribute("src");
  const old = preview();
  fireEvent.change(screen.getByLabelText("Count", { exact: true }), {
    target: { value: "" },
  });
  fireEvent.change(screen.getByLabelText("Seed", { exact: true }), {
    target: { value: "literal" },
  });
  expect(screen.getByRole("alert").textContent).toContain("count");
  expect(preview()).toBe(old);
  expect(screen.getByLabelText("Count", { exact: true })).toHaveProperty(
    "value",
    "",
  );
  fireEvent.change(screen.getByLabelText("Count", { exact: true }), {
    target: { value: "20" },
  });
  expect(screen.queryByRole("alert")).toBeNull();
});
it("uses fresh seeds, typed replay, field locks and exact history restore", () => {
  render(
    <FormApp
      onDirty={vi.fn()}
      initialData={createFormDocument(DEFAULT_FORM)}
    />,
  );
  fireEvent.click(screen.getByLabelText("Lock Count"));
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  const seed = (
    screen.getByLabelText("Seed", { exact: true }) as HTMLInputElement
  ).value;
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect(
    (screen.getByLabelText("Seed", { exact: true }) as HTMLInputElement).value,
  ).not.toBe(seed);
  expect(screen.getByLabelText("Count", { exact: true })).toHaveProperty(
    "value",
    "32",
  );
  fireEvent.change(screen.getByLabelText("Seed", { exact: true }), {
    target: { value: "typed replay" },
  });
  expect(screen.getByLabelText("Lock seed")).toHaveProperty("checked", true);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  const src = screen
    .getByRole("img", { name: "Form preview" })
    .getAttribute("src");
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect(
    screen.getByRole("img", { name: "Form preview" }).getAttribute("src"),
  ).toBe(src);
  fireEvent.click(screen.getByRole("combobox", { name: "Form history" }));
  fireEvent.click(screen.getByRole("option", { name: "1. radial form" }));
  expect(screen.getByLabelText("Seed", { exact: true })).toHaveProperty(
    "value",
    "form",
  );
  expect(
    screen.getByRole("img", { name: "Form preview" }).getAttribute("src"),
  ).toContain(encodeURIComponent(formSvg(createFormDocument(DEFAULT_FORM))));
});
it.each(["44", ""])(
  "does not clear later valid or invalid draft %s after exact saved-ID readback",
  async (value) => {
    const onDirty = vi.fn();
    let finish: (value: unknown) => void = () => {};
    const save = vi
      .spyOn(ProjectRepository.prototype, "save")
      .mockResolvedValue({ project: { id: "form-saved" } } as Awaited<
        ReturnType<ProjectRepository["save"]>
      >);
    const load = vi
      .spyOn(ProjectRepository.prototype, "load")
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            finish = resolve as (value: unknown) => void;
          }),
      );
    try {
      render(<FormApp onDirty={onDirty} />);
      fireEvent.change(screen.getByLabelText("Count", { exact: true }), {
        target: { value: "40" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(load).toHaveBeenCalledWith("form-saved"));
      fireEvent.change(screen.getByLabelText("Count", { exact: true }), {
        target: { value },
      });
      const payload = save.mock.calls[0]?.[0].payload;
      expect(save.mock.calls[0]?.[0]).toMatchObject({
        kind: "form",
        experiment: {
          module: "form",
          engineVersion: "form-v1",
          datasetVersion: "form-v1",
        },
      });
      finish({ assets: [{ payload }] });
      await waitFor(() =>
        expect(screen.getByRole("status").textContent).toContain(
          "newer changes remain unsaved",
        ),
      );
      expect(onDirty).not.toHaveBeenCalledWith(false);
    } finally {
      save.mockRestore();
      load.mockRestore();
    }
  },
);
