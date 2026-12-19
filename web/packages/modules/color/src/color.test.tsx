import { expect, it } from "vitest";
import { extractPixels } from "./image";
import {
  generatePalette,
  paletteCss,
  paletteGpl,
  paletteSvg,
  parseColorDocument,
} from "./index";

it("extracts dominant opaque colors and rejects empty samples", () => {
  expect(
    extractPixels(
      new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255]),
      2,
    ),
  ).toEqual(["#FF0000", "#0000FF"]);
  expect(() => extractPixels(new Uint8ClampedArray([0, 0, 0, 0]), 2)).toThrow();
});
it("validates document lock consistency and exports real formats", () => {
  const s = {
    inputs: { seed: "x", harmony: "mono" as const, count: 2 },
    colors: ["#000000", "#FFFFFF"],
    locks: {},
  };
  expect(
    parseColorDocument({ ...s, kind: "color", history: [s] }),
  ).not.toBeNull();
  expect(
    parseColorDocument({
      ...s,
      kind: "color",
      history: [],
      locks: { 0: "#fff" },
    }),
  ).toBeNull();
  expect(paletteCss(s.colors)).toContain("--color-1: #000000");
  expect(paletteSvg(s.colors)).toContain('fill="#FFFFFF"');
  expect(paletteGpl(s.colors)).toContain("255 255 255");
});
it("replays versioned harmonies and preserves valid locks", () => {
  for (const harmony of [
    "analogous",
    "complementary",
    "triad",
    "mono",
  ] as const) {
    const inputs = { seed: "small-river", harmony, count: 5 };
    const a = generatePalette(inputs, { 1: "#abcdef" });
    expect(a).toEqual(generatePalette(inputs, { 1: "#abcdef" }));
    expect(a.ok && a.colors[1]).toBe("#ABCDEF");
  }
  expect(generatePalette({ seed: "x", harmony: "mono", count: 13 }).ok).toBe(
    false,
  );
  expect(
    generatePalette({ seed: "x", harmony: "mono", count: 5 }, { 0: "oops" }).ok,
  ).toBe(false);
  expect(
    generatePalette({ seed: "x", harmony: "mono", count: 2 }, { 3: "#fff" }).ok,
  ).toBe(false);
});
