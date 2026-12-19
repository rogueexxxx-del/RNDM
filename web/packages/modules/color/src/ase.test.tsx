import { expect, it } from "vitest";
import { paletteAse } from "./ase";

it("encodes deterministic ungrouped RGB ASE v1 blocks", () => {
  const colors = ["#123456", "#fff"];
  const bytes = paletteAse(colors),
    again = paletteAse(colors);
  expect(bytes).toEqual(again);
  const v = new DataView(bytes.buffer);
  expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("ASEF");
  expect(v.getUint16(4, false)).toBe(1);
  expect(v.getUint16(6, false)).toBe(0);
  expect(v.getUint32(8, false)).toBe(2);
  let p = 12;
  for (let i = 0; i < 2; i++) {
    expect(v.getUint16(p, false)).toBe(1);
    const end = p + 6 + v.getUint32(p + 2, false);
    p += 6;
    const length = v.getUint16(p, false);
    p += 2;
    let name = "";
    for (let j = 0; j < length; j++, p += 2) {
      const c = v.getUint16(p, false);
      if (j === length - 1) expect(c).toBe(0);
      else name += String.fromCharCode(c);
    }
    expect(name).toMatch(/^Swatch [12] #[0-9A-F]{6}$/);
    expect(new TextDecoder().decode(bytes.slice(p, p + 4))).toBe("RGB ");
    p += 4;
    for (let c = 0; c < 3; c++, p += 4)
      expect(v.getFloat32(p, false)).toBeGreaterThanOrEqual(0);
    expect(v.getUint16(p, false)).toBe(2);
    p += 2;
    expect(p).toBe(end);
  }
  expect(p).toBe(bytes.length);
});
it("rejects invalid colors and bounded count violations", () => {
  for (const colors of [
    [],
    ["#000000"],
    ["invalid", "#FFFFFF"],
    Array.from({ length: 13 }, () => "#FFFFFF"),
  ])
    expect(() => paletteAse(colors)).toThrow();
});
