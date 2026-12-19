import { type KeyboardEvent, type ReactNode, useId, useState } from "react";

export type Tab95 = { id: string; label: string; content: ReactNode };
export type Tabs95Props = {
  tabs: readonly Tab95[];
  label: string;
  value?: string;
  onValueChange?: (id: string) => void;
};
export function Tabs95({ tabs, label, value, onValueChange }: Tabs95Props) {
  const [internal, setInternal] = useState(tabs[0]?.id ?? "");
  const selected = value ?? internal;
  const prefix = useId();
  const select = (index: number) => {
    const tab = tabs[index];
    if (!tab) return;
    if (value === undefined) setInternal(tab.id);
    onValueChange?.(tab.id);
    document.getElementById(`${prefix}-tab-${index}`)?.focus();
  };
  const navigate = (event: KeyboardEvent, index: number) => {
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = (index + 1) % tabs.length;
        break;
      case "ArrowLeft":
        next = (index + tabs.length - 1) % tabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    select(next);
  };
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === selected),
  );
  if (tabs.length === 0) return null;
  return (
    <div className="r95-tabs">
      <div role="tablist" aria-label={label}>
        {tabs.map((tab, index) => (
          <button
            type="button"
            role="tab"
            key={tab.id}
            id={`${prefix}-tab-${index}`}
            aria-controls={`${prefix}-panel-${tab.id}`}
            aria-selected={index === activeIndex}
            tabIndex={index === activeIndex ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${prefix}-panel-${tab.id}`}
          aria-labelledby={`${prefix}-tab-${index}`}
          hidden={index !== activeIndex}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: WAI-ARIA tabpanels containing static text must be keyboard reachable.
          tabIndex={0}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
