import { expect, it } from "vitest";
import { inspectFont } from "./font";

it("reads real sfnt fvar axes with bounds checks", () => {
  const b = new ArrayBuffer(80),
    v = new DataView(b);
  v.setUint32(0, 0x10000);
  v.setUint16(4, 1);
  [..."fvar"].forEach((s, i) => {
    v.setUint8(12 + i, s.charCodeAt(0));
  });
  v.setUint32(20, 28);
  v.setUint32(24, 36);
  v.setUint16(28, 1);
  v.setUint16(32, 16);
  v.setUint16(36, 1);
  v.setUint16(38, 20);
  [..."wght"].forEach((s, i) => {
    v.setUint8(44 + i, s.charCodeAt(0));
  });
  v.setInt32(48, 100 * 65536);
  v.setInt32(52, 400 * 65536);
  v.setInt32(56, 900 * 65536);
  expect(inspectFont(b, "test.ttf").axes).toEqual([
    { tag: "wght", min: 100, default: 400, max: 900 },
  ]);
  v.setUint32(20, 1000);
  expect(() => inspectFont(b, "test.ttf")).toThrow();
});
it("rejects unknown magic and bounds compressed introspection honestly", () => {
  expect(() => inspectFont(new ArrayBuffer(20), "x.ttf")).toThrow();
  const b = new ArrayBuffer(48);
  new DataView(b).setUint32(0, 0x774f4632);
  expect(inspectFont(b, "x.woff2").notice).toContain("compressed");
});
