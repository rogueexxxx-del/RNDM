import { describe, expect, it } from "vitest";
import { generateWords } from "./index";

describe("language", () => {
  it("repeats a unique English list", () => {
    const a = generateWords({ seed: "gold", mode: "names", count: 6 });
    expect(a.ok).toBe(true);
    expect(a).toEqual(generateWords({ seed: "gold", mode: "names", count: 6 }));
    if (a.ok) expect(new Set(a.words).size).toBe(6);
  });
});
