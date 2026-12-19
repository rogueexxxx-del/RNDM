export type StatusPart95 = { id: string; text: string };
export type StatusBar95Props = { parts: readonly StatusPart95[] };

export function StatusBar95({ parts }: StatusBar95Props) {
  return (
    <div className="r95-statusbar">
      {parts.map((part, index) =>
        index === 0 ? (
          <span key={part.id} role="status" aria-live="polite">
            {part.text}
          </span>
        ) : (
          <span key={part.id}>{part.text}</span>
        ),
      )}
    </div>
  );
}
