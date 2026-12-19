import { describe, expect, it } from "vitest";
import {
  createShellState95,
  createShellStore95,
  deserializeShell95,
  serializeShell95,
  shellReducer95,
} from "../src/index";

const viewport = { width: 800, height: 600 };
const open = () =>
  shellReducer95(createShellState95(viewport), {
    type: "open",
    appId: "notes",
    title: "Notes",
  });

describe("window transitions", () => {
  it("preserves normal bounds across maximize/minimize/restore", () => {
    const normal = open();
    const max = shellReducer95(normal, { type: "toggleMaximize", id: "w1" });
    expect(max.windows[0]?.rect).toEqual({ x: 0, y: 0, ...viewport });
    expect(max.windows[0]?.normalRect).toEqual(normal.windows[0]?.rect);
    const min = shellReducer95(max, { type: "minimize", id: "w1" });
    expect(min.activeId).toBeNull();
    expect(shellReducer95(min, { type: "focus", id: "w1" })).toBe(min);
    const restored = shellReducer95(min, { type: "restore", id: "w1" });
    expect(restored.windows[0]?.mode).toBe("maximized");
    expect(
      shellReducer95(restored, { type: "restore", id: "w1" }).windows[0]?.rect,
    ).toEqual(normal.windows[0]?.rect);
    const normalMin = shellReducer95(normal, { type: "minimize", id: "w1" });
    expect(
      shellReducer95(normalMin, { type: "restore", id: "w1" }).windows[0]?.mode,
    ).toBe("normal");
    expect(normal.windows[0]?.mode).toBe("normal");
  });
  it("maintains back-to-front order and selects last visible on close/minimize", () => {
    const two = shellReducer95(open(), {
      type: "open",
      appId: "notes",
      title: "Two",
    });
    const focused = shellReducer95(two, { type: "focus", id: "w1" });
    expect(focused.windows.map((w) => w.id)).toEqual(["w2", "w1"]);
    expect(focused.activeId).toBe("w1");
    expect(
      shellReducer95(focused, { type: "minimize", id: "w1" }).activeId,
    ).toBe("w2");
    const dirty = shellReducer95(focused, {
      type: "dirty",
      id: "w1",
      dirty: true,
    });
    expect(dirty.windows[1]?.dirty).toBe(true);
    expect(shellReducer95(dirty, { type: "close", id: "w1" }).activeId).toBe(
      "w2",
    );
    expect(shellReducer95(two, { type: "close", id: "missing" })).toBe(two);
  });
});

describe("geometry", () => {
  it("clamps move/resize and viewport, including tiny or invalid workareas", () => {
    const moved = shellReducer95(open(), {
      type: "move",
      id: "w1",
      rect: { x: -40, y: 900, width: 10, height: 20 },
    });
    expect(moved.windows[0]?.rect).toEqual({
      x: 0,
      y: 440,
      width: 240,
      height: 160,
    });
    const resized = shellReducer95(moved, {
      type: "resize",
      id: "w1",
      rect: { x: 100, y: 20, width: 900, height: 900 },
    });
    expect(resized.windows[0]?.rect).toEqual({ x: 0, y: 0, ...viewport });
    const max = shellReducer95(open(), { type: "toggleMaximize", id: "w1" });
    expect(
      shellReducer95(max, {
        type: "move",
        id: "w1",
        rect: { x: 1, y: 1, width: 300, height: 200 },
      }),
    ).toBe(max);
    const tiny = shellReducer95(max, {
      type: "viewport",
      width: 100,
      height: 70,
    });
    expect(tiny.windows[0]?.rect).toEqual({
      x: 0,
      y: 0,
      width: 100,
      height: 70,
    });
    expect(tiny.windows[0]?.normalRect).toEqual({
      x: 0,
      y: 0,
      width: 100,
      height: 70,
    });
    expect(
      createShellState95({ width: Number.NaN, height: -10 }).viewport,
    ).toEqual({ width: 1, height: 1 });
  });
  it.each(["cascade", "tile"] as const)(
    "%s arranges visible windows without changing stacking or minimized windows",
    (type) => {
      let state = open();
      state = shellReducer95(state, {
        type: "open",
        appId: "notes",
        title: "Two",
      });
      state = shellReducer95(state, {
        type: "open",
        appId: "notes",
        title: "Three",
      });
      state = shellReducer95(state, { type: "minimize", id: "w2" });
      state = shellReducer95(state, { type: "toggleMaximize", id: "w1" });
      const before = JSON.stringify(state);
      const arranged = shellReducer95(state, { type });
      expect(arranged.activeId).toBe(state.activeId);
      expect(arranged.windows.map((w) => w.id)).toEqual(
        state.windows.map((w) => w.id),
      );
      expect(arranged.windows.find((w) => w.id === "w2")).toEqual(
        state.windows.find((w) => w.id === "w2"),
      );
      for (const w of arranged.windows.filter((w) => w.mode !== "minimized")) {
        expect(w.mode).toBe("normal");
        expect(w.normalRect).toEqual(w.rect);
        expect(w.rect.x + w.rect.width).toBeLessThanOrEqual(800);
        expect(w.rect.y + w.rect.height).toBeLessThanOrEqual(600);
      }
      expect(JSON.stringify(state)).toBe(before);
      expect(arranged.windows.find((w) => w.id === "w1")?.rect).not.toEqual(
        arranged.windows.find((w) => w.id === "w3")?.rect,
      );
    },
  );
});

