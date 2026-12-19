import {
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type MenuEntryBase = {
  id: string;
  label: string;
  disabled?: boolean;
  checked?: boolean;
  kind?: "radio";
  shortcut?: string;
};
export type MenuItem95 =
  | { id: string; separator: true }
  | (MenuEntryBase &
      (
        | { items: readonly MenuItem95[]; onSelect?: never }
        | { items?: never; onSelect: () => void }
      ));
export type Menu95 = {
  id: string;
  label: string;
  items: readonly MenuItem95[];
};
export type MenuBar95Props = { label: string; menus: readonly Menu95[] };

const isSeparator = (
  item: MenuItem95,
): item is { id: string; separator: true } => "separator" in item;
const enabledIndexes = (items: readonly MenuItem95[]) =>
  items.flatMap((item, index) =>
    isSeparator(item) || item.disabled ? [] : [index],
  );

type MenuButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "role" | "aria-checked"
> & {
  checked: boolean | undefined;
  kind: "radio" | undefined;
};
function MenuButton95({ checked, kind, ...props }: MenuButtonProps) {
  if (kind === "radio")
    return (
      <button
        {...props}
        type="button"
        role="menuitemradio"
        aria-checked={checked ?? false}
      />
    );
  if (checked !== undefined)
    return (
      <button
        {...props}
        type="button"
        role="menuitemcheckbox"
        aria-checked={checked}
      />
    );
  return <button {...props} type="button" role="menuitem" />;
}

type PopupContext95 = {
  x: number;
  y: number;
  scale: number;
  zoom?: number;
  placement?: "above" | "below";
  onDismiss: (restoreFocus: boolean) => void;
};

function MenuSurface95({
  label,
  menus,
  context,
}: MenuBar95Props & { context?: PopupContext95 }) {
  const prefix = useId();
  const container = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const [activeRoot, setActiveRoot] = useState(0);
  const [path, setPath] = useState<number[]>(context ? [0] : []);
  const [target, setTarget] = useState<string | null>(() => {
    const first = enabledIndexes(menus[0]?.items ?? [])[0];
    return context && first !== undefined ? `0-${first}` : null;
  });
  const keyFor = (indexes: readonly number[]) => indexes.join("-");
  const popupId = (indexes: readonly number[]) =>
    `${prefix}-menu-${keyFor(indexes)}`;
  const rootKey = (index: number) => `root-${index}`;
  const register = (key: string, node: HTMLButtonElement | null) => {
    if (node) nodes.current.set(key, node);
    else nodes.current.delete(key);
  };
  const firstItem = (
    items: readonly MenuItem95[],
    panel: readonly number[],
    last = false,
  ) => {
    const eligible = enabledIndexes(items);
    const index = last ? eligible.at(-1) : eligible[0];
    setTarget(
      index === undefined
        ? context
          ? null
          : rootKey(panel[0] ?? 0)
        : keyFor([...panel, index]),
    );
  };
  const close = () => {
    if (context) {
      context.onDismiss(true);
      return;
    }
    setPath([]);
    setTarget(rootKey(path[0] ?? activeRoot));
  };
  const openRoot = (index: number, last = false) => {
    const menu = menus[index];
    if (!menu) return;
    setActiveRoot(index);
    setPath([index]);
    firstItem(menu.items, [index], last);
  };
  const adjacentRoot = (index: number, direction: number) => {
    const next = (index + direction + menus.length) % menus.length;
    if (path.length) openRoot(next);
    else {
      setActiveRoot(next);
      setTarget(rootKey(next));
    }
  };

  useEffect(() => {
    const dismiss = () => {
      context?.onDismiss(false);
      setPath([]);
      setTarget(null);
    };
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !container.current?.contains(event.target)
      )
        dismiss();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", dismiss);
    };
  }, [context?.onDismiss]);

  useLayoutEffect(() => {
    if (!path.length) {
      if (target) nodes.current.get(target)?.focus();
      return;
    }
    // Zoom changes layout coordinates. Place each owned popup inside the physical viewport.
    for (const popup of container.current?.querySelectorAll<HTMLElement>(
      "[data-menu-popup]",
    ) ?? []) {
      popup.style.left = "0";
      popup.style.right = "auto";
      popup.style.translate = "none";
      if (popup.dataset.submenu === "true") popup.style.left = "100%";
      let bounds = popup.getBoundingClientRect();
      if (bounds.right > window.innerWidth - 6) {
        popup.style.left = "auto";
        popup.style.right = popup.dataset.submenu === "true" ? "100%" : "0";
        bounds = popup.getBoundingClientRect();
      }
      const shift =
        bounds.left < 6
          ? 6 - bounds.left
          : bounds.right > window.innerWidth - 6
            ? window.innerWidth - 6 - bounds.right
            : 0;
      const zoom = popup.offsetWidth ? bounds.width / popup.offsetWidth : 1;
      const verticalShift =
        bounds.top < 6
          ? 6 - bounds.top
          : Math.min(0, window.innerHeight - 6 - bounds.bottom);
      if (shift || verticalShift)
        popup.style.translate = `${shift / zoom}px ${verticalShift / zoom}px`;
    }
    if (target) nodes.current.get(target)?.focus();
    else if (context)
      Array.from(
        container.current?.querySelectorAll<HTMLElement>('[role="menu"]') ?? [],
      )
        .at(-1)
        ?.focus();
  }, [path, target, context]);

  const popup = (
    items: readonly MenuItem95[],
    panel: number[],
    name: string,
  ) => {
    const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const eligible = enabledIndexes(items);
      const item = items[index];
      if (!item || isSeparator(item)) return;
      const current = eligible.indexOf(index);
      let next: number | undefined;
      switch (event.key) {
        case "ArrowDown":
          next = eligible[(current + 1) % eligible.length];
          break;
        case "ArrowUp":
          next = eligible[(current + eligible.length - 1) % eligible.length];
          break;
        case "Home":
          next = eligible[0];
          break;
        case "End":
          next = eligible.at(-1);
          break;
        case "ArrowRight":
          event.preventDefault();
          if (item.items) {
            const child = [...panel, index];
            setPath(child);
            firstItem(item.items, child);
          } else if (!context) adjacentRoot(panel[0] ?? 0, 1);
          return;
        case "ArrowLeft":
        case "Escape":
          event.preventDefault();
          if (panel.length > 1) {
            setPath(panel.slice(0, -1));
            setTarget(keyFor(panel));
          } else if (event.key === "ArrowLeft" && !context)
            adjacentRoot(panel[0] ?? 0, -1);
          else close();
          return;
        case "Tab":
          if (context) {
            event.preventDefault();
            context.onDismiss(true);
            return;
          }
          setPath([]);
          setTarget(null);
          return;
        default:
          if (event.key.length === 1) {
            const ordered = [
              ...eligible.slice(current + 1),
              ...eligible.slice(0, current + 1),
            ];
            next = ordered.find((candidate) => {
              const entry = items[candidate];
              return (
                entry &&
                !isSeparator(entry) &&
                entry.label.toLowerCase().startsWith(event.key.toLowerCase())
              );
            });
          } else return;
      }
      if (next !== undefined) {
        event.preventDefault();
        setPath(panel);
        setTarget(keyFor([...panel, next]));
      }
    };
    return (
      <div
        role="menu"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Escape" || event.key === "ArrowLeft") {
            event.preventDefault();
            if (panel.length > 1) {
              setPath(panel.slice(0, -1));
              setTarget(keyFor(panel));
            } else close();
          } else if (event.key === "Tab" && context) {
            event.preventDefault();
            context.onDismiss(true);
          } else if (
            ["ArrowUp", "ArrowDown", "ArrowRight", "Home", "End"].includes(
              event.key,
            )
          )
            event.preventDefault();
        }}
        aria-label={name}
        id={popupId(panel)}
        data-menu-popup
        data-submenu={panel.length > 1}
        className="r95-menu-popup"
      >
        {items.map((item, index) => {
          if (isSeparator(item))
            return <hr key={item.id} className="r95-menu-separator" />;
          const childPath = [...panel, index];
          const expanded = Boolean(
            item.items &&
              path.length > panel.length &&
              path[panel.length] === index,
          );
          return (
            <div key={item.id} className="r95-menu-entry" role="none">
              <MenuButton95
                type="button"
                kind={item.kind}
                checked={item.checked}
                tabIndex={-1}
                ref={(node) => register(keyFor(childPath), node)}
                disabled={item.disabled}
                aria-haspopup={item.items ? "menu" : undefined}
                aria-expanded={item.items ? expanded : undefined}
                aria-controls={expanded ? popupId(childPath) : undefined}
                className="r95-menu-command"
                onKeyDown={(event) => onKey(event, index)}
                onPointerEnter={() => {
                  if (item.disabled) return;
                  setPath(item.items ? childPath : panel);
                  setTarget(keyFor(childPath));
                }}
                onClick={() => {
                  if (item.items) {
                    setPath(childPath);
                    firstItem(item.items, childPath);
                  } else {
                    close();
                    item.onSelect();
                  }
                }}
              >
                <span className="r95-menu-check" aria-hidden="true">
                  {item.checked ? (item.kind === "radio" ? "•" : "✓") : ""}
                </span>
                <span>{item.label}</span>
                {item.shortcut && (
                  <span className="r95-menu-shortcut">{item.shortcut}</span>
                )}
                {item.items && (
                  <span className="r95-menu-arrow" aria-hidden="true" />
                )}
              </MenuButton95>
              {expanded &&
                item.items &&
                popup(item.items, childPath, item.label)}
            </div>
          );
        })}
      </div>
    );
  };

  if (!menus.length) return null;
  if (context)
    return (
      <div
        ref={container}
        className="r95-context-menu"
        data-placement={context.placement}
        tabIndex={-1}
        style={
          {
            left: context.x / context.scale,
            top: context.y / context.scale,
            zoom: context.zoom ?? context.scale,
            "--ui-scale": context.scale,
          } as CSSProperties
        }
      >
        {popup(menus[0]?.items ?? [], [0], label)}
      </div>
    );
  return (
    <div
      role="menubar"
      aria-label={label}
      ref={container}
      className="r95-menubar"
      onBlur={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setPath([]);
          setTarget(null);
        }
      }}
    >
      {menus.map((menu, index) => {
        const expanded = path[0] === index;
        return (
          <div className="r95-menu-anchor" key={menu.id} role="none">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={expanded}
              aria-controls={expanded ? popupId([index]) : undefined}
              className="r95-menu-trigger"
              tabIndex={index === activeRoot ? 0 : -1}
              ref={(node) => register(rootKey(index), node)}
              onFocus={() => setActiveRoot(index)}
              onPointerEnter={() => {
                if (path.length && path[0] !== index) openRoot(index);
              }}
              onClick={() => (expanded ? close() : openRoot(index))}
              onKeyDown={(event) => {
                switch (event.key) {
                  case "ArrowDown":
                    event.preventDefault();
                    openRoot(index);
                    break;
                  case "ArrowUp":
                    event.preventDefault();
                    openRoot(index, true);
                    break;
                  case "ArrowRight":
                    event.preventDefault();
                    adjacentRoot(index, 1);
                    break;
                  case "ArrowLeft":
                    event.preventDefault();
                    adjacentRoot(index, -1);
                    break;
                  case "Home":
                    event.preventDefault();
                    setActiveRoot(0);
                    setTarget(rootKey(0));
                    setPath([]);
                    break;
                  case "End":
                    event.preventDefault();
                    setActiveRoot(menus.length - 1);
                    setTarget(rootKey(menus.length - 1));
                    setPath([]);
                    break;
                  case "Escape":
                    event.preventDefault();
                    close();
                    break;
                  default:
                    if (event.key.length === 1) {
                      const match = menus.findIndex((entry) =>
                        entry.label
                          .toLowerCase()
                          .startsWith(event.key.toLowerCase()),
                      );
                      if (match >= 0) {
                        event.preventDefault();
                        openRoot(match);
                      }
                    }
                }
              }}
            >
              <u>{menu.label.charAt(0)}</u>
              {menu.label.slice(1)}
            </button>
            {expanded && popup(menu.items, [index], menu.label)}
          </div>
        );
      })}
    </div>
  );
}

export function MenuBar95(props: MenuBar95Props) {
  return <MenuSurface95 {...props} />;
}

export function PopupMenu95({
  label,
  items,
  ...context
}: PopupContext95 & { label: string; items: readonly MenuItem95[] }) {
  return (
    <MenuSurface95
      label={label}
      menus={[{ id: "context", label, items }]}
      context={context}
    />
  );
}
