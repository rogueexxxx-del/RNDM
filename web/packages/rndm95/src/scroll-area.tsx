import {
  type ReactNode,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import "./scroll-area.css";

type Axis = "vertical" | "horizontal";
export interface ScrollArea95Props {
  label: string;
  children: ReactNode;
  className?: string;
}
type Metrics = {
  width: number;
  height: number;
  totalWidth: number;
  totalHeight: number;
  left: number;
  top: number;
};
const empty: Metrics = {
  width: 0,
  height: 0,
  totalWidth: 0,
  totalHeight: 0,
  left: 0,
  top: 0,
};

/** Real native scrolling, with independently keyboard-accessible classic rails. */
export function ScrollArea95({
  label,
  children,
  className,
}: ScrollArea95Props) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState(empty);
  const measure = useCallback(() => {
    const el = viewport.current;
    if (!el) return;
    const next = {
      width: el.clientWidth,
      height: el.clientHeight,
      totalWidth: el.scrollWidth,
      totalHeight: el.scrollHeight,
      left: el.scrollLeft,
      top: el.scrollTop,
    };
    setMetrics((old) =>
      Object.keys(next).every(
        (key) => old[key as keyof Metrics] === next[key as keyof Metrics],
      )
        ? old
        : next,
    );
  }, []);
  useLayoutEffect(() => {
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    const observeContent = () => {
      observer?.disconnect();
      if (viewport.current) observer?.observe(viewport.current);
      if (content.current) {
        observer?.observe(content.current);
        for (const child of content.current.querySelectorAll("*"))
          observer?.observe(child);
      }
    };
    observeContent();
    // Hidden mounted tabs and descendants can change overflow without resizing the wrapper.
    const mutation = new MutationObserver(() => {
      observeContent();
      measure();
    });
    let ancestor: HTMLElement | null = viewport.current;
    while (ancestor) {
      mutation.observe(ancestor, {
        attributes: true,
        attributeFilter: ["hidden", "style", "class"],
      });
      ancestor = ancestor.parentElement;
    }
    if (content.current)
      mutation.observe(content.current, {
        childList: true,
        attributes: true,
        subtree: true,
        characterData: true,
      });
    const visible = () => {
      if (!document.hidden) measure();
    };
    window.addEventListener("resize", measure);
    window.addEventListener("pageshow", measure);
    document.addEventListener("visibilitychange", visible);
    measure();
    return () => {
      observer?.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pageshow", measure);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [measure]);
  const vertical = metrics.totalHeight > metrics.height;
  const horizontal = metrics.totalWidth > metrics.width;
  // Re-measure after rails reserve space; state equality prevents resize loops.
  useLayoutEffect(() => {
    measure();
  });
  function scroll(axis: Axis, value: number) {
    const el = viewport.current;
    if (!el) return;
    if (axis === "vertical")
      el.scrollTop = Math.max(
        0,
        Math.min(value, el.scrollHeight - el.clientHeight),
      );
    else
      el.scrollLeft = Math.max(
        0,
        Math.min(value, el.scrollWidth - el.clientWidth),
      );
    measure();
  }
  return (
    <div className={`r95-scroll-area${className ? ` ${className}` : ""}`}>
      <section
        id={id}
        ref={viewport}
        className="r95-scroll-viewport"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Native scroll viewport must remain keyboard accessible.
        tabIndex={0}
        onScroll={measure}
      >
        <div ref={content} className="r95-scroll-content">
          {children}
        </div>
      </section>
      {(["vertical", "horizontal"] as const).map((axis) => (
        <Rail
          key={axis}
          axis={axis}
          label={label}
          controls={id}
          visible={axis === "vertical" ? vertical : horizontal}
          extent={axis === "vertical" ? metrics.height : metrics.width}
          total={axis === "vertical" ? metrics.totalHeight : metrics.totalWidth}
          value={axis === "vertical" ? metrics.top : metrics.left}
          onChange={(value) => scroll(axis, value)}
        />
      ))}
      <div className="r95-scroll-corner" hidden={!vertical || !horizontal} />
    </div>
  );
}

function Rail({
  axis,
  label,
  controls,
  visible,
  extent,
  total,
  value,
  onChange,
}: {
  axis: Axis;
  label: string;
  controls: string;
  visible: boolean;
  extent: number;
  total: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    pointer: number;
    start: number;
    value: number;
    travel: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const max = Math.max(0, total - extent);
  const ratio = total ? Math.min(1, extent / total) : 1;
  const size = Math.min(
    Math.max(0, extent - 32),
    Math.max(8, (extent - 32) * ratio),
  );
  const travel = Math.max(0, extent - 32 - size);
  const offset = max ? (Math.min(max, Math.max(0, value)) / max) * travel : 0;
  const isVertical = axis === "vertical";
  const before = isVertical ? "up" : "left";
  const after = isVertical ? "down" : "right";
  function finish() {
    drag.current = null;
    setDragging(false);
  }
  useLayoutEffect(() => {
    if (!visible) {
      drag.current = null;
      setDragging(false);
    }
  }, [visible]);
  return (
    <div className="r95-scrollbar" data-axis={axis} hidden={!visible}>
      <button
        type="button"
        className="r95-scroll-arrow"
        data-direction={before}
        aria-label={`Scroll ${before}`}
        tabIndex={-1}
        disabled={value <= 0}
        onClick={() => onChange(value - 16)}
      >
        <span />
      </button>
      <div
        className="r95-scroll-track"
        ref={track}
        role="scrollbar"
        aria-label={`${label} ${axis}`}
        aria-controls={controls}
        aria-orientation={axis}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(Math.min(max, Math.max(0, value)))}
        tabIndex={visible ? 0 : -1}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          let next: number;
          if (event.key === "Home") next = 0;
          else if (event.key === "End") next = max;
          else if (event.key === "PageUp") next = value - extent;
          else if (event.key === "PageDown") next = value + extent;
          else if (event.key === (isVertical ? "ArrowUp" : "ArrowLeft"))
            next = value - 16;
          else if (event.key === (isVertical ? "ArrowDown" : "ArrowRight"))
            next = value + 16;
          else return;
          event.preventDefault();
          onChange(next);
        }}
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget || event.button !== 0)
            return;
          event.preventDefault();
          event.currentTarget.focus();
          const rect = event.currentTarget.getBoundingClientRect();
          const length = isVertical ? rect.height : rect.width;
          const position = isVertical
            ? event.clientY - rect.top
            : event.clientX - rect.left;
          const thumbStart =
            extent > 32 ? (offset / (extent - 32)) * length : 0;
          onChange(value + (position < thumbStart ? -extent : extent));
        }}
      >
        <div
          className="r95-scroll-thumb"
          data-dragging={dragging}
          style={
            isVertical
              ? { height: size, top: offset }
              : { width: size, left: offset }
          }
          onPointerDown={(event) => {
            if (event.button !== 0 || !track.current) return;
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.parentElement?.focus();
            const rect = track.current.getBoundingClientRect();
            const physical = isVertical ? rect.height : rect.width;
            drag.current = {
              pointer: event.pointerId,
              start: isVertical ? event.clientY : event.clientX,
              value,
              travel: extent > 32 ? (physical * travel) / (extent - 32) : 0,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
          }}
          onPointerMove={(event) => {
            const active = drag.current;
            if (
              !active ||
              active.pointer !== event.pointerId ||
              active.travel <= 0
            )
              return;
            onChange(
              active.value +
                (((isVertical ? event.clientY : event.clientX) - active.start) /
                  active.travel) *
                  max,
            );
          }}
          onPointerUp={(event) => {
            if (drag.current?.pointer !== event.pointerId) return;
            if (event.currentTarget.hasPointerCapture(event.pointerId))
              event.currentTarget.releasePointerCapture(event.pointerId);
            finish();
          }}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
      </div>
      <button
        type="button"
        className="r95-scroll-arrow"
        data-direction={after}
        aria-label={`Scroll ${after}`}
        tabIndex={-1}
        disabled={value >= max}
        onClick={() => onChange(value + 16)}
      >
        <span />
      </button>
    </div>
  );
}
