import { expect, it } from "vitest";
import { parseBriefDocument } from "../../brief/src/document";
import {
  BRIEF_FIELDS,
  BRIEF_MODES,
  generateBrief,
} from "../../brief/src/index";
import { generateWords, parseWordDocument, wordCsv } from "./index";

it("rejects invalid filters and cyclic unknown payloads without throwing", () => {
  const inputs = { seed: "x", mode: "names" as const, count: 2 };
  const r = generateWords(inputs);
  if (!r.ok) throw Error("fixture");
  const doc = { kind: "word", inputs, words: r.words, locks: {}, history: [] };
  expect(parseWordDocument(doc)).toEqual(doc);
  expect(
    parseWordDocument({ ...doc, inputs: { ...inputs, minLength: -5 } }),
  ).toBeNull();
  const cyclic = { ...doc, extra: null as unknown };
  cyclic.extra = cyclic;
  expect(parseWordDocument(cyclic)).toBeNull();
});
it("brief roundtrips every mode and locks every individual field", () => {
  for (const mode of BRIEF_MODES) {
    const inputs = { seed: "x", mode, discipline: "poster" as const };
    const r = generateBrief(inputs);
    if (!r.ok) throw Error("fixture");
    const doc = {
      kind: "brief",
      inputs,
      output: r.output,
      locks: {},
      history: [],
    };
    expect(parseBriefDocument(doc)).toEqual(doc);
    for (const field of BRIEF_FIELDS) {
      const next = generateBrief(
        { ...inputs, seed: "y" },
        { [field]: r.output[field] },
      );
      expect(next.ok && next.output[field]).toBe(r.output[field]);
    }
  }
});
it("CSV escapes user edits and neutralizes spreadsheet formulas", () => {
  expect(wordCsv(['hello,"friend"', "=SUM(1,2)"])).toBe(
    'word\r\n"hello,""friend"""\r\n"\'=SUM(1,2)"',
  );
});
