import { type PointerEvent, type ReactNode, useId, useRef } from "react";

export type SplitPane95Props = {
  label: string;
  first: ReactNode;
  second: ReactNode;
  value: number;
  onValueChange: (value: number) => void;
  orientation?: "vertical" | "horizontal";
  min?: number;
  max?: number;
  disabled?: boolean;
};

export function SplitPane95({
  label,
  first,
  second,
  value,
  onValueChange,
  orientation = "vertical",
  min = 20,
  max = 80,
  disabled = false,
}: SplitPane95Props) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; start: number; value: number } | null>(
    null,
  );
  const firstId = useId();
  const vertical = orientation === "vertical";
  const bound = (next: number) => Math.max(min, Math.min(max, next));
  const current = bound(Number.isFinite(value) ? value : 50);
  const change = (next: number) => {
    const bounded = bound(Number(next.toFixed(2)));
    if (!disabled && bounded !== current) onValueChange(bounded);
  };
  const finish = (event: PointerEvent<HTMLHRElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const tracks = `minmax(0, ${current}fr) 5px minmax(0, ${100 - current}fr)`;
  return (
    <div
      ref={root}
      className="r95-split-pane"
      data-orientation={orientation}
      style={
        vertical
          ? { gridTemplateColumns: tracks }
          : { gridTemplateRows: tracks }
      }
    >
      <div id={firstId} className="r95-split-panel">
        {first}
      </div>
      <hr
        className="r95-splitter"
        aria-label={label}
        aria-controls={firstId}
        aria-orientation={orientation}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(event) => {
          if (disabled) return;
          let next: number;
          if (event.key === "Home") next = min;
          else if (event.key === "End") next = max;
          else if (event.key === (vertical ? "ArrowLeft" : "ArrowUp"))
            next = current - 1;
          else if (event.key === (vertical ? "ArrowRight" : "ArrowDown"))
            next = current + 1;
          else return;
          event.preventDefault();
          change(next);
        }}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus();
          drag.current = {
            id: event.pointerId,
            start: vertical ? event.clientX : event.clientY,
            value: current,
          };
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId || disabled) return;
          const bounds = root.current?.getBoundingClientRect();
          if (!bounds) return;
          const gutter = event.currentTarget.getBoundingClientRect();
          const extent = vertical
            ? bounds.width - gutter.width
            : bounds.height - gutter.height;
          if (extent <= 0) return;
          const distance =
            (vertical ? event.clientX : event.clientY) - start.start;
          change(start.value + (distance / extent) * 100);
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      />
      <div className="r95-split-panel">{second}</div>
    </div>
  );
}
