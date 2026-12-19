import {
  type KeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export type ComboOption95 = {
  value: string;
  label: string;
  disabled?: boolean;
};
export type ComboBox95Props = {
  id: string;
  label: string;
  value: string;
  options: readonly ComboOption95[];
  onValueChange: (value: string) => void;
  disabled?: boolean;
};

export function ComboBox95({
  id,
  label,
  value,
  options,
  onValueChange,
  disabled = false,
}: ComboBox95Props) {
  const prefix = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const eligible = options.flatMap((option, index) =>
    option.disabled ? [] : [index],
  );
  const selected = options.findIndex((option) => option.value === value);
  const current = eligible.includes(active) ? active : (eligible[0] ?? -1);
  const listId = `${prefix}-list`;
  const optionId = (index: number) => `${prefix}-option-${index}`;
  const unavailable = disabled || eligible.length === 0;
  const close = () => {
    setOpen(false);
    search.current.text = "";
  };
  const show = () => {
    if (unavailable) return;
    setActive(eligible.includes(selected) ? selected : (eligible[0] ?? -1));
    search.current.text = "";
    setOpen(true);
  };
  const commit = (index: number) => {
    const option = options[index];
    if (!unavailable && option && !option.disabled) onValueChange(option.value);
    close();
  };

  useEffect(() => {
    if (unavailable) {
      setOpen(false);
      search.current.text = "";
    }
  }, [unavailable]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !wrapper.current?.contains(event.target)
      ) {
        setOpen(false);
        search.current.text = "";
      }
    };
    const dismiss = () => {
      setOpen(false);
      search.current.text = "";
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", dismiss);
    };
  }, []);

  useLayoutEffect(() => {
    if (!open || current < 0 || !popup.current || !trigger.current) return;
    const list = popup.current;
    list.style.top = "100%";
    list.style.bottom = "auto";
    list.style.translate = "none";
    let bounds = list.getBoundingClientRect();
    const control = trigger.current.getBoundingClientRect();
    if (
      bounds.bottom > window.innerHeight - 6 &&
      control.top > bounds.height + 6
    ) {
      list.style.top = "auto";
      list.style.bottom = "100%";
      bounds = list.getBoundingClientRect();
    }
    const ratio = list.offsetWidth ? bounds.width / list.offsetWidth : 1;
    const shift =
      bounds.right > window.innerWidth - 6
        ? window.innerWidth - 6 - bounds.right
        : bounds.left < 6
          ? 6 - bounds.left
          : 0;
    if (shift) list.style.translate = `${shift / ratio}px 0`;
    // Keep active options visible inside the list without scrolling the document.
    const item = list.querySelector<HTMLElement>('[data-active="true"]');
    if (item) {
      if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
      else if (
        item.offsetTop + item.offsetHeight >
        list.scrollTop + list.clientHeight
      )
        list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
    }
  }, [open, current]);

  const keyboard = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (unavailable) return;
    const position = eligible.indexOf(current);
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (!open) show();
        else
          setActive(
            eligible[
              (position +
                (event.key === "ArrowDown" ? 1 : eligible.length - 1)) %
                eligible.length
            ] ?? -1,
          );
        return;
      case "Home":
      case "End":
      case "PageUp":
      case "PageDown":
        event.preventDefault();
        setOpen(true);
        setActive(
          (event.key === "Home" || event.key === "PageUp"
            ? eligible[0]
            : eligible.at(-1)) ?? -1,
        );
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        if (open) commit(current);
        else show();
        return;
      case "Escape":
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
        return;
      case "Tab":
        if (open) commit(current);
        return;
      default: {
        if (
          event.key.length !== 1 ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        const now = performance.now();
        const previous =
          now - search.current.time > 700 ? "" : search.current.text;
        const text = (previous + event.key).toLocaleLowerCase();
        search.current = { text, time: now };
        const repeated = Array.from(text).every(
          (character) => character === text[0],
        );
        const query = repeated ? event.key.toLocaleLowerCase() : text;
        const start = open ? current : selected;
        const ordered =
          query.length === 1
            ? [
                ...eligible.filter((index) => index > start),
                ...eligible.filter((index) => index <= start),
              ]
            : eligible;
        const match = ordered.find((index) =>
          options[index]?.label.toLocaleLowerCase().startsWith(query),
        );
        if (match !== undefined) {
          setActive(match);
          setOpen(true);
        }
      }
    }
  };

  return (
    <div className="r95-combo-field" ref={wrapper}>
      <label htmlFor={id} id={`${prefix}-label`}>
        {label}
      </label>
      <div className="r95-combo-control">
        <button
          ref={trigger}
          id={id}
          type="button"
          role="combobox"
          aria-labelledby={`${prefix}-label`}
          aria-haspopup="listbox"
          aria-expanded={open && !unavailable}
          aria-controls={open && !unavailable ? listId : undefined}
          aria-activedescendant={
            open && !unavailable && current >= 0 ? optionId(current) : undefined
          }
          disabled={unavailable}
          className="r95-combo-trigger"
          onKeyDown={keyboard}
          onBlur={(event) => {
            if (!wrapper.current?.contains(event.relatedTarget)) close();
          }}
          onClick={() => (open ? close() : show())}
        >
          <span className="r95-combo-value">
            {options[selected]?.label ?? ""}
          </span>
          <span className="r95-combo-arrow" aria-hidden="true" />
        </button>
        {open && !unavailable && (
          <div
            role="listbox"
            id={listId}
            aria-labelledby={`${prefix}-label`}
            ref={popup}
            className="r95-combo-list"
          >
            {options.map((option, index) => (
              <button
                type="button"
                role="option"
                id={optionId(index)}
                key={option.value}
                tabIndex={-1}
                aria-selected={index === current}
                disabled={option.disabled}
                data-active={index === current}
                className="r95-combo-option"
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => {
                  if (!option.disabled) setActive(index);
                }}
                onClick={() => {
                  commit(index);
                  trigger.current?.focus();
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
