import { expect, it } from "vitest";
import { requireHex, rgbToHsl } from "../../../engines/color/src/index";
import { generatePalette } from "./index";

it("preserves the original v1 palette stream", () => {
  expect(
    generatePalette(
      { seed: "legacy-colors", harmony: "analogous", count: 5 },
      {},
      "color-hsl-v1",
    ),
  ).toMatchSnapshot();
});
it("anchors unlocked monochrome swatches to a chromatic lock", () => {
  const result = generatePalette(
    { seed: "locked-harmony", harmony: "mono", count: 5 },
    { 0: "#FF0000" },
  );
  expect(result.ok).toBe(true);
  if (result.ok)
    for (const color of result.colors) {
      const hsl = rgbToHsl(requireHex(color));
      expect(hsl.h).toBeCloseTo(0, 0);
    }
});
it("rejects contradictory chromatic locks, while accepting neutral locks", () => {
  const input = { seed: "locks", harmony: "mono" as const, count: 5 };
  expect(generatePalette(input, { 0: "#FF0000", 1: "#0000FF" }).ok).toBe(false);
  expect(generatePalette(input, { 0: "#000000", 1: "#FFFFFF" }).ok).toBe(true);
});
