import { expect, it } from "vitest";
import { generateWords, parseWordDocument } from "../../word/src/index";
import { parseBriefDocument } from "./document";
import { generateBrief, INDUSTRY_PROFILES } from "./index";

const inputs = {
  seed: "  exact seed  ",
  mode: "realistic" as const,
  discipline: "branding" as const,
};
it("preserves old payloads verbatim and rejects unsupported or mismatched replay metadata", () => {
  const result = generateBrief(inputs, {}, "brief-v2");
  if (!result.ok) throw Error(result.error);
  const snapshot = {
    inputs,
    output: { ...result.output, name: "Hand-edited saved output" },
    locks: { name: "Hand-edited saved output" },
  };
  const doc = { kind: "brief", ...snapshot, history: [snapshot] };
  expect(parseBriefDocument(doc)).toEqual(doc);
  expect(parseBriefDocument({ ...doc, engineVersion: "brief-v9" })).toBeNull();
  expect(
    parseBriefDocument({
      ...doc,
      datasetVersion: "brief-profiles-v3+original-en-v2",
    }),
  ).toBeNull();
  expect(
    parseBriefDocument({
      ...doc,
      history: [{ ...snapshot, engineVersion: "brief-v9" }],
    }),
  ).toBeNull();
  const wordInputs = { seed: "  manual  ", mode: "names" as const, count: 2 };
  const words = generateWords(wordInputs, {}, "language-v1");
  if (!words.ok) throw Error(words.error);
  const wordDoc = {
    kind: "word",
    inputs: wordInputs,
    words: words.words,
    locks: {},
    history: [],
  };
  expect(parseWordDocument(wordDoc)).toEqual(wordDoc);
  expect(
    parseWordDocument({ ...wordDoc, engineVersion: "language-v3" }),
  ).toBeNull();
  expect(
    parseWordDocument({
      ...wordDoc,
      engineVersion: "language-v2",
      datasetVersion: "original-en-v1",
    }),
  ).toBeNull();
});
it("infers every curated context field and keeps unrecognised user locks literal", () => {
  for (const profile of INDUSTRY_PROFILES)
    for (const field of [
      "background",
      "audience",
      "objective",
      "positioning",
    ] as const) {
      const result = generateBrief(inputs, { [field]: profile[field] });
      expect(result.ok && result.output.industry).toBe(profile.industry);
    }
  const custom = "  A very personal direction.\nKeep this punctuation!  ";
  const result = generateBrief(
    { ...inputs, mode: "custom", custom },
    { background: "My own background", industry: "My specialist field" },
  );
  expect(result.ok && result.output.concept).toBe(custom);
  expect(result.ok && result.output.background).toBe("My own background");
  expect(result.ok && result.output.industry).toBe("My specialist field");
});
it("distinguishes affirmative and negated full-colour requirements", () => {
  for (const constraints of [
    "No full color",
    "Avoid full-colour printing",
    "Full color not required",
    "Do not use full colour",
  ])
    expect(
      generateBrief(inputs, { constraints, palette: "monochrome" }).ok,
    ).toBe(true);
  for (const constraints of [
    "Full colour required",
    "Use full-color printing",
    "No gradients, but full color required",
  ])
    expect(
      generateBrief(inputs, { constraints, palette: "monochrome" }).ok,
    ).toBe(false);
});
