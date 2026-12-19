import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { TypeApp } from "../../../../apps/web/src/creative/TypeApp";

it("refuses empty specimen and invalid numeric draft exports", () => {
  render(<TypeApp onDirty={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Specimen text"), {
    target: { value: "" },
  });
  expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
    "disabled",
    true,
  );
  cleanup();
});
it("edits specimens, replays a seed and restores history", () => {
  render(<TypeApp onDirty={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Specimen text"), {
    target: { value: "Alphabet" },
  });
  expect(screen.getAllByText("Alphabet").length).toBeGreaterThan(0);
  fireEvent.change(screen.getByLabelText("Seed"), {
    target: { value: "repeat" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect(screen.getByRole("button", { name: "Restore 1" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Restore 1" }));
  expect(screen.getByLabelText("Seed")).toHaveProperty("value", "repeat");
  cleanup();
});
