export type Rect95 = { x: number; y: number; width: number; height: number };
export type WindowMode95 = "normal" | "maximized" | "minimized";
export type WindowRecord95 = {
  id: string;
  appId: string;
  title: string;
  rect: Rect95;
  normalRect: Rect95;
  mode: WindowMode95;
  restoreMode: "normal" | "maximized";
  dirty: boolean;
};
export type ShellState95 = {
  windows: readonly WindowRecord95[];
  activeId: string | null;
  nextId: number;
  viewport: { width: number; height: number };
};
export type ShellAction95 =
  | { type: "open"; appId: string; title: string; rect?: Rect95 }
  | {
      type: "focus" | "minimize" | "restore" | "toggleMaximize" | "close";
      id: string;
    }
  | { type: "move" | "resize"; id: string; rect: Rect95 }
  | { type: "dirty"; id: string; dirty: boolean }
  | { type: "viewport"; width: number; height: number }
  | { type: "cascade" | "tile" };
const positive = (n: number) => (Number.isFinite(n) ? Math.max(1, n) : 1);
function bounds(rect: Rect95, viewport: ShellState95["viewport"]): Rect95 {
  const width = Math.min(
    viewport.width,
    Math.max(
      Math.min(240, viewport.width),
      Number.isFinite(rect.width) ? rect.width : 640,
    ),
  );
  const height = Math.min(
    viewport.height,
    Math.max(
      Math.min(160, viewport.height),
      Number.isFinite(rect.height) ? rect.height : 440,
    ),
  );
  return {
    x: Math.max(
      0,
      Math.min(viewport.width - width, Number.isFinite(rect.x) ? rect.x : 0),
    ),
    y: Math.max(
      0,
      Math.min(viewport.height - height, Number.isFinite(rect.y) ? rect.y : 0),
    ),
    width,
    height,
  };
}
export function createShellState95(
  viewport: ShellState95["viewport"],
): ShellState95 {
  return {
    windows: [],
    activeId: null,
    nextId: 1,
    viewport: {
      width: positive(viewport.width),
      height: positive(viewport.height),
    },
  };
}
export function shellReducer95(
  state: ShellState95,
  action: ShellAction95,
): ShellState95 {
  if (action.type === "viewport") {
    const viewport = createShellState95(action).viewport;
    return {
      ...state,
      viewport,
      windows: state.windows.map((w) => {
        const normalRect = bounds(w.normalRect, viewport);
        const maximized =
          w.mode === "maximized" ||
          (w.mode === "minimized" && w.restoreMode === "maximized");
        return {
          ...w,
          normalRect,
          rect: maximized ? { x: 0, y: 0, ...viewport } : { ...normalRect },
        };
      }),
    };
  }
  if (action.type === "cascade" || action.type === "tile") {
    const count = state.windows.filter((w) => w.mode !== "minimized").length;
    if (!count) return state;
    const columns = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / columns);
    const offset = Math.min(
      24,
      Math.max(
        0,
        (state.viewport.width - Math.min(240, state.viewport.width)) / count,
      ),
      Math.max(
        0,
        (state.viewport.height - Math.min(160, state.viewport.height)) / count,
      ),
    );
    let index = 0;
    const windows = state.windows.map((w) => {
      if (w.mode === "minimized") return w;
      const i = index++;
      const rect = bounds(
        action.type === "tile"
          ? {
              x: ((i % columns) * state.viewport.width) / columns,
              y: (Math.floor(i / columns) * state.viewport.height) / rows,
              width: state.viewport.width / columns,
              height: state.viewport.height / rows,
            }
          : {
              x: i * offset,
              y: i * offset,
              width: Math.min(640, state.viewport.width - (count - 1) * offset),
              height: Math.min(
                440,
                state.viewport.height - (count - 1) * offset,
              ),
            },
        state.viewport,
      );
      return {
        ...w,
        mode: "normal" as const,
        restoreMode: "normal" as const,
        rect,
        normalRect: { ...rect },
      };
    });
    return { ...state, windows };
  }
  if (action.type !== "open") {
    if (!("id" in action)) return state;
    const window = state.windows.find((w) => w.id === action.id);
    if (!window) return state;
    let next = window;
    let raise = false;
    const full = { x: 0, y: 0, ...state.viewport };
    switch (action.type) {
      // Focus never unminimizes; taskbar callers restore then focus explicitly.
      case "focus":
        if (window.mode === "minimized") return state;
        raise = true;
        break;
      case "minimize":
        if (window.mode === "minimized") return state;
        next = { ...window, mode: "minimized", restoreMode: window.mode };
        break;
      case "restore": {
        if (window.mode === "normal") return state;
        const mode =
          window.mode === "minimized" ? window.restoreMode : "normal";
        next = {
          ...window,
          mode,
          restoreMode: mode,
          rect: mode === "maximized" ? full : { ...window.normalRect },
        };
        raise = true;
        break;
      }
      case "toggleMaximize": {
        if (window.mode === "minimized") return state;
        const mode = window.mode === "maximized" ? "normal" : "maximized";
        next = {
          ...window,
          mode,
          restoreMode: mode,
          rect: mode === "maximized" ? full : { ...window.normalRect },
        };
        raise = true;
        break;
      }
      case "move":
      case "resize": {
        if (window.mode !== "normal") return state;
        const rect = bounds(action.rect, state.viewport);
        next = { ...window, rect, normalRect: { ...rect } };
        break;
      }
      case "dirty":
        next = { ...window, dirty: action.dirty };
        break;
      case "close":
        break;
      default:
        return state;
    }
    const windows =
      action.type === "close"
        ? state.windows.filter((w) => w.id !== action.id)
        : raise
          ? [...state.windows.filter((w) => w.id !== action.id), next]
          : state.windows.map((w) => (w.id === action.id ? next : w));
    return {
      ...state,
      windows,
      activeId:
        [...windows].reverse().find((w) => w.mode !== "minimized")?.id ?? null,
    };
  }
  const rect = bounds(
    action.rect ?? { x: 24, y: 24, width: 640, height: 440 },
    state.viewport,
  );
  const id = `w${state.nextId}`;
  return {
    ...state,
    windows: [
      ...state.windows,
      {
        id,
        appId: action.appId,
        title: action.title,
        rect,
        normalRect: { ...rect },
        mode: "normal",
        restoreMode: "normal",
        dirty: false,
      },
    ],
    activeId: id,
    nextId: state.nextId + 1,
  };
}
