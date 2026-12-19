import { describe, expect, it } from "vitest";
import { selectFields } from "./index";

describe("finite constraints", () => {
  it("is repeatable, canonical and independent of other fields and locks", () => {
    const a = selectFields({
      seed: "s",
      domains: { b: [1, 2, 3], a: ["x", "y"] },
    });
    expect(a).toEqual(
      selectFields({ seed: "s", domains: { a: ["x", "y"], b: [1, 2, 3] } }),
    );
    const b = selectFields({ seed: "s", domains: { b: [1, 2, 3] } });
    if (a.ok && b.ok) expect(a.value.b).toBe(b.value.b);
    else throw new Error("Expected selection");
    expect(Object.keys(a.value)).toEqual(["a", "b"]);
  });
  it("preserves every falsy lock including undefined by own-key presence", () => {
    const domains = {
      a: [0, 1],
      b: [false, true],
      c: ["", "x"],
      d: [null, 1],
      e: [undefined, 1],
    };
    const locks = { a: 0, b: false, c: "", d: null, e: undefined };
    const result = selectFields({ seed: 1, domains, locks });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toEqual(locks);
  });
  it("returns proven failures for empty domains and invalid locks", () => {
    expect(selectFields({ seed: 1, domains: { a: [] } })).toMatchObject({
      ok: false,
      reason: "empty-domain",
      attempts: 0,
    });
    expect(
      selectFields({ seed: 1, domains: { a: [1] }, locks: { a: 2 } }),
    ).toMatchObject({ ok: false, reason: "invalid-lock", attempts: 0 });
    expect(
      selectFields({
        seed: 1,
        domains: { a: [1] },
        locks: { a: 1 },
        compatible: () => false,
      }),
    ).toMatchObject({ ok: false, reason: "incompatible-locks", attempts: 1 });
  });
  it("bounds predicate calls and distinguishes exhaustion from proof", () => {
    let calls = 0;
    const result = selectFields({
      seed: 1,
      domains: { a: [1, 2] },
      maxAttempts: 7,
      compatible: () => {
        calls++;
        return false;
      },
    });
    expect(calls).toBe(7);
    expect(result).toEqual({ ok: false, reason: "attempt-limit", attempts: 7 });
    expect(() =>
      selectFields({ seed: 1, domains: {}, maxAttempts: 0 }),
    ).toThrow();
  });
  it("finds a compatible candidate without mutating inputs", () => {
    const domains = Object.freeze({
      a: Object.freeze([1, 2]),
      b: Object.freeze([1, 2]),
    });
    const result = selectFields({
      seed: "s",
      domains,
      compatible: (v) => v.a !== v.b,
      maxAttempts: 100,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.a).not.toBe(result.value.b);
  });
});
