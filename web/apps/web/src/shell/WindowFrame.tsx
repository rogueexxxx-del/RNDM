import { TitleBar95 } from "@rndm/rndm95";
import {
  type PointerEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import "./window-frame.css";

type Rect = { x: number; y: number; width: number; height: number };
export type WindowFrameProps = {
  window: {
    id: string;
    title: string;
    rect: Rect;
    mode: "normal" | "maximized" | "minimized";
  };
  active: boolean;
  zIndex: number;
  mobile?: boolean;
  viewport: { width: number; height: number };
  children: ReactNode;
  onFocus: () => void;
  onMove: (rect: Rect) => void;
  onResize: (rect: Rect) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onRestore: () => void;
  onClose: () => void;
};
type Interaction = {
  kind: "move" | "size";
  start: Rect;
  current: Rect;
  edge: string;
  pointer?: {
    id: number;
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
  };
};
const interactive =
  "button,input,select,textarea,a,[role=button],[role=menuitem]";

export function WindowFrame({
  window: win,
  active,
  zIndex,
  mobile = false,
  viewport,
  children,
  onFocus,
  onMove,
  onResize,
  onMinimize,
  onToggleMaximize,
  onRestore,
  onClose,
}: WindowFrameProps) {
  const frame = useRef<HTMLElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const interaction = useRef<Interaction | null>(null);
  const titleId = useId();
  const expanded = mobile || win.mode === "maximized";
  const rect = expanded ? { x: 0, y: 0, ...viewport } : win.rect;
  const enabled = !mobile && win.mode === "normal";
  const clamp = (value: number, min: number, max: number) =>
    Math.round(Math.max(min, Math.min(max, value)));
  const bounded = (start: Rect, dx: number, dy: number, edge: string): Rect => {
    const width = Math.min(start.width, viewport.width);
    const height = Math.min(start.height, viewport.height);
    if (!edge)
      return {
        ...start,
        width,
        height,
        x: clamp(start.x + dx, 0, viewport.width - width),
        y: clamp(start.y + dy, 0, viewport.height - height),
      };
    const minW = Math.min(240, viewport.width);
    const minH = Math.min(160, viewport.height);
    const right = clamp(start.x + width, minW, viewport.width);
    const bottom = clamp(start.y + height, minH, viewport.height);
    const x = edge.includes("w")
      ? clamp(start.x + dx, 0, right - minW)
      : clamp(start.x, 0, viewport.width - minW);
    const y = edge.includes("n")
      ? clamp(start.y + dy, 0, bottom - minH)
      : clamp(start.y, 0, viewport.height - minH);
    return {
      x,
      y,
      width: edge.includes("e")
        ? clamp(width + dx, minW, viewport.width - x)
        : right - x,
      height: edge.includes("s")
        ? clamp(height + dy, minH, viewport.height - y)
        : bottom - y,
    };
  };
  const emit = (session: Interaction, next: Rect) => {
    session.current = next;
    (session.kind === "move" ? onMove : onResize)(next);
  };
  const finish = (cancel = false) => {
    const session = interaction.current;
    interaction.current = null;
    if (session && cancel) emit(session, session.start);
    if (
      session?.pointer &&
      frame.current?.hasPointerCapture?.(session.pointer.id)
    )
      frame.current.releasePointerCapture(session.pointer.id);
  };
  useLayoutEffect(() => {
    if (
      !active ||
      win.mode === "minimized" ||
      document.querySelector("dialog:modal")
    )
      return;
    const node = frame.current;
    if (!node || node.contains(document.activeElement)) return;
    const target = [
      lastFocus.current,
      node.querySelector<HTMLElement>("[data-window-initial-focus]"),
      node.querySelector<HTMLElement>(".r95-system-button"),
    ].find(
      (candidate) =>
        candidate?.isConnected &&
        node.contains(candidate) &&
        candidate.getClientRects().length > 0 &&
        !candidate.closest("[hidden],[inert],dialog:not([open])") &&
        !candidate.matches(":disabled"),
    );
    target?.focus({ preventScroll: true });
  }, [active, win.mode]);
  useLayoutEffect(() => {
    if (!enabled) interaction.current = null;
  }, [enabled]);
  const startPointer = (event: PointerEvent<HTMLElement>) => {
    if (!enabled || event.button !== 0 || !(event.target instanceof Element))
      return;
    const edge = event.target.closest<HTMLElement>("[data-edge]")?.dataset.edge;
    if (
      !edge &&
      (!event.target.closest(".r95-titlebar") ||
        event.target.closest(interactive))
    )
      return;
    onFocus();
    event.preventDefault();
    const node = event.currentTarget;
    node.focus({ preventScroll: true });
    const physical = node.getBoundingClientRect();
    interaction.current = {
      kind: edge ? "size" : "move",
      start: { ...win.rect },
      current: { ...win.rect },
      edge: edge ?? "",
      pointer: {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        scaleX: physical.width / rect.width || 1,
        scaleY: physical.height / rect.height || 1,
      },
    };
    node.setPointerCapture(event.pointerId);
  };
  const startKeyboard = (kind: "move" | "size") => {
    if (!enabled) return;
    interaction.current = {
      kind,
      start: { ...win.rect },
      current: { ...win.rect },
      edge: kind === "size" ? "se" : "",
    };
    // Menu dismissal may restore its opener; refocus after that synchronous cleanup.
    queueMicrotask(() => frame.current?.focus({ preventScroll: true }));
  };
  return (
    <section
      ref={frame}
      className="r95-window r95-desktop-window"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-window-id={win.id}
      data-window-mode={win.mode}
      hidden={win.mode === "minimized"}
      style={{
        left: Math.round(rect.x),
        top: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        zIndex,
      }}
      onFocusCapture={(event) => {
        if (
          event.target instanceof HTMLElement &&
          event.target !== frame.current &&
          !event.target.closest(
            'dialog,.r95-titlebar,[role="menubar"],[role="menu"]',
          )
        )
          lastFocus.current = event.target;
        onFocus();
      }}
      onPointerDownCapture={onFocus}
      onPointerDown={startPointer}
      onPointerMove={(event) => {
        const session = interaction.current;
        const pointer = session?.pointer;
        if (!session || !pointer || pointer.id !== event.pointerId) return;
        emit(
          session,
          bounded(
            session.start,
            (event.clientX - pointer.x) / pointer.scaleX,
            (event.clientY - pointer.y) / pointer.scaleY,
            session.edge,
          ),
        );
      }}
      onPointerUp={() => finish()}
      onPointerCancel={() => finish(true)}
      onLostPointerCapture={() => finish()}
      onDoubleClick={(event) => {
        if (
          !mobile &&
          event.target instanceof Element &&
          event.target.closest(".r95-titlebar") &&
          !event.target.closest(interactive)
        )
          onToggleMaximize();
      }}
      onKeyDown={(event) => {
        const session = interaction.current;
        if (!session || session.pointer || event.target !== frame.current)
          return;
        if (event.key === "Escape" || event.key === "Enter") {
          event.preventDefault();
          finish(event.key === "Escape");
          return;
        }
        if (!event.key.startsWith("Arrow")) return;
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        emit(
          session,
          bounded(
            session.current,
            event.key === "ArrowLeft"
              ? -step
              : event.key === "ArrowRight"
                ? step
                : 0,
            event.key === "ArrowUp"
              ? -step
              : event.key === "ArrowDown"
                ? step
                : 0,
            session.edge,
          ),
        );
      }}
    >
      <TitleBar95
        title={win.title}
        titleId={titleId}
        active={active}
        maximized={win.mode === "maximized"}
        onMinimize={onMinimize}
        onClose={onClose}
        {...(!mobile ? { onMaximize: onToggleMaximize } : {})}
        systemMenu={[
          ...(!mobile
            ? [
                {
                  id: "restore",
                  label: "Restore",
                  disabled: win.mode === "normal",
                  onSelect: onRestore,
                },
                {
                  id: "move",
                  label: "Move",
                  disabled: !enabled,
                  onSelect: () => startKeyboard("move"),
                },
                {
                  id: "size",
                  label: "Size",
                  disabled: !enabled,
                  onSelect: () => startKeyboard("size"),
                },
              ]
            : []),
          { id: "minimize", label: "Minimize", onSelect: onMinimize },
          ...(!mobile
            ? [
                {
                  id: "maximize",
                  label: "Maximize",
                  disabled: win.mode === "maximized",
                  onSelect: onToggleMaximize,
                },
              ]
            : []),
          { id: "close", label: "Close", onSelect: onClose },
        ]}
      />
      <div className="r95-desktop-window-content">{children}</div>
      {enabled &&
        ["n", "s", "e", "w", "nw", "ne", "sw", "se"].map((edge) => (
          <div
            key={edge}
            className="r95-window-resize"
            data-edge={edge}
            aria-hidden="true"
          />
        ))}
    </section>
  );
}
