import {
  cloneElement,
  type ReactElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import "./tooltip.css";

export type Tooltip95Props = { content: string; children: ReactElement };

export function Tooltip95({ content, children }: Tooltip95Props) {
  const id = useId();
  const owner = useRef<HTMLSpanElement>(null);
  const popup = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hovered || focused) && !dismissed;
  const child = children as ReactElement<{
    "aria-describedby"?: string | undefined;
  }>;
  const description =
    [child.props["aria-describedby"], open ? id : null]
      .filter(Boolean)
      .join(" ") || undefined;

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    const trackPointer = (event: MouseEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !owner.current?.contains(target) &&
        !popup.current?.contains(target)
      )
        setHovered(false);
    };
    document.addEventListener("mouseover", trackPointer);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("mouseover", trackPointer);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const node = popup.current;
      if (!node) return;
      const ownerNode = owner.current;
      const host = ownerNode?.closest("dialog") ?? document.body;
      const ownerScale = ownerNode?.offsetWidth
        ? ownerNode.getBoundingClientRect().width / ownerNode.offsetWidth
        : 1;
      const hostScale = host.offsetWidth
        ? host.getBoundingClientRect().width / host.offsetWidth
        : 1;
      node.style.zoom = String((ownerScale || 1) / (hostScale || 1));
      const viewport = window.visualViewport;
      const left = (viewport?.offsetLeft ?? 0) + 4;
      const top = (viewport?.offsetTop ?? 0) + 4;
      const right = left + (viewport?.width ?? window.innerWidth) - 8;
      const bottom = top + (viewport?.height ?? window.innerHeight) - 8;
      node.style.left = "0px";
      node.style.top = "0px";
      const initial = node.getBoundingClientRect();
      // Physical bounds include ancestor CSS zoom; layout offsets do not.
      const scale =
        node.offsetWidth > 0 ? initial.width / node.offsetWidth || 1 : 1;
      node.style.maxWidth = `${Math.max(1, right - left) / scale}px`;
      node.style.maxHeight = `${Math.max(1, bottom - top) / scale}px`;
      const bounds = node.getBoundingClientRect();
      const anchor = owner.current?.getBoundingClientRect();
      const x = Math.max(
        left,
        Math.min(anchor?.left ?? left, right - bounds.width),
      );
      const preferredY =
        anchor && anchor.bottom + bounds.height > bottom
          ? anchor.top - bounds.height
          : (anchor?.bottom ?? top);
      const y = Math.max(top, Math.min(preferredY, bottom - bounds.height));
      node.style.left = `${(x - bounds.left) / scale}px`;
      node.style.top = `${(y - bounds.top) / scale}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", fit, true);
    window.visualViewport?.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("scroll", fit);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    if (owner.current) observer?.observe(owner.current);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", fit, true);
      window.visualViewport?.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("scroll", fit);
      observer?.disconnect();
    };
  }, [open]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Non-focusable owner observes its native child's focus and pointer events; it is not an extra control.
    <span
      ref={owner}
      className="r95-tooltip-owner"
      onMouseEnter={() => {
        setHovered(true);
        setDismissed(false);
      }}
      onFocus={() => {
        setFocused(true);
        setDismissed(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      {cloneElement(child, { "aria-describedby": description })}
      {open &&
        createPortal(
          <span ref={popup} id={id} role="tooltip" className="r95-tooltip">
            {content}
          </span>,
          owner.current?.closest("dialog") ?? document.body,
        )}
    </span>
  );
}
