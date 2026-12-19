import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  WindowFrame,
  type WindowFrameProps,
} from "../../../apps/web/src/shell/WindowFrame";

function Draft() {
  const [value, setValue] = useState("");
  return (
    <input
      aria-label="Draft"
      value={value}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}
function props(): WindowFrameProps {
  return {
    window: {
      id: "test",
      title: "Test",
      rect: { x: 20, y: 30, width: 400, height: 300 },
      mode: "normal",
    },
    active: true,
    zIndex: 2,
    viewport: { width: 800, height: 600 },
    children: <Draft />,
    onFocus: vi.fn(),
    onMove: vi.fn(),
    onResize: vi.fn(),
    onMinimize: vi.fn(),
    onToggleMaximize: vi.fn(),
    onRestore: vi.fn(),
    onClose: vi.fn(),
  };
}
function pointer(target: Element, type: string, x: number, y: number) {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
    button: 0,
  });
  Object.defineProperty(event, "pointerId", { value: 1 });
  fireEvent(target, event);
}

describe("WindowFrame", () => {
  it("drags at physical scale, ignores buttons and cancels geometry", () => {
    const p = props();
    render(<WindowFrame {...p} />);
    const frame = screen.getByRole("region");
    Object.assign(frame, {
      setPointerCapture: vi.fn(),
      hasPointerCapture: () => false,
    });
    vi.spyOn(frame, "getBoundingClientRect").mockReturnValue({
      width: 800,
      height: 600,
    } as DOMRect);
    pointer(screen.getByRole("button", { name: "Close" }), "pointerdown", 0, 0);
    pointer(frame, "pointermove", 100, 100);
    expect(p.onMove).not.toHaveBeenCalled();
    pointer(screen.getByRole("heading"), "pointerdown", 50, 50);
    pointer(frame, "pointermove", 90, 110);
    expect(p.onMove).toHaveBeenLastCalledWith({
      x: 40,
      y: 60,
      width: 400,
      height: 300,
    });
    pointer(frame, "pointercancel", 90, 110);
    expect(p.onMove).toHaveBeenLastCalledWith(p.window.rect);
    pointer(frame, "pointermove", 200, 200);
    expect(p.onMove).toHaveBeenCalledTimes(2);
  });
  it("resizes all eight edges within minimum and viewport bounds", () => {
    const p = props();
    render(<WindowFrame {...p} />);
    const frame = screen.getByRole("region");
    Object.assign(frame, {
      setPointerCapture: vi.fn(),
      hasPointerCapture: () => false,
    });
    for (const edge of ["n", "s", "e", "w", "nw", "ne", "sw", "se"]) {
      const handle = frame.querySelector(`[data-edge="${edge}"]`);
      if (!handle) throw new Error("Missing resize handle");
      pointer(handle, "pointerdown", 0, 0);
      pointer(frame, "pointermove", -1000, -1000);
      const result = vi.mocked(p.onResize).mock.lastCall?.[0];
      expect(result?.width).toBeGreaterThanOrEqual(240);
      expect(result?.height).toBeGreaterThanOrEqual(160);
      expect(result?.x).toBeGreaterThanOrEqual(0);
      expect(result?.y).toBeGreaterThanOrEqual(0);
      pointer(frame, "pointerup", 0, 0);
    }
  });
  it("starts keyboard Move and Size from the real system menu", async () => {
    const p = props();
    render(<WindowFrame {...p} />);
    const frame = screen.getByRole("region");
    fireEvent.click(screen.getByRole("button", { name: "Window menu" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Move" }));
    await Promise.resolve();
    expect(document.activeElement).toBe(frame);
    fireEvent.keyDown(frame, { key: "ArrowRight" });
    expect(p.onMove).toHaveBeenLastCalledWith({ ...p.window.rect, x: 21 });
    fireEvent.keyDown(frame, { key: "Escape" });
    expect(p.onMove).toHaveBeenLastCalledWith(p.window.rect);
    fireEvent.click(screen.getByRole("button", { name: "Window menu" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Size" }));
    await Promise.resolve();
    fireEvent.keyDown(frame, { key: "ArrowDown" });
    expect(p.onResize).toHaveBeenLastCalledWith({
      ...p.window.rect,
      height: 301,
    });
    fireEvent.keyDown(frame, { key: "Enter" });
    fireEvent.keyDown(frame, { key: "ArrowDown" });
    expect(p.onResize).toHaveBeenCalledOnce();
  });
  it("fills mobile workarea without altering normal geometry or offering unsupported actions", () => {
    const p = props();
    render(<WindowFrame {...p} mobile />);
    const frame = screen.getByRole("region");
    expect(frame.style.width).toBe("800px");
    expect(frame.style.left).toBe("0px");
    expect(screen.queryByRole("button", { name: "Maximize" })).toBeNull();
    expect(frame.querySelector("[data-edge]")).toBeNull();
    fireEvent.doubleClick(screen.getByRole("heading"));
    expect(p.onToggleMaximize).not.toHaveBeenCalled();
    expect(p.onMove).not.toHaveBeenCalled();
  });
  it("keeps drafts mounted while minimized and wires caption commands", () => {
    const p = props();
    const view = render(<WindowFrame {...p} />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "unsaved" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Minimize" }));
    expect(p.onMinimize).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Maximize" }));
    expect(p.onToggleMaximize).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(p.onClose).toHaveBeenCalledOnce();
    view.rerender(
      <WindowFrame {...p} window={{ ...p.window, mode: "minimized" }} />,
    );
    expect(screen.getByLabelText("Draft").closest("[hidden]")).not.toBeNull();
    view.rerender(<WindowFrame {...p} />);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
      "unsaved",
    );
  });
});
