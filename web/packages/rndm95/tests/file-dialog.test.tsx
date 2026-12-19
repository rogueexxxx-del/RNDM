import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";
import { FileDialog95 } from "../src/file-dialog";

// jsdom has no native dialog lifecycle; browser focus tests live in e2e.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

test("opens only the actual selected local file", async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  const onClose = vi.fn();
  render(<FileDialog95 open onOpen={onOpen} onClose={onClose} accept=".txt" />);
  const action = screen.getByRole("button", {
    name: "Open",
  }) as HTMLButtonElement;
  expect(action.disabled).toBe(true);
  const input = screen.getByLabelText("Local file") as HTMLInputElement;
  expect(input.accept).toBe(".txt");
  const file = new File(["hello"], "notes.txt", { type: "text/plain" });
  await user.upload(input, file);
  expect(screen.getByText("notes.txt")).toBeTruthy();
  expect(screen.getByText("5 bytes")).toBeTruthy();
  await user.click(action);
  expect(onOpen).toHaveBeenCalledWith(file);
  expect(onClose).toHaveBeenCalledOnce();
});

test("Cancel and native Escape cancel without opening a file", async () => {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  render(<FileDialog95 open onOpen={onOpen} onClose={onClose} />);
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent(
    screen.getByRole("dialog"),
    new Event("cancel", { cancelable: true }),
  );
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(onOpen).not.toHaveBeenCalled();
});

test("reopening clears the previous file and native input", async () => {
  const props = { onOpen: vi.fn(), onClose: vi.fn() };
  const { rerender } = render(<FileDialog95 {...props} open />);
  await userEvent.upload(
    screen.getByLabelText("Local file"),
    new File(["x"], "old.txt"),
  );
  rerender(<FileDialog95 {...props} open={false} />);
  rerender(<FileDialog95 {...props} open />);
  expect(screen.queryByText("old.txt")).toBeNull();
  expect((screen.getByLabelText("Local file") as HTMLInputElement).value).toBe(
    "",
  );
  expect(
    (screen.getByRole("button", { name: "Open" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
});
