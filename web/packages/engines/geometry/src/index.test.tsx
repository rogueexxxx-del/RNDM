import { describe, expect, it } from "vitest";
import { DEFAULT_GRID, GRID_MODES, resolveGrid, toPixels } from "./index";

describe("grid geometry", () => {
  it("rejects invalid finite values, DPI and impossible gutters", () => {
    for (const patch of [
      { dpi: 0 },
      { width: NaN },
      { height: Infinity },
      { width: 0 },
      { marginLeft: 900 },
      { gutterX: 900 },
      { columns: 1.5 },
      { baseline: 0 },
      { bleed: -1 },
    ])
      expect(() => resolveGrid({ ...DEFAULT_GRID, ...patch })).toThrow();
  });
  it.each([
    "columns",
    "modular",
    "baseline",
    "manuscript",
    "asymmetric",
  ] as const)("resolves real %s geometry inside trim", (mode) => {
    const grid = resolveGrid({ ...DEFAULT_GRID, mode });
    expect(GRID_MODES).toContain(mode);
    expect(grid.rects.length + grid.lines.length).toBeGreaterThan(0);
    for (const rect of grid.rects) {
      expect(rect.x).toBeGreaterThanOrEqual(grid.content.x);
      expect(rect.y).toBeGreaterThanOrEqual(grid.content.y);
      expect(rect.x + rect.width).toBeLessThanOrEqual(grid.width + 0.000001);
      expect(rect.y + rect.height).toBeLessThanOrEqual(grid.height + 0.000001);
      expect(rect.width).toBeGreaterThan(0);
    }
    if (mode === "modular") expect(grid.rects).toHaveLength(24);
    if (mode === "manuscript") expect(grid.rects).toHaveLength(1);
    if (mode === "baseline") expect(grid.lines.length).toBeGreaterThan(1);
  });
  it("respects exact margins and gutters", () => {
    const grid = resolveGrid(DEFAULT_GRID);
    expect(grid.content.x).toBe(40);
    const first = grid.rects[0],
      second = grid.rects[1];
    if (!first || !second) throw new Error("Missing columns");
    expect(second.x - first.x - first.width).toBeCloseTo(16);
  });
  it("reproduces asymmetric weighted widths with the same seed", () => {
    const input = { ...DEFAULT_GRID, mode: "asymmetric" as const };
    expect(resolveGrid(input)).toEqual(resolveGrid(input));
    expect(resolveGrid({ ...input, seed: "different" }).rects).not.toEqual(
      resolveGrid(input).rects,
    );
    expect(
      new Set(resolveGrid(input).rects.map((r) => r.width)).size,
    ).toBeGreaterThan(1);
  });
});
describe("physical units", () => {
  it("rejects zero DPI and overflowing physical conversions", () => {
    expect(() => toPixels(1, "px", 0)).toThrow();
    expect(() => toPixels(1e308, "in", 2400)).toThrow();
  });
  it("converts inches and millimetres using explicit DPI", () => {
    expect(toPixels(1, "in", 300)).toBe(300);
    expect(toPixels(25.4, "mm", 300)).toBe(300);
    expect(toPixels(12, "px", 300)).toBe(12);
  });
});
