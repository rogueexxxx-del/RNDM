import { describe, expect, it } from "vitest";
import { countSyllables, generateWords, WORD_MODES } from "./index";

describe("language contract", () => {
  it("golden original English v1 output", () => {
    expect(
      generateWords(
        { seed: "gold", mode: "names", count: 3 },
        {},
        "language-v1",
      ),
    ).toMatchInlineSnapshot(`
  {
    "ok": true,
    "words": [
      "signal light",
      "flare craft",
      "pebble works",
    ],
  }
`);
  });
  it("repeats every mode with unique results", () => {
    for (const mode of WORD_MODES) {
      const inputs = { seed: "gold", mode, count: 6 };
      const a = generateWords(inputs);
      expect(a.ok).toBe(true);
      expect(a).toEqual(generateWords(inputs));
      if (a.ok) expect(new Set(a.words).size).toBe(6);
    }
  });
  it("keeps edited locks and rejects duplicate or out of range locks", () => {
    expect(
      generateWords(
        { seed: "a", mode: "names", count: 2 },
        { 0: "My own name" },
      ),
    ).toMatchObject({ ok: true, words: ["My own name", expect.any(String)] });
    expect(
      generateWords(
        { seed: "a", mode: "names", count: 2 },
        { 0: "same", 1: "same" },
      ).ok,
    ).toBe(false);
    expect(
      generateWords({ seed: "a", mode: "names", count: 1 }, { 2: "x" }).ok,
    ).toBe(false);
  });
  it("applies bounded length, inclusion, exclusion, tone and syllable filters", () => {
    const result = generateWords({
      seed: "x",
      mode: "compounds",
      count: 3,
      minLength: 5,
      maxLength: 15,
      include: "moss",
      exclude: "field,house",
      tone: "calm",
    });
    expect(result.ok).toBe(true);
    if (result.ok)
      for (const word of result.words) {
        expect(word).toContain("moss");
        expect(word).not.toMatch(/field|house/);
        expect(word.length).toBeLessThanOrEqual(15);
      }
    const syllables = generateWords({
      seed: "a",
      mode: "names",
      count: 3,
      syllables: 3,
    });
    expect(syllables.ok).toBe(true);
    if (syllables.ok)
      expect(syllables.words.map(countSyllables)).toEqual([3, 3, 3]);
  });
  it("returns explicit invalid and unsatisfiable errors", () => {
    for (const patch of [
      { count: 0 },
      { count: NaN },
      { language: "fr" },
      { minLength: 8, maxLength: 2 },
      { syllables: 0 },
    ])
      expect(
        generateWords({ seed: "x", mode: "names", count: 2, ...patch }).ok,
      ).toBe(false);
    expect(
      generateWords({ seed: "x", mode: "names", count: 3, include: "zzzz" }),
    ).toMatchObject({
      ok: false,
      error: expect.stringContaining("Unsatisfiable"),
    });
  });
});
