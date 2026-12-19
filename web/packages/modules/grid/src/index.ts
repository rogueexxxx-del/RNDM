import {
  DEFAULT_GRID,
  GRID_VERSION,
  type GridParams,
  type ResolvedGrid,
  resolveGrid,
} from "../../../engines/geometry/src/index";
import { createRandom } from "../../../engines/randomness/src/index";
export type GridLocks = Partial<Record<keyof GridParams, boolean>>;
export const GRID_RENDER_VERSION = "grid-render-v2";
export interface GridSnapshot {
  renderVersion?: typeof GRID_RENDER_VERSION | undefined;
  facingPages?: boolean;
  responsiveCss?: boolean;
  inputs: GridParams;
  locks: GridLocks;
  output: ResolvedGrid;
}
export interface GridDocument extends GridSnapshot {
  kind: "grid";
  version: typeof GRID_VERSION;
  seedLocked: boolean;
  history: GridSnapshot[];
}
export function createGridDocument(
  inputs: GridParams,
  locks: GridLocks,
): GridDocument {
  return {
    kind: "grid",
    version: GRID_VERSION,
    renderVersion: GRID_RENDER_VERSION,
    facingPages: false,
    responsiveCss: false,
    inputs: { ...inputs },
    locks: { ...locks },
    output: resolveGrid(inputs),
    seedLocked: false,
    history: [],
  };
}
export function parseGridDocument(value: unknown): GridDocument | null {
  try {
    const d = value as GridDocument;
    if (
      d?.kind !== "grid" ||
      d.version !== GRID_VERSION ||
      typeof d.seedLocked !== "boolean" ||
      !Array.isArray(d.history) ||
      d.history.length > 50
    )
      return null;
    for (const s of [d, ...d.history]) {
      if (
        (s.renderVersion !== undefined &&
          s.renderVersion !== GRID_RENDER_VERSION) ||
        (s.facingPages !== undefined && typeof s.facingPages !== "boolean") ||
        (s.responsiveCss !== undefined && typeof s.responsiveCss !== "boolean")
      )
        return null;
      if (
        !s.locks ||
        typeof s.locks !== "object" ||
        Array.isArray(s.locks) ||
        Object.entries(s.locks).some(
          ([k, v]) => !Object.hasOwn(DEFAULT_GRID, k) || typeof v !== "boolean",
        )
      )
        return null;
      if (JSON.stringify(resolveGrid(s.inputs)) !== JSON.stringify(s.output))
        return null;
    }
    return JSON.parse(JSON.stringify(d)) as GridDocument;
  } catch {
    return null;
  }
}
export function rouletteGrid(
  inputs: GridParams,
  locks: GridLocks,
  seed: string,
): GridParams {
  const random = createRandom(seed);
  for (let attempt = 0; attempt < 48; attempt++) {
    const candidate = { ...inputs, seed };
    const choices: Partial<GridParams> = {
      columns: random.integer(2, 8),
      rows: random.integer(2, 12),
      gutterX: random.integer(0, 24),
      gutterY: random.integer(0, 24),
      baseline: random.integer(8, 32),
    };
    for (const key of [
      "columns",
      "rows",
      "gutterX",
      "gutterY",
      "baseline",
    ] as const)
      if (!locks[key]) candidate[key] = choices[key] ?? inputs[key];
    try {
      resolveGrid(candidate);
      return candidate;
    } catch {
      /* bounded rejection sampling */
    }
  }
  throw new RangeError(
    "No valid layout found with these locks. Reduce gutters or unlock rows and columns.",
  );
}
export function gridSvg(
  g: ResolvedGrid,
  showGrid = true,
  facingPages = false,
): string {
  const b = g.bleed;
  const width = g.width * (facingPages ? 2 : 1) + 2 * b;
  const marks = `<rect width="${g.width}" height="${g.height}" fill="none" stroke="#c00000" stroke-width="1"/><rect x="${g.content.x}" y="${g.content.y}" width="${g.content.width}" height="${g.content.height}" fill="none" stroke="#008000" stroke-width="1"/>${showGrid ? g.rects.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="#000080" fill-opacity="0.08" stroke="#000080" stroke-width="1"/>`).join("") + g.lines.map((l) => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#000080" stroke-width="1"/>`).join("") : ""}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${g.height + 2 * b}" viewBox="${-b} ${-b} ${width} ${g.height + 2 * b}"><title>${facingPages ? "Facing-page grid overlay in pixels" : "Grid overlay in pixels"}</title><rect x="${-b}" y="${-b}" width="${width}" height="${g.height + 2 * b}" fill="white"/>${facingPages ? `<g data-page="left" transform="translate(${g.width} 0) scale(-1 1)">${marks}</g><g data-page="right" transform="translate(${g.width} 0)">${marks}</g>` : marks}</svg>`;
}
export function gridCss(d: GridSnapshot): string {
  const g = d.output,
    p = d.inputs,
    cols = p.mode === "manuscript" || p.mode === "baseline" ? 1 : p.columns;
  const widths =
    g.rects
      .filter((r) => r.y === g.content.y)
      .map((r) => `${r.width}px`)
      .join(" ") || "1fr";
  const step =
    p.baseline * (p.unit === "px" ? 1 : p.unit === "in" ? p.dpi : p.dpi / 25.4);
  const gx =
      p.gutterX *
      (p.unit === "px" ? 1 : p.unit === "in" ? p.dpi : p.dpi / 25.4),
    left = g.content.x,
    right = g.width - g.content.x - g.content.width;
  const tracks = widths
    .split(" ")
    .map((value) => `${parseFloat(value)}fr`)
    .join(" ");
  let css = `/* ${GRID_VERSION}; fixed resolved pixel layout; ${p.mode}; bleed ${g.bleed}px */\n.grid { box-sizing: border-box; display: grid; width: ${g.width}px; height: ${g.height}px; padding: ${g.content.y}px ${right}px ${g.height - g.content.y - g.content.height}px ${left}px; grid-template-columns: ${cols === 1 ? "1fr" : widths}; grid-template-rows: repeat(${p.mode === "modular" ? p.rows : 1}, minmax(0, 1fr)); column-gap: ${gx}px; row-gap: ${p.gutterY * (p.unit === "px" ? 1 : p.unit === "in" ? p.dpi : p.dpi / 25.4)}px; }\n${p.mode === "baseline" ? `/* Baseline overlay */\n.grid { background-image: repeating-linear-gradient(to bottom, transparent 0, transparent ${step - 1}px, #000080 ${step}px); background-origin: content-box; background-clip: content-box; }` : ""}`;
  if (d.responsiveCss)
    css += `\n/* Responsive variant fills its container, with proportional horizontal margins/gutters. */\n.grid { width: 100%; max-width: 100%; height: auto; min-height: ${g.height}px; padding-left: ${(left / g.width) * 100}%; padding-right: ${(right / g.width) * 100}%; column-gap: ${(gx / g.width) * 100}%; grid-template-columns: ${cols === 1 ? "1fr" : tracks}; }\n.grid > * { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }\n`;
  if (d.facingPages) {
    const reverse = (cols === 1 ? "1fr" : d.responsiveCss ? tracks : widths)
      .split(" ")
      .reverse()
      .join(" ");
    css += `\n/* Facing pages: wrap two .grid elements in .spread; left margin is inner, right margin is outer. */\n.spread { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: ${g.width * 2}px; ${d.responsiveCss ? "max-width: 100%;" : ""} }\n.spread > .grid:first-child { padding-left: ${d.responsiveCss ? `${(right / g.width) * 100}%` : `${right}px`}; padding-right: ${d.responsiveCss ? `${(left / g.width) * 100}%` : `${left}px`}; grid-template-columns: ${reverse}; }\n`;
  }
  if (d.responsiveCss)
    css +=
      "\n@media (max-width: 480px) { .spread { grid-template-columns: 1fr; } .grid, .spread > .grid:first-child { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; height: auto; min-height: 0; } }\n";
  return css;
}
