import "./progress.css";

export type ProgressBar95Props = { label: string; value: number; max?: number };

export function ProgressBar95({ label, value, max = 100 }: ProgressBar95Props) {
  const limit = Number.isFinite(max) && max > 0 ? max : 100;
  const current = Number.isFinite(value)
    ? Math.min(limit, Math.max(0, value))
    : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={current}
      className="r95-progress"
    >
      <div
        aria-hidden="true"
        className="r95-progress-fill"
        style={{ width: `${(current / limit) * 100}%` }}
      />
    </div>
  );
}