describe("store and session", () => {
  it("exposes direct state plus synchronous vanilla dispatch/subscriptions", () => {
    const store = createShellStore95(createShellState95(viewport));
    let notifications = 0;
    const stop = store.subscribe(() => notifications++);
    store.getState().dispatch({ type: "open", appId: "notes", title: "Notes" });
    expect(store.getState().windows[0]?.id).toBe("w1");
    expect(notifications).toBe(1);
    stop();
  });
  it("round-trips UI only, restores dirty false, clamps geometry and preserves next ID", () => {
    const dirty = shellReducer95(open(), {
      type: "dirty",
      id: "w1",
      dirty: true,
    });
    const state = shellReducer95(dirty, { type: "toggleMaximize", id: "w1" });
    const raw = serializeShell95({ ...state, secret: "NEVER" } as typeof state);
    expect(raw).not.toContain("dirty");
    expect(raw).not.toContain("NEVER");
    expect(raw).not.toContain("viewport");
    const restored = deserializeShell95(raw, { width: 300, height: 200 }, [
      "notes",
    ]);
    expect(restored.windows[0]).toMatchObject({
      dirty: false,
      mode: "maximized",
      rect: { x: 0, y: 0, width: 300, height: 200 },
    });
    expect(restored.nextId).toBe(2);
    expect(restored.activeId).toBe("w1");
  });
  it("rejects corrupt, unknown, oversized, duplicate and malformed sessions without throwing", () => {
    const empty = createShellState95(viewport);
    for (const raw of [
      null,
      "",
      "{",
      "null",
      "[]",
      JSON.stringify({ version: 2, windows: [] }),
      "x".repeat(65537),
    ]) {
      expect(deserializeShell95(raw, viewport, ["notes"])).toEqual(empty);
    }
    const valid = JSON.parse(serializeShell95(open()));
    for (const patch of [
      { id: " w1" },
      { id: "w01" },
      { id: "w9007199254740991" },
      { appId: "unknown" },
      { title: "a".repeat(257) },
      { rect: { x: 0, y: 0, width: null, height: 100 } },
      { mode: "weird" },
      { restoreMode: "minimized" },
    ]) {
      const bad = { ...valid, windows: [{ ...valid.windows[0], ...patch }] };
      expect(
        deserializeShell95(JSON.stringify(bad), viewport, ["notes"]),
      ).toEqual(empty);
    }
    for (const windows of [
      [valid.windows[0], valid.windows[0]],
      Array.from({ length: 21 }, (_, i) => ({
        ...valid.windows[0],
        id: `w${i + 1}`,
      })),
    ]) {
      expect(
        deserializeShell95(JSON.stringify({ ...valid, windows }), viewport, [
          "notes",
        ]),
      ).toEqual(empty);
    }
  });
  it("keeps restored IDs monotonic after closing and caps only saved windows", () => {
    let state = open();
    for (let i = 0; i < 22; i++)
      state = shellReducer95(state, {
        type: "open",
        appId: "notes",
        title: "Notes",
      });
    const restored = deserializeShell95(serializeShell95(state), viewport, [
      "notes",
    ]);
    expect(state.windows).toHaveLength(23);
    expect(restored.windows).toHaveLength(20);
    expect(restored.windows[0]?.id).toBe("w4");
    const closed = shellReducer95(restored, { type: "close", id: "w23" });
    const again = deserializeShell95(serializeShell95(closed), viewport, [
      "notes",
    ]);
    expect(
      shellReducer95(again, {
        type: "open",
        appId: "notes",
        title: "New",
      }).windows.at(-1)?.id,
    ).toBe("w24");
  });
  it("restores a minimized maximized window at the new viewport", () => {
    const max = shellReducer95(open(), { type: "toggleMaximize", id: "w1" });
    const min = shellReducer95(max, { type: "minimize", id: "w1" });
    const restored = deserializeShell95(
      serializeShell95(min),
      { width: 400, height: 300 },
      ["notes"],
    );
    expect(restored.activeId).toBeNull();
    expect(restored.windows[0]?.mode).toBe("minimized");
    expect(
      shellReducer95(restored, { type: "restore", id: "w1" }).windows[0],
    ).toMatchObject({
      mode: "maximized",
      rect: { x: 0, y: 0, width: 400, height: 300 },
    });
  });
  it("never accesses browser storage so unavailable/quota-exhausted storage is a host concern", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("quota/security");
      },
    });
    try {
      expect(
        deserializeShell95(serializeShell95(open()), viewport, ["notes"])
          .windows,
      ).toHaveLength(1);
    } finally {
      if (descriptor) Object.defineProperty(window, "localStorage", descriptor);
    }
  });
});

describe("shell opening", () => {
  it("opens deterministic bounded windows without mutating its input", () => {
    const initial = createShellState95({ width: 800, height: 600 });
    const state = shellReducer95(initial, {
      type: "open",
      appId: "notes",
      title: "Notes",
    });
    expect(initial.windows).toEqual([]);
    expect(state.windows[0]).toMatchObject({
      id: "w1",
      mode: "normal",
      dirty: false,
      rect: { width: 640, height: 440 },
    });
    expect(state.activeId).toBe("w1");
    expect(
      shellReducer95(state, { type: "open", appId: "notes", title: "Again" })
        .windows[1]?.id,
    ).toBe("w2");
  });
});
