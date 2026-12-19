import type { ReactNode } from "react";
import { ContextMenu95 } from "./context-menu";
import type { MenuItem95 } from "./menu";

export type TitleBar95Props = {
  title: string;
  titleId?: string;
  headingLevel?: 1 | 2;
  icon?: ReactNode;
  active?: boolean;
  maximized?: boolean;
  closeLabel?: string;
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  systemMenu?: readonly MenuItem95[];
};

function CaptionIcon95({
  action,
}: {
  action: "minimize" | "maximize" | "restore" | "close";
}) {
  return (
    <svg
      aria-hidden="true"
      width="10"
      height="10"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
    >
      {action === "minimize" ? (
        <path d="M2 7h6v2H2z" fill="currentColor" />
      ) : action === "close" ? (
        <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="2" />
      ) : action === "maximize" ? (
        <path
          d="M1 1h8v8H1zM2 3v5h6V3z"
          fill="currentColor"
          fillRule="evenodd"
        />
      ) : (
        <>
          <path d="M3 0h7v7H3z" fill="var(--r95-face)" stroke="currentColor" />
          <path
            d="M0 3h7v7H0zM1 5v4h5V5z"
            fill="currentColor"
            fillRule="evenodd"
          />
        </>
      )}
    </svg>
  );
}

export function TitleBar95({
  title,
  titleId,
  headingLevel = 2,
  icon,
  active = true,
  maximized = false,
  closeLabel = "Close",
  onClose,
  onMinimize,
  onMaximize,
  systemMenu,
}: TitleBar95Props) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const items: readonly MenuItem95[] = systemMenu ?? [
    ...(onMaximize
      ? [
          {
            id: "restore",
            label: "Restore",
            disabled: !maximized,
            onSelect: onMaximize,
          },
        ]
      : []),
    ...(onMinimize
      ? [{ id: "minimize", label: "Minimize", onSelect: onMinimize }]
      : []),
    ...(onMaximize
      ? [
          {
            id: "maximize",
            label: "Maximize",
            disabled: maximized,
            onSelect: onMaximize,
          },
        ]
      : []),
    ...(onClose ? [{ id: "close", label: "Close", onSelect: onClose }] : []),
  ];
  const mark = icon ?? (
    <span className="r95-system-icon" aria-hidden="true">
      R
    </span>
  );
  return (
    <header className="r95-titlebar" data-active={active}>
      {items.length > 0 ? (
        <ContextMenu95 label="Window" items={items}>
          {(props, openAtAnchor, open) => (
            <button
              type="button"
              className="r95-system-button"
              aria-label="Window menu"
              aria-haspopup="menu"
              aria-expanded={open}
              {...props}
              onClick={openAtAnchor}
            >
              {mark}
            </button>
          )}
        </ContextMenu95>
      ) : (
        icon
      )}
      <Heading className="r95-title-text" id={titleId}>
        {title}
      </Heading>
      {(onMinimize || onMaximize || onClose) && (
        <div className="r95-title-controls">
          {onMinimize && (
            <button
              type="button"
              className="r95-window-button"
              aria-label="Minimize"
              onClick={onMinimize}
            >
              <CaptionIcon95 action="minimize" />
            </button>
          )}
          {onMaximize && (
            <button
              type="button"
              className="r95-window-button"
              aria-label={maximized ? "Restore" : "Maximize"}
              onClick={onMaximize}
            >
              <CaptionIcon95 action={maximized ? "restore" : "maximize"} />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="r95-window-button"
              data-action="close"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <CaptionIcon95 action="close" />
            </button>
          )}
        </div>
      )}
    </header>
  );
}
