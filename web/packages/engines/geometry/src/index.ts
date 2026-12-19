import { createRandom } from "../../randomness/src/index";
export const GRID_VERSION = "grid-geometry-v1";
export const GRID_MODES = [
  "columns",
  "modular",
  "baseline",
  "manuscript",
  "asymmetric",
] as const;
export type GridMode = (typeof GRID_MODES)[number];
export interface GridParams {
  mode: GridMode;
  unit: GridUnit;
  dpi: number;
  width: number;
  height: number;
  bleed: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  gutterX: number;
  gutterY: number;
  columns: number;
  rows: number;
  baseline: number;
  seed: string;
}
export interface GridRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface GridLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
export interface ResolvedGrid {
  version: typeof GRID_VERSION;
  unit: "px";
  width: number;
  height: number;
  bleed: number;
  content: GridRect;
  rects: GridRect[];
  lines: GridLine[];
}
export const DEFAULT_GRID: GridParams = {
  mode: "columns",
  unit: "px",
  dpi: 96,
  width: 800,
  height: 1000,
  bleed: 0,
  marginTop: 40,
  marginRight: 40,
  marginBottom: 40,
  marginLeft: 40,
  gutterX: 16,
  gutterY: 16,
  columns: 4,
  rows: 6,
  baseline: 20,
  seed: "quiet-paper",
};
export function resolveGrid(p: GridParams): ResolvedGrid {
  if (
    !GRID_MODES.includes(p.mode) ||
    typeof p.seed !== "string" ||
    !p.seed.length ||
    p.seed.length > 200
  )
    throw new RangeError("Invalid grid mode or seed.");
  for (const [key, value] of Object.entries(p))
    if (typeof value === "number" && !Number.isFinite(value))
      throw new RangeError(`${key} must be finite.`);
  for (const count of [p.columns, p.rows])
    if (!Number.isInteger(count) || count < 1 || count > 64)
      throw new RangeError(
        "Rows and columns must be integers between 1 and 64.",
      );
  const px = (value: number) => toPixels(value, p.unit, p.dpi);
  const width = px(p.width),
    height = px(p.height),
    bleed = px(p.bleed);
  if (width <= 0 || height <= 0 || width > 32768 || height > 32768)
    throw new RangeError(
      "Canvas dimensions must be positive and at most 32768 px.",
    );
  const [top, right, bottom, left, gx, gy, step] = [
    p.marginTop,
    p.marginRight,
    p.marginBottom,
    p.marginLeft,
    p.gutterX,
    p.gutterY,
    p.baseline,
  ].map(px) as [number, number, number, number, number, number, number];
  if (
    [top, right, bottom, left, gx, gy, bleed].some((v) => v < 0) ||
    step <= 0 ||
    bleed > Math.min(width, height) / 2
  )
    throw new RangeError(
      "Margins, gutters and bleed cannot be negative; baseline must be positive and bleed bounded.",
    );
  const content = {
    x: left,
    y: top,
    width: width - left - right,
    height: height - top - bottom,
  };
  if (content.width <= 0 || content.height <= 0)
    throw new RangeError("Margins leave no content area.");
  const cols = p.mode === "manuscript" || p.mode === "baseline" ? 1 : p.columns;
  const rows = p.mode === "modular" ? p.rows : 1;
  const available = content.width - (cols - 1) * gx,
    rowHeight = (content.height - (rows - 1) * gy) / rows;
  if (available <= 0 || rowHeight <= 0)
    throw new RangeError("Gutters leave no space for cells.");
  if (
    p.mode === "baseline" &&
    (Math.floor(content.height / step) > 4096 || step > content.height)
  )
    throw new RangeError("Baseline must produce between 1 and 4096 lines.");
  const random = createRandom(p.seed),
    weights = Array.from({ length: cols }, () =>
      p.mode === "asymmetric" ? random.integer(1, 9) : 1,
    ),
    sum = weights.reduce((a, b) => a + b, 0);
  const rects: GridRect[] = [],
    lines: GridLine[] = [];
  let x = left;
  for (const weight of weights) {
    const w = (available * weight) / sum;
    for (let r = 0; r < rows; r++)
      if (p.mode !== "baseline")
        rects.push({
          x,
          y: top + r * (rowHeight + gy),
          width: w,
          height: rowHeight,
        });
    x += w + gx;
  }
  if (p.mode === "baseline")
    for (let n = 1; n * step <= content.height; n++)
      lines.push({
        x1: left,
        y1: top + n * step,
        x2: width - right,
        y2: top + n * step,
      });
  return {
    version: GRID_VERSION,
    unit: "px",
    width,
    height,
    bleed,
    content,
    rects,
    lines,
  };
}
export type GridUnit = "px" | "mm" | "in";
export function toPixels(value: number, unit: GridUnit, dpi: number): number {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(dpi) ||
    dpi <= 0 ||
    dpi > 2400
  )
    throw new RangeError(
      "Dimensions must be finite; DPI must be between 0 and 2400.",
    );
  if (!["px", "mm", "in"].includes(unit)) throw new RangeError("Unknown unit.");
  const result =
    unit === "px" ? value : unit === "in" ? value * dpi : (value * dpi) / 25.4;
  if (!Number.isFinite(result))
    throw new RangeError("Converted dimension must be finite.");
  return result;
}
