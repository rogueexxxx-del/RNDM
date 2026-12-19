import type { Rect95, ShellState95, WindowRecord95 } from "./state";
import { createShellState95, shellReducer95 } from "./state";

const MAX_WINDOWS = 20;
const MAX_LENGTH = 65_536;
const rectFields = (r: Rect95): Rect95 => ({
  x: r.x,
  y: r.y,
  width: r.width,
  height: r.height,
});

/** UI whitelist only; no storage I/O. Host catches storage quota/security errors.
 * At most the frontmost 20 windows are saved; runtime windows remain untouched.
 * Titles are UI labels, not document/note content: hosts must not put secrets in them.
 */
export function serializeShell95(state: ShellState95): string {
  const windows = state.windows.slice(-MAX_WINDOWS);
  return JSON.stringify({
    version: 1,
    nextId: state.nextId,
    activeId:
      [...windows].reverse().find((w) => w.mode !== "minimized")?.id ?? null,
    windows: windows.map((w) => ({
      id: w.id,
      appId: w.appId,
      title: w.title,
      rect: rectFields(w.rect),
      normalRect: rectFields(w.normalRect),
      mode: w.mode,
      restoreMode: w.restoreMode,
    })),
  });
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function keys(
  value: Record<string, unknown>,
  expected: readonly string[],
): boolean {
  return (
    Object.keys(value).length === expected.length &&
    expected.every((k) => Object.hasOwn(value, k))
  );
}
function rect(value: unknown): value is Rect95 {
  return (
    object(value) &&
    keys(value, ["x", "y", "width", "height"]) &&
    ["x", "y", "width", "height"].every(
      (k) => typeof value[k] === "number" && Number.isFinite(value[k]),
    ) &&
    typeof value.width === "number" &&
    value.width > 0 &&
    typeof value.height === "number" &&
    value.height > 0
  );
}
function windowId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^w[1-9]\d{0,14}$/.test(value) &&
    Number.isSafeInteger(Number(value.slice(1))) &&
    Number(value.slice(1)) < Number.MAX_SAFE_INTEGER - 1
  );
}
/** V1 is all-or-nothing: any malformed entry/envelope resets to empty.
 * IDs are checked before use, never trimmed/repaired. Geometry alone is clamped.
 * Dirty is always false; active must equal the last non-minimized window.
 */
export function deserializeShell95(
  raw: string | null,
  viewport: ShellState95["viewport"],
  allowedAppIds: readonly string[],
): ShellState95 {
  const empty = createShellState95(viewport);
  if (!raw || raw.length > MAX_LENGTH) return empty;
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !object(data) ||
      !keys(data, ["version", "nextId", "activeId", "windows"]) ||
      data.version !== 1 ||
      !Array.isArray(data.windows) ||
      data.windows.length > MAX_WINDOWS ||
      typeof data.nextId !== "number" ||
      !Number.isSafeInteger(data.nextId) ||
      data.nextId < 1 ||
      data.nextId >= Number.MAX_SAFE_INTEGER
    )
      return empty;
    const windows: WindowRecord95[] = [];
    const ids = new Set<string>();
    let maxId = 0;
    for (const w of data.windows) {
      if (
        !object(w) ||
        !keys(w, [
          "id",
          "appId",
          "title",
          "rect",
          "normalRect",
          "mode",
          "restoreMode",
        ]) ||
        !windowId(w.id) ||
        ids.has(w.id) ||
        typeof w.appId !== "string" ||
        !/^[A-Za-z][A-Za-z0-9._-]{0,63}$/.test(w.appId) ||
        !allowedAppIds.includes(w.appId) ||
        typeof w.title !== "string" ||
        w.title.length > 256 ||
        !rect(w.rect) ||
        !rect(w.normalRect) ||
        (w.mode !== "normal" &&
          w.mode !== "maximized" &&
          w.mode !== "minimized") ||
        (w.restoreMode !== "normal" && w.restoreMode !== "maximized") ||
        (w.mode !== "minimized" && w.restoreMode !== w.mode)
      )
        return empty;
      ids.add(w.id);
      maxId = Math.max(maxId, Number(w.id.slice(1)));
      windows.push({
        id: w.id,
        appId: w.appId,
        title: w.title,
        rect: rectFields(w.rect),
        normalRect: rectFields(w.normalRect),
        mode: w.mode,
        restoreMode: w.restoreMode,
        dirty: false,
      });
    }
    const activeId =
      [...windows].reverse().find((w) => w.mode !== "minimized")?.id ?? null;
    if (data.nextId <= maxId || data.activeId !== activeId) return empty;
    return shellReducer95(
      { ...empty, windows, activeId, nextId: data.nextId },
      { type: "viewport", ...empty.viewport },
    );
  } catch {
    return empty;
  }
}
