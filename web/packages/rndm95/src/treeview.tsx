import {
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import "./treeview.css";

export type TreeNode95 = {
  id: string;
  label: string;
  children?: readonly TreeNode95[];
  disabled?: boolean;
};
export type TreeView95Props = {
  label: string;
  nodes: readonly TreeNode95[];
  value: string;
  onValueChange: (id: string) => void;
  defaultExpanded?: readonly string[];
  disabled?: boolean;
};

type Entry = {
  node: TreeNode95;
  parent: string | undefined;
  disabled: boolean;
  labelId: string;
};

/** IDs must be unique. Expansion is uncontrolled; keep mounted in hidden tabs. */
export function TreeView95({
  label,
  nodes,
  value,
  onValueChange,
  defaultExpanded = [],
  disabled = false,
}: TreeView95Props) {
  const prefix = useId();
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  const [focused, setFocused] = useState(value);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const search = useRef({ text: "", time: 0 });
  const visible: Entry[] = [];
  const visit = (
    items: readonly TreeNode95[],
    parent?: string,
    ancestorDisabled = false,
  ) => {
    for (const node of items) {
      const blocked = ancestorDisabled || !!node.disabled;
      visible.push({
        node,
        parent,
        disabled: blocked,
        labelId: `${prefix}-label-${visible.length}`,
      });
      if (expanded.has(node.id) && node.children)
        visit(node.children, node.id, blocked);
    }
  };
  visit(nodes);
  const enabled = visible.filter((entry) => !entry.disabled);
  const active =
    enabled.find((entry) => entry.node.id === focused) ??
    enabled.find((entry) => entry.node.id === value) ??
    enabled[0];
  const focus = (entry?: Entry) => {
    if (!entry || disabled || entry.disabled) return;
    setFocused(entry.node.id);
    refs.current.get(entry.node.id)?.focus();
  };
  const toggle = (id: string) =>
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const keyDown = (event: KeyboardEvent<HTMLDivElement>, entry: Entry) => {
    event.stopPropagation();
    if (
      disabled ||
      entry.disabled ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const index = enabled.indexOf(entry);
    let next: Entry | undefined;
    if (event.key.length !== 1 || event.key === " ") search.current.text = "";
    switch (event.key) {
      case "ArrowDown":
        next = enabled[Math.min(index + 1, enabled.length - 1)];
        break;
      case "ArrowUp":
        next = enabled[Math.max(index - 1, 0)];
        break;
      case "Home":
        next = enabled[0];
        break;
      case "End":
        next = enabled.at(-1);
        break;
      case "ArrowRight":
        if (entry.node.children?.length) {
          if (!expanded.has(entry.node.id)) toggle(entry.node.id);
          else
            next = enabled.find(
              (candidate) => candidate.parent === entry.node.id,
            );
        }
        break;
      case "ArrowLeft":
        if (entry.node.children?.length && expanded.has(entry.node.id))
          toggle(entry.node.id);
        else
          next = enabled.find(
            (candidate) => candidate.node.id === entry.parent,
          );
        break;
      case "Enter":
      case " ":
        onValueChange(entry.node.id);
        break;
      default: {
        if (event.key.length !== 1) return;
        const now = performance.now();
        const letter = event.key.toLowerCase();
        const previous =
          now - search.current.time < 700 ? search.current.text : "";
        const text = previous === letter ? letter : previous + letter;
        search.current = { text, time: now };
        const ordered = [
          ...enabled.slice(index + 1),
          ...enabled.slice(0, index + 1),
        ];
        if (text.length > 1) ordered.unshift(entry);
        next = ordered.find((candidate) =>
          candidate.node.label.toLowerCase().startsWith(text),
        );
      }
    }
    event.preventDefault();
    focus(next);
  };
  const entries = new Map(visible.map((entry) => [entry.node.id, entry]));
  const renderNodes = (items: readonly TreeNode95[]): ReactNode =>
    items.map((node) => {
      const entry = entries.get(node.id);
      if (!entry) return null;
      const branch = !!node.children?.length;
      const open = expanded.has(node.id);
      return (
        <div key={node.id} className="r95-tree-node" role="none">
          <div
            ref={(element) => {
              if (element) refs.current.set(node.id, element);
              else refs.current.delete(node.id);
            }}
            className="r95-tree-item"
            role="treeitem"
            aria-labelledby={entry.labelId}
            aria-selected={value === node.id}
            aria-disabled={disabled || entry.disabled || undefined}
            aria-expanded={branch ? open : undefined}
            aria-owns={branch && open ? `${entry.labelId}-group` : undefined}
            tabIndex={!disabled && active === entry ? 0 : -1}
            onFocus={(event) => {
              if (
                event.target === event.currentTarget &&
                !disabled &&
                !entry.disabled
              )
                setFocused(node.id);
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (!disabled && !entry.disabled) {
                search.current.text = "";
                focus(entry);
                onValueChange(node.id);
              }
            }}
            onKeyDown={(event) => keyDown(event, entry)}
          >
            <div className="r95-tree-row">
              <span className="r95-tree-branch" aria-hidden="true" />
              {branch ? (
                <button
                  type="button"
                  className="r95-tree-toggle"
                  tabIndex={-1}
                  aria-label={`${open ? "Collapse" : "Expand"} ${node.label}`}
                  disabled={disabled || entry.disabled}
                  onClick={(event) => {
                    event.stopPropagation();
                    search.current.text = "";
                    focus(entry);
                    toggle(node.id);
                  }}
                >
                  {open ? "−" : "+"}
                </button>
              ) : (
                <span className="r95-tree-spacer" aria-hidden="true" />
              )}
              <span
                className="r95-tree-icon"
                data-folder={branch}
                aria-hidden="true"
              />
              <span className="r95-tree-text" id={entry.labelId}>
                {node.label}
              </span>
            </div>
          </div>
          {branch && open ? (
            // biome-ignore lint/a11y/useSemanticElements: ARIA tree child groups are not form fieldsets.
            <div
              role="group"
              className="r95-tree-group"
              id={`${entry.labelId}-group`}
            >
              {renderNodes(node.children ?? [])}
            </div>
          ) : null}
        </div>
      );
    });
  return (
    <div
      role="tree"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className="r95-tree"
      tabIndex={!disabled && !enabled.length ? 0 : -1}
    >
      {renderNodes(nodes)}
    </div>
  );
}
