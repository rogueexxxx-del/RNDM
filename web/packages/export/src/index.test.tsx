import { describe, expect, it } from "vitest";
import {
  exportCsv,
  exportJson,
  exportMarkdown,
  exportText,
  parseProjectArchive,
} from "./index";

describe("format adapters", () => {
  it("exports UTF-8 text and Markdown without modifying content", () => {
    const text = "# Héllo\n**world**";
    expect(new TextDecoder().decode(exportText(text))).toBe(text);
    expect(exportMarkdown(text)).toEqual(exportText(text));
  });
  it("quotes CSV commas, quotes, line breaks and null", () => {
    expect(exportCsv([["a,b", 'a"b', "a\nb", null, 0, false]])).toBe(
      '"a,b","a""b","a\nb","","0","false"',
    );
    expect(exportCsv([[1], [2]])).toBe('"1"\r\n"2"');
  });
  it("exports formatted JSON", () => {
    expect(exportJson({ seed: 0 })).toBe('{\n  "seed": 0\n}');
  });
  it("rejects truncated archives", async () => {
    await expect(
      parseProjectArchive(new Uint8Array([80, 75, 3, 4])),
    ).rejects.toThrow(/limit/);
  });
});
