import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BriefApp } from "../../../../apps/web/src/creative/BriefApp";
import { WordApp } from "../../../../apps/web/src/creative/WordApp";

it("accepts a name-only WORD handoff and locks it", () => {
  render(<BriefApp onDirty={vi.fn()} initialData={{ name: "Sent name" }} />);
  expect((screen.getByLabelText("name") as HTMLTextAreaElement).value).toBe(
    "Sent name",
  );
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect((screen.getByLabelText("name") as HTMLTextAreaElement).value).toBe(
    "Sent name",
  );
  cleanup();
});
it("shows 20 history entries without deleting earlier snapshots", () => {
  render(<WordApp onDirty={vi.fn()} />);
  const generate = screen.getByRole("button", { name: "Generate" });
  for (let i = 0; i < 21; i++) fireEvent.click(generate);
  expect(screen.getByText("History (21)")).toBeTruthy();
  const entries = within(
    screen.getByRole("group", { name: "History (21)" }),
  ).getAllByRole("button");
  expect(entries).toHaveLength(20);
  expect(entries[0]?.textContent).toMatch(/^2\./);
  expect(entries[19]?.textContent).toMatch(/^21\./);
  cleanup();
});
it("changing the onDirty callback does not reset a reopened document", () => {
  const data = { name: "Sent name" };
  const rendered = render(<BriefApp onDirty={vi.fn()} initialData={data} />);
  fireEvent.change(screen.getByLabelText("name"), {
    target: { value: "Later edit" },
  });
  rendered.rerender(<BriefApp onDirty={vi.fn()} initialData={data} />);
  expect((screen.getByLabelText("name") as HTMLTextAreaElement).value).toBe(
    "Later edit",
  );
  cleanup();
});
it("word edits automatically lock and survive regeneration", () => {
  render(<WordApp onDirty={vi.fn()} />);
  const field = screen.getByLabelText("Word 1");
  fireEvent.change(field, { target: { value: "My own name" } });
  fireEvent.change(screen.getByLabelText("Seed"), {
    target: { value: "new seed" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect((screen.getByLabelText("Word 1") as HTMLInputElement).value).toBe(
    "My own name",
  );
  cleanup();
});
it("brief edits survive regeneration and invalid input is reported", () => {
  render(<BriefApp onDirty={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("name"), {
    target: { value: "My project" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect((screen.getByLabelText("name") as HTMLTextAreaElement).value).toBe(
    "My project",
  );
  cleanup();
  render(
    <WordApp onDirty={vi.fn()} initialData={{ kind: "word", words: [] }} />,
  );
  expect(screen.getByRole("status").textContent).toContain(
    "could not be opened",
  );
  cleanup();
});
