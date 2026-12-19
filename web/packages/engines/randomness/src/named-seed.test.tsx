import { describe, expect, it, vi } from "vitest";
import { createRandom } from "./index";
import { createNamedSeed } from "./named-seed";

describe("readable seed names", () => {
  it("uses names without numeric identifiers and feeds the existing deterministic engine", () => {
    const seed = createNamedSeed();
    expect(seed).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+(?: [A-Z]+)?$/);
    const a = createRandom(seed),
      b = createRandom(seed);
    expect([a.uint32(), a.uint32()]).toEqual([b.uint32(), b.uint32()]);
  });
  it("keeps names distinct across a session", () => {
    const names = Array.from({ length: 500 }, () => createNamedSeed());
    expect(new Set(names).size).toBe(names.length);
  });
  it("avoids supplied history and terminates under repeated entropy collisions", () => {
    const entropy = vi
      .spyOn(crypto, "getRandomValues")
      .mockReturnValue(new Uint32Array(3));
    try {
      const first = createNamedSeed(["Amber Finch Grove"]);
      const next = createNamedSeed([first, "Amber Finch Grove"]);
      expect(first).not.toBe("Amber Finch Grove");
      expect(next).not.toBe(first);
      expect(next).not.toMatch(/\d/);
    } finally {
      entropy.mockRestore();
    }
  });
  it("bounds scanned history even when entries repeat", () => {
    expect(() =>
      createNamedSeed(Array.from({ length: 10001 }, () => "same")),
    ).toThrow("history limit");
  });
});
