import { describe, expect, it } from "vitest";
import { createRandom, deriveSeed, hashSeed, stableKeys } from "./index";

describe("randomness v1", () => {
  it("matches independently calculated UTF-16LE FNV-1a / xorshift32 vectors", () => {
    expect(hashSeed("hello")).toBe(2156853350);
    const rng = createRandom("hello");
    expect(Array.from({ length: 5 }, () => rng.uint32())).toEqual([
      2948653895, 3332573427, 1343905421, 1656069736, 4268108884,
    ]);
  });
  it("rejects high samples rather than applying biased modulo", () => {
    const rng = createRandom("hello");
    // First two golden uint32 values exceed the rejection threshold.
    expect(rng.integer(0, 2147483647)).toBe(1343905420);
    expect(rng.uint32()).toBe(1656069736);
    expect(createRandom("hello").integer(0, 4294967294)).toBe(2948653894);
  });
  it("repeats floats and inclusive integers", () => {
    const a = createRandom(123),
      b = createRandom(123);
    for (let i = 0; i < 1000; i++) {
      const x = a.float();
      expect(x).toBe(b.float());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      const n = a.integer(-2, 2);
      expect(n).toBe(b.integer(-2, 2));
      expect(n).toBeGreaterThanOrEqual(-2);
      expect(n).toBeLessThanOrEqual(2);
    }
    expect(a.integer(7, 7)).toBe(7);
  });
  it("rejects invalid seeds and ranges", () => {
    for (const seed of [NaN, Infinity, -Infinity, null]) {
      expect(() => createRandom(seed as number)).toThrow();
    }
    for (const [min, max] of [
      [2, 1],
      [0.1, 2],
      [0, Infinity],
      [0, 0xffffffff],
      [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
    ] as const) {
      expect(() => createRandom(1).integer(min, max)).toThrow();
    }
  });
  it("frames seeds unambiguously and sorts keys by code unit", () => {
    expect(deriveSeed("a:b", "c")).not.toBe(deriveSeed("a", "b:c"));
    expect(deriveSeed(1, "x")).not.toBe(deriveSeed("1", "x"));
    expect(deriveSeed(-0, "x")).not.toBe(deriveSeed(0, "x"));
    expect(stableKeys({ z: 0, A: 0, a: 0 })).toEqual(["A", "a", "z"]);
  });
});
