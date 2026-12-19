import { expect, it } from "vitest";
import { generateBrief } from "./index";

const input = {
  seed: "legacy-fixture",
  mode: "realistic" as const,
  discipline: "branding" as const,
};
it("retains the original v2 seed replay", () => {
  expect(generateBrief(input, {}, "brief-v2")).toMatchSnapshot();
});
it("offers broader, internally related industry contexts", () => {
  const industries = new Set<string>();
  for (let i = 0; i < 128; i++) {
    const result = generateBrief({ ...input, seed: `context-${i}` });
    expect(result.ok).toBe(true);
    if (result.ok) industries.add(result.output.industry);
  }
  expect(industries.size).toBeGreaterThan(9);
  for (let i = 0; i < 12; i++) {
    const result = generateBrief(
      { ...input, seed: `food-${i}` },
      { industry: "Community food" },
    );
    expect(result.ok && result.output.background).toMatch(
      /food|pantry|produce|co-op/,
    );
  }
});
it("resolves known locked context fields and rejects contradictory curated industries", () => {
  const background =
    "A rehearsal cooperative is launching shared rooms for local musicians.";
  const inferred = generateBrief(input, { background });
  expect(inferred.ok && inferred.output.industry).toBe("Independent music");
  expect(
    generateBrief(input, { industry: "Community food", background }).ok,
  ).toBe(false);
});
it("does not interpret a negated full-color requirement as a conflict", () => {
  expect(
    generateBrief(input, {
      constraints: "No full color",
      palette: "monochrome",
    }).ok,
  ).toBe(true);
  expect(
    generateBrief(input, {
      constraints: "Full colour required",
      palette: "monochrome",
    }).ok,
  ).toBe(false);
});
