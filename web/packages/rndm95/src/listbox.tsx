import { type KeyboardEvent, useId, useRef } from "react";

export type ListOption95 = { value: string; label: string; disabled?: boolean };
export type ListBox95Props = {
  id?: string;
  label: string;
  options: readonly ListOption95[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
};

export function ListBox95({
  id,
  label,
  options,
  value,
  onValueChange,
  disabled = false,
}: ListBox95Props) {
  const generated = useId();
  const listId = id ?? generated;
  const list = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const enabled = options.flatMap((option, index) =>
    option.disabled ? [] : [index],
  );
  const selected = options.findIndex((option) => option.value === value);
  const choose = (index: number | undefined) => {
    const option = index === undefined ? undefined : options[index];
    if (disabled || !option || option.disabled) return;
    onValueChange(option.value);
    list.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || !enabled.length) return;
    if (event.key.length !== 1) search.current.text = "";
    const current = enabled.indexOf(selected);
    let next: number | undefined;
    switch (event.key) {
      case "ArrowDown":
        next = enabled[Math.min(current + 1, enabled.length - 1)];
        break;
      case "ArrowUp":
        next = enabled[Math.max(0, current - 1)];
        break;
      case "Home":
        next = enabled[0];
        break;
      case "End":
        next = enabled.at(-1);
        break;
      default: {
        if (
          event.key.length !== 1 ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.key === " "
        )
          return;
        const now = performance.now();
        const letter = event.key.toLowerCase();
        const previous =
          now - search.current.time < 700 ? search.current.text : "";
        const text = previous === letter ? letter : previous + letter;
        search.current = { text, time: now };
        const ordered = [
          ...enabled.slice(current + 1),
          ...enabled.slice(0, current + 1),
        ];
        if (text.length > 1 && current >= 0) ordered.unshift(selected);
        next = ordered.find((index) =>
          options[index]?.label.toLowerCase().startsWith(text),
        );
      }
    }
    event.preventDefault();
    choose(next);
  };
  return (
    <div className="r95-list-field">
      <span id={`${listId}-label`} className="r95-list-label">
        {label}
      </span>
      <div
        ref={list}
        id={listId}
        className="r95-listbox"
        role="listbox"
        aria-labelledby={`${listId}-label`}
        aria-disabled={disabled || undefined}
        aria-activedescendant={
          selected >= 0 ? `${listId}-option-${selected}` : undefined
        }
        tabIndex={disabled ? -1 : 0}
        onKeyDown={onKeyDown}
        onBlur={() => {
          search.current.text = "";
        }}
      >
        {options.map((option, index) => (
          <button
            type="button"
            className="r95-list-option"
            key={option.value}
            id={`${listId}-option-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={value === option.value}
            disabled={disabled || option.disabled}
            onClick={() => choose(index)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
