import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, test, vi } from "vitest";
import { Tooltip95 } from "../src/tooltip";

test("tooltip preserves child descriptions, ref and handlers through hover and Escape", async () => {
  const user = userEvent.setup();
  const ref = createRef<HTMLButtonElement>();
  const onFocus = vi.fn();
  const onClick = vi.fn();
  const view = render(
    <>
      <span id="existing">Existing help</span>
      <Tooltip95 content="Open a file">
        <button
          type="button"
          ref={ref}
          aria-describedby="existing"
          onFocus={onFocus}
          onClick={onClick}
        >
          Open
        </button>
      </Tooltip95>
    </>,
  );
  const button = screen.getByRole("button", { name: "Open" });
  expect(ref.current).toBe(button);
  await user.hover(button);
  const tip = screen.getByRole("tooltip");
  expect(tip.textContent).toBe("Open a file");
  expect(button.getAttribute("aria-describedby")?.split(" ")).toEqual([
    "existing",
    tip.id,
  ]);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(button.getAttribute("aria-describedby")).toBe("existing");
  await user.unhover(button);
  await user.tab();
  expect(screen.getByRole("tooltip")).toBeTruthy();
  expect(onFocus).toHaveBeenCalledOnce();
  await user.click(button);
  expect(onClick).toHaveBeenCalledOnce();
  await user.unhover(button);
  await user.tab();
  expect(screen.queryByRole("tooltip")).toBeNull();
  view.unmount();
  fireEvent.keyDown(document, { key: "Escape" });
});

test("tooltip portals into the closest native dialog and cleans up on unmount", async () => {
  const user = userEvent.setup();
  const view = render(
    <dialog open aria-label="Settings">
      <Tooltip95 content="Dialog help">
        <button type="button">Help</button>
      </Tooltip95>
    </dialog>,
  );
  await user.hover(screen.getByRole("button", { name: "Help" }));
  expect(screen.getByRole("tooltip").parentElement).toBe(
    screen.getByRole("dialog", { name: "Settings" }),
  );
  view.unmount();
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("tooltip remains open while pointer crosses into its owned popup", async () => {
  const user = userEvent.setup();
  render(
    <Tooltip95 content="Help">
      <button type="button">Target</button>
    </Tooltip95>,
  );
  await user.hover(screen.getByRole("button", { name: "Target" }));
  await user.pointer({ target: screen.getByRole("tooltip") });
  expect(screen.getByRole("tooltip")).toBeTruthy();
  await user.unhover(screen.getByRole("tooltip"));
  expect(screen.queryByRole("tooltip")).toBeNull();
});
