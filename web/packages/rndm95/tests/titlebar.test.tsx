import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TitleBar95 } from "../src/index";

test("caption controls call their actions and switch maximize to restore without showing unwired controls", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn(),
    onMinimize = vi.fn(),
    onMaximize = vi.fn();
  const view = render(
    <TitleBar95
      title="Document"
      onClose={onClose}
      onMinimize={onMinimize}
      onMaximize={onMaximize}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Minimize" }));
  expect(onMinimize).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Maximize" }));
  expect(onMaximize).toHaveBeenCalledOnce();
  view.rerender(
    <TitleBar95
      title="Document"
      maximized
      onClose={onClose}
      onMaximize={onMaximize}
    />,
  );
  expect(screen.queryByRole("button", { name: "Minimize" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Restore" }));
  expect(onMaximize).toHaveBeenCalledTimes(2);
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(onClose).toHaveBeenCalledOnce();
});
