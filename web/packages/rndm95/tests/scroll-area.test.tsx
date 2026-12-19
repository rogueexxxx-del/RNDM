import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ScrollArea95 } from "../src/scroll-area";

let resize: ResizeObserverCallback;
const disconnect = vi.fn();
function mount() {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const view = render(
    <ScrollArea95 label="Files">
      <div>Contents</div>
    </ScrollArea95>,
  );
  const viewport = screen.getByRole("region", { name: "Files" });
  Object.defineProperties(viewport, {
    clientWidth: { configurable: true, value: 100 },
    clientHeight: { configurable: true, value: 100 },
    scrollWidth: { configurable: true, value: 500 },
    scrollHeight: { configurable: true, value: 400 },
  });
  act(() => resize([], {} as ResizeObserver));
  return { ...view, viewport };
}
test("overflow hides after resize, returns on visibility, and observers clean up", () => {
  const { viewport, unmount } = mount();
  Object.defineProperties(viewport, {
    scrollWidth: { configurable: true, value: 100 },
    scrollHeight: { configurable: true, value: 100 },
  });
  act(() => resize([], {} as ResizeObserver));
  expect(screen.queryAllByRole("scrollbar")).toHaveLength(0);
  Object.defineProperty(viewport, "scrollHeight", {
    configurable: true,
    value: 500,
  });
  fireEvent(document, new Event("visibilitychange"));
  expect(
    screen
      .getByRole("scrollbar", { name: "Files vertical" })
      .getAttribute("aria-valuemax"),
  ).toBe("400");
  unmount();
  expect(disconnect).toHaveBeenCalled();
});

test("track paging, arrow clicks and zoomed physical thumb dragging update the viewport", () => {
  vi.stubGlobal("PointerEvent", MouseEvent);
  const { viewport } = mount();
  const rail = screen.getByRole("scrollbar", { name: "Files vertical" });
  const track = rail as HTMLElement;
  const thumb = rail.querySelector(".r95-scroll-thumb") as HTMLElement;
  vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
    top: 0,
    left: 0,
    width: 32,
    height: 136,
    bottom: 136,
    right: 32,
    x: 0,
    y: 0,
    toJSON() {},
  });
  thumb.setPointerCapture = vi.fn();
  thumb.hasPointerCapture = vi.fn(() => true);
  thumb.releasePointerCapture = vi.fn();
  fireEvent.click(screen.getByRole("button", { name: "Scroll down" }));
  expect(viewport.scrollTop).toBe(16);
  fireEvent.pointerDown(track, { button: 0, clientY: 120 });
  expect(viewport.scrollTop).toBe(116);
  fireEvent.keyDown(rail, { key: "Home" });
  fireEvent.pointerDown(thumb, { button: 0, clientY: 0 });
  fireEvent.pointerMove(thumb, { clientY: 51 });
  expect(viewport.scrollTop).toBe(150);
  fireEvent.pointerUp(thumb);
  expect(thumb.releasePointerCapture).toHaveBeenCalled();
  fireEvent.pointerMove(thumb, { clientY: 100 });
  expect(viewport.scrollTop).toBe(150);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("scrollbars control real content, expose range and disable edge arrows", () => {
  const { viewport } = mount();
  const vertical = screen.getByRole("scrollbar", { name: "Files vertical" });
  expect(vertical.getAttribute("aria-controls")).toBe(viewport.id);
  expect(vertical.getAttribute("aria-valuemax")).toBe("300");
  expect(
    (screen.getByRole("button", { name: "Scroll up" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  fireEvent.keyDown(vertical, { key: "ArrowDown" });
  expect(viewport.scrollTop).toBe(16);
  fireEvent.keyDown(vertical, { key: "PageDown" });
  expect(viewport.scrollTop).toBe(116);
  fireEvent.keyDown(vertical, { key: "End" });
  expect(viewport.scrollTop).toBe(300);
  expect(
    (screen.getByRole("button", { name: "Scroll down" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  fireEvent.keyDown(vertical, { key: "Home" });
  expect(viewport.scrollTop).toBe(0);
  const horizontal = screen.getByRole("scrollbar", {
    name: "Files horizontal",
  });
  fireEvent.keyDown(horizontal, { key: "ArrowRight" });
  expect(viewport.scrollLeft).toBe(16);
  viewport.scrollLeft = 120;
  fireEvent.scroll(viewport);
  expect(horizontal.getAttribute("aria-valuenow")).toBe("120");
});
