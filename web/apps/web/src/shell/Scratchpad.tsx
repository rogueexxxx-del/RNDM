import { ScrollArea95 } from "@rndm/rndm95";
import { useLayoutEffect, useRef, useState } from "react";

/** Controlled editor; document storage belongs to its caller, not layout. */
export function ScratchpadEditor({
  text,
  onChange,
  disabled = false,
}: {
  text: string;
  onChange: (text: string) => void;
  disabled?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);

  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const viewport = host.current?.querySelector<HTMLElement>(
      ".r95-scroll-viewport",
    );
    if (!viewport) return;
    const measure = () =>
      setSize((previous) =>
        previous.width === viewport.clientWidth &&
        previous.height === viewport.clientHeight
          ? previous
          : { width: viewport.clientWidth, height: viewport.clientHeight },
      );
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    measure();
    return () => observer.disconnect();
  }, []);
  const lines = text.split("\n");
  const longest = lines.reduce(
    (length, line) => Math.max(length, line.length),
    0,
  );
  return (
    <div ref={host} className="scratchpad-editor-host">
      <ScrollArea95 label="Scratchpad document">
        <textarea
          className="scratchpad-editor"
          aria-label="Scratchpad text"
          data-window-initial-focus
          wrap="off"
          maxLength={20000}
          spellCheck={false}
          disabled={disabled}
          value={text}
          style={{
            width: Math.max(size.width, longest * 8 + 16),
            height: Math.max(size.height, lines.length * 16 + 16),
          }}
          onChange={(event) => {
            onChange(event.currentTarget.value);
          }}
        />
      </ScrollArea95>
    </div>
  );
}
