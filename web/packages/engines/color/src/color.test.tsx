import { describe, expect, it } from "vitest";
import {
  classifyContrast,
  contrastRatio,
  hslToRgb,
  oklchToRgb,
  parseHex,
  requireHex,
  rgbToHsl,
  rgbToOklch,
  toHex,
} from "./index";

describe("sRGB math", () => {
  it("roundtrips OKLCH and bounds gamut mapping", () => {
    for (const hex of [
      "#000000",
      "#FFFFFF",
      "#808080",
      "#FF0000",
      "#00FF00",
      "#0000FF",
      "#1F7FEA",
    ])
      expect(toHex(oklchToRgb(rgbToOklch(requireHex(hex))))).toBe(hex);
    const mapped = oklchToRgb({ l: 0.6, c: 2, h: 40 });
    expect(mapped.gamutMapped).toBe(true);
    expect(
      Object.values(mapped)
        .filter((v) => typeof v === "number")
        .every(Number.isFinite),
    ).toBe(true);
    expect(() => oklchToRgb({ l: NaN, c: 1, h: 0 })).toThrow();
    expect(contrastRatio(requireHex("#777"), requireHex("#fff"))).toBeCloseTo(
      4.478,
      2,
    );
  });
  it("parses strict opaque hex and measures WCAG black/white", () => {
    expect(parseHex("#abc")).toEqual({ r: 170, g: 187, b: 204 });
    expect(parseHex("#abcdef00")).toBeNull();
    expect(parseHex("wat")).toBeNull();
    expect(contrastRatio(requireHex("#000"), requireHex("#fff"))).toBe(21);
    expect(classifyContrast(7)).toEqual({
      aaNormal: true,
      aaaNormal: true,
      aaLarge: true,
      aaaLarge: true,
    });
    expect(toHex(hslToRgb(rgbToHsl({ r: 31, g: 127, b: 234 })))).toBe(
      "#1F7FEA",
    );
  });
});
