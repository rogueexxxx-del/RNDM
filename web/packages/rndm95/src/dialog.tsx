import { type ReactNode, useId, useLayoutEffect, useRef } from "react";
import { Button95 } from "./button";
import { TitleBar95 } from "./titlebar";

export function Dialog95({
  open,
  title,
  onClose,
  children,
  actions,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const opener = document.activeElement;
    dialog.showModal();
    dialog
      .querySelector<HTMLElement>("[data-initial-focus]:not(:disabled)")
      ?.focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="r95-dialog r95-window"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const focusable = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (element) =>
            element.getClientRects().length > 0 &&
            getComputedStyle(element).visibility !== "hidden" &&
            !element.closest("[inert]"),
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <TitleBar95
        title={title}
        titleId={titleId}
        onClose={onClose}
        closeLabel="Close dialog"
      />
      <div className="r95-dialog-content">{children}</div>
      <div className="r95-dialog-actions">
        {actions === undefined ? (
          <Button95 isDefault data-initial-focus onClick={onClose}>
            OK
          </Button95>
        ) : (
          actions
        )}
      </div>
    </dialog>
  );
}
