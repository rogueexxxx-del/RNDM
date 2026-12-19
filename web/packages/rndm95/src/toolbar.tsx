import { type ReactNode, useRef, useState } from "react";
import { Tooltip95 } from "./tooltip";
import "./toolbar.css";

export type ToolbarItem95 =
  | { id: string; separator: true }
  | {
      id: string;
      label: string;
      icon?: ReactNode;
      disabled?: boolean;
      pressed?: boolean;
      onSelect: () => void;
    };
export type Toolbar95Props = { label: string; items: readonly ToolbarItem95[] };

export function Toolbar95({ label, items }: Toolbar95Props) {
  const [active, setActive] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const enabled = items.filter(
    (item) => !("separator" in item) && !item.disabled,
  );
  const tabStop = enabled.some((item) => item.id === active)
    ? active
    : enabled[0]?.id;
  return (
    <div
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      className="r95-toolbar"
    >
      {items.map((item) =>
        "separator" in item ? (
          <hr
            key={item.id}
            aria-orientation="vertical"
            className="r95-toolbar-separator"
          />
        ) : (
          <Tooltip95 key={item.id} content={item.label}>
            <button
              type="button"
              aria-label={item.label}
              className="r95-toolbar-button"
              ref={(node) => {
                if (node) buttons.current.set(item.id, node);
                else buttons.current.delete(item.id);
              }}
              disabled={item.disabled}
              aria-pressed={item.pressed}
              tabIndex={item.id === tabStop ? 0 : -1}
              onFocus={() => setActive(item.id)}
              onClick={item.onSelect}
              onKeyDown={(event) => {
                const index = enabled.findIndex(
                  (entry) => entry.id === item.id,
                );
                let next: number;
                if (event.key === "Home") next = 0;
                else if (event.key === "End") next = enabled.length - 1;
                else if (event.key === "ArrowRight")
                  next = (index + 1) % enabled.length;
                else if (event.key === "ArrowLeft")
                  next = (index - 1 + enabled.length) % enabled.length;
                else return;
                event.preventDefault();
                const target = enabled[next];
                if (target) buttons.current.get(target.id)?.focus();
              }}
            >
              {item.icon && (
                <span aria-hidden="true" className="r95-toolbar-icon">
                  {item.icon}
                </span>
              )}
              {!item.icon && item.label}
            </button>
          </Tooltip95>
        ),
      )}
    </div>
  );
}
