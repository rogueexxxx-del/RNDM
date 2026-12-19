import {
  type HTMLAttributes,
  type MouseEventHandler,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type MenuItem95, PopupMenu95 } from "./menu";

export type ContextMenuTrigger95Props = Pick<
  HTMLAttributes<HTMLElement>,
  "onContextMenu" | "onKeyDown" | "tabIndex"
>;
export type ContextMenu95Props = {
  label: string;
  items: readonly MenuItem95[];
  placement?: "above" | "below";
  children: (
    props: ContextMenuTrigger95Props,
    openAtAnchor: MouseEventHandler<HTMLElement>,
    open: boolean,
  ) => ReactNode;
};

export function ContextMenu95({
  label,
  items,
  children,
  placement = "below",
}: ContextMenu95Props) {
  const owner = useRef<HTMLElement | null>(null);
  const sequence = useRef(0);
  const [point, setPoint] = useState<{
    x: number;
    y: number;
    scale: number;
    zoom: number;
    key: number;
    host: HTMLElement;
  } | null>(null);
  const open = (element: HTMLElement, x: number, y: number) => {
    const bounds = element.getBoundingClientRect();
    const scale = element.offsetWidth ? bounds.width / element.offsetWidth : 1;
    const host = element.closest("dialog") ?? document.body;
    const hostScale = host.offsetWidth
      ? host.getBoundingClientRect().width / host.offsetWidth
      : 1;
    owner.current = element;
    setPoint({
      x,
      y,
      scale: scale || 1,
      zoom: (scale || 1) / (hostScale || 1),
      host,
      key: ++sequence.current,
    });
  };
  const atAnchor: MouseEventHandler<HTMLElement> = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    open(
      event.currentTarget,
      bounds.left,
      placement === "above" ? bounds.top : bounds.bottom,
    );
  };
  const trigger: ContextMenuTrigger95Props = {
    tabIndex: 0,
    onContextMenu: (event) => {
      event.preventDefault();
      const bounds = event.currentTarget.getBoundingClientRect();
      open(
        event.currentTarget,
        event.clientX || bounds.left,
        event.clientY || (placement === "above" ? bounds.top : bounds.bottom),
      );
    },
    onKeyDown: (event) => {
      if (
        event.key !== "ContextMenu" &&
        !(event.shiftKey && event.key === "F10")
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      const bounds = event.currentTarget.getBoundingClientRect();
      open(
        event.currentTarget,
        bounds.left,
        placement === "above" ? bounds.top : bounds.bottom,
      );
    },
  };
  return (
    <>
      {children(trigger, atAnchor, point !== null)}
      {point &&
        createPortal(
          <PopupMenu95
            key={point.key}
            label={label}
            items={items}
            placement={placement}
            x={point.x}
            y={point.y}
            scale={point.scale}
            zoom={point.zoom}
            onDismiss={(restore) => {
              setPoint(null);
              if (restore && owner.current?.isConnected) owner.current.focus();
            }}
          />,
          point.host,
        )}
    </>
  );
}
