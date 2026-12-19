import { describe, expect, it } from "vitest";
import {
  createTypeDocument,
  pairType,
  parseTypeDocument,
  typeCss,
  typeSvg,
} from "./index";

describe("TYPE documents", () => {
  it("exports selected role sizing consistently", () => {
    const d = createTypeDocument();
    const heading = typeSvg(d);
    d.role = "technical";
    expect(typeSvg(d)).not.toEqual(heading);
  });
  it("replays seeded pairs and preserves locked families", () => {
    const d = createTypeDocument();
    d.seed = "replay";
    expect(pairType(d)).toEqual(pairType(d));
    d.locks.heading = true;
    expect(pairType(d).heading).toEqual(d.heading);
  });
  it("validates reopened documents and rejects injection while escaping specimen text", () => {
    const d = createTypeDocument();
    d.text = '<script>&"';
    expect(parseTypeDocument(d)).toEqual(d);
    expect(typeSvg(d)).toContain("&lt;script&gt;&amp;");
    expect(parseTypeDocument({ ...d, size: NaN })).toBeNull();
    expect(typeCss(d)).toContain("font-family:");
  });
});
