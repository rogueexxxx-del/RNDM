import { type InputHTMLAttributes, useRef } from "react";

export type SpinBox95Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  id: string;
  label: string;
  value: number | "";
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number | "") => void;
};

export function SpinBox95({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onValueChange,
  disabled = false,
  readOnly = false,
  onKeyDown,
  ...props
}: SpinBox95Props) {
  const input = useRef<HTMLInputElement>(null);
  const unavailable = disabled || readOnly;
  const change = (direction: 1 | -1) => {
    const field = input.current;
    if (!field || unavailable) return;
    if (!Number.isFinite(field.valueAsNumber)) field.value = String(min);
    else if (field.valueAsNumber < min || field.valueAsNumber > max)
      field.value = String(Math.min(max, Math.max(min, field.valueAsNumber)));
    else if (direction === 1) field.stepUp();
    else field.stepDown();
    if (Number.isFinite(field.valueAsNumber))
      onValueChange(field.valueAsNumber);
    field.focus();
  };
  return (
    <div className="r95-spin-field">
      <label htmlFor={id}>{label}</label>
      <div className="r95-spin-control">
        <input
          {...props}
          ref={input}
          id={id}
          type="number"
          value={Number.isFinite(value) ? value : ""}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(event) =>
            onValueChange(
              event.target.value === "" ? "" : Number(event.target.value),
            )
          }
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (
              event.defaultPrevented ||
              unavailable ||
              event.ctrlKey ||
              event.metaKey ||
              event.altKey
            )
              return;
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              change(event.key === "ArrowUp" ? 1 : -1);
            } else if (event.key === "Home" || event.key === "End") {
              event.preventDefault();
              onValueChange(event.key === "Home" ? min : max);
            }
          }}
        />
        <div className="r95-spin-buttons">
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Increase ${label}`}
            aria-controls={id}
            disabled={unavailable || (value !== "" && value >= max)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => change(1)}
          >
            <span className="r95-step-up" aria-hidden="true" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Decrease ${label}`}
            aria-controls={id}
            disabled={unavailable || (value !== "" && value <= min)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => change(-1)}
          >
            <span className="r95-step-down" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
