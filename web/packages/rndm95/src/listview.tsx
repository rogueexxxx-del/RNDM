import { type KeyboardEvent, useRef, useState } from "react";
import "./listview.css";

export type ListColumn95 = { id: string; label: string };
export type ListRow95 = {
  id: string;
  cells: Readonly<Record<string, string | number>>;
  disabled?: boolean;
};
export type ListView95Props = {
  label: string;
  columns: readonly ListColumn95[];
  rows: readonly ListRow95[];
  value: string;
  onValueChange: (id: string) => void;
  disabled?: boolean;
  emptyText?: string;
};

export function ListView95({
  label,
  columns,
  rows,
  value,
  onValueChange,
  disabled = false,
  emptyText = "No items",
}: ListView95Props) {
  const [sort, setSort] = useState<{
    id: string;
    direction: "ascending" | "descending";
  }>();
  const visible = rows.map((row, index) => ({ row, index }));
  if (sort && columns.some((column) => column.id === sort.id)) {
    visible.sort((a, b) => {
      const left = a.row.cells[sort.id] ?? "";
      const right = b.row.cells[sort.id] ?? "";
      const x = typeof left === "number" ? left : left.toLowerCase();
      const y = typeof right === "number" ? right : right.toLowerCase();
      const result =
        typeof x === typeof y
          ? x < y
            ? -1
            : x > y
              ? 1
              : 0
          : typeof x === "number"
            ? -1
            : 1;
      return (
        (sort.direction === "ascending" ? result : -result) || a.index - b.index
      );
    });
  }
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const search = useRef({ text: "", time: 0 });
  const enabled = visible
    .map(({ row }) => row)
    .filter((row) => !disabled && !row.disabled);
  const tabId = enabled.find((row) => row.id === value)?.id ?? enabled[0]?.id;
  const choose = (row: ListRow95 | undefined) => {
    if (!row || disabled || row.disabled) return;
    onValueChange(row.id);
    buttons.current.get(row.id)?.focus();
  };
  const navigate = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (
      disabled ||
      !enabled.length ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    )
      return;
    const current = enabled.findIndex((row) => row.id === id);
    let next: ListRow95 | undefined;
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      search.current.text = "";
      const index =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? enabled.length - 1
            : Math.max(
                0,
                Math.min(
                  enabled.length - 1,
                  current + (event.key === "ArrowDown" ? 1 : -1),
                ),
              );
      next = enabled[index];
    } else {
      if (event.key.length !== 1 || event.key === " ") return;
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
      const active = enabled[current];
      if (text.length > 1 && active) ordered.unshift(active);
      const first = columns[0];
      next = ordered.find(
        (row) =>
          first &&
          String(row.cells[first.id] ?? "")
            .toLowerCase()
            .startsWith(text),
      );
    }
    event.preventDefault();
    choose(next);
  };
  return (
    <div className="r95-listview">
      <table aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                aria-sort={sort?.id === column.id ? sort.direction : "none"}
              >
                <button
                  type="button"
                  className="r95-listview-header"
                  aria-label={column.label}
                  disabled={disabled}
                  onClick={() =>
                    setSort({
                      id: column.id,
                      direction:
                        sort?.id === column.id && sort.direction === "ascending"
                          ? "descending"
                          : "ascending",
                    })
                  }
                >
                  {column.label}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(columns.length ? visible : []).map(({ row }) => (
            <tr
              onClick={() => choose(row)}
              key={row.id}
              data-selected={row.id === value}
              data-disabled={disabled || row.disabled || undefined}
            >
              {columns.map((column, index) => (
                <td key={column.id}>
                  {index === 0 ? (
                    <button
                      type="button"
                      className="r95-listview-select"
                      tabIndex={
                        !disabled && !row.disabled && row.id === tabId ? 0 : -1
                      }
                      ref={(node) => {
                        if (node) buttons.current.set(row.id, node);
                        else buttons.current.delete(row.id);
                      }}
                      onKeyDown={(event) => navigate(event, row.id)}
                      onBlur={(event) => {
                        if (
                          ![...buttons.current.values()].some(
                            (button) => button === event.relatedTarget,
                          )
                        )
                          search.current.text = "";
                      }}
                      aria-pressed={row.id === value}
                      disabled={disabled || row.disabled}
                    >
                      {row.cells[column.id] ?? ""}
                    </button>
                  ) : (
                    row.cells[column.id]
                  )}
                </td>
              ))}
            </tr>
          ))}
          {(!rows.length || !columns.length) && (
            <tr>
              <td
                className="r95-listview-empty"
                colSpan={Math.max(columns.length, 1)}
              >
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
