import { expect, it } from "vitest";
import { generateWords, TONES, WORD_MODES } from "./index";

it("retains the original v1 word stream", () => {
  expect(
    generateWords(
      { seed: "legacy-words", mode: "names", count: 6 },
      {},
      "language-v1",
    ),
  ).toMatchSnapshot();
});
it("adds vocabulary while retaining explicit English and tone bounds", () => {
  const result = generateWords({
    seed: "expanded",
    mode: "names",
    tone: "calm",
    include: "tide",
    count: 12,
  });
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.words).toHaveLength(12);
    expect(new Set(result.words).size).toBe(12);
  }
});
it("remains deterministic across every supported mode and tone", () => {
  for (const mode of WORD_MODES)
    for (const tone of TONES) {
      const input = { seed: "coverage", mode, tone, count: 8 };
      const result = generateWords(input);
      expect(result.ok).toBe(true);
      expect(result).toEqual(generateWords(input));
      if (result.ok)
        expect(new Set(result.words).size).toBe(result.words.length);
    }
});
