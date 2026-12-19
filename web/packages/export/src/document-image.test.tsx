import { describe, expect, it } from "vitest";
import { wrapDocumentText } from "./document-image";

describe("document text layout", () => {
  it("wraps on words and retains explicit paragraph breaks", () => {
    expect(
      wrapDocumentText("one two three\n\nfour", 7, (text) => text.length),
    ).toEqual(["one two", "three", "", "four"]);
  });
  it("splits long tokens without losing Unicode graphemes", () => {
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    const text = "e\u0301👩🏽‍🎨abcdef";
    const lines = wrapDocumentText(
      text,
      2,
      (value) => Array.from(segmenter.segment(value)).length,
    );
    expect(lines.join("")).toBe(text);
    for (const line of lines)
      expect(Array.from(segmenter.segment(line)).length).toBeLessThanOrEqual(2);
  });
  it("rejects invalid widths and a glyph that cannot fit", () => {
    for (const width of [0, -1, Number.NaN, Infinity])
      expect(() =>
        wrapDocumentText("text", width, (value) => value.length),
      ).toThrow("width");
    expect(() => wrapDocumentText("W", 1, () => 2)).toThrow("glyph");
  });
});
