import { createRandom, deriveSeed } from "../../randomness/src/index";
export const LANGUAGE_VERSION = "language-v1";
export const DATASET_VERSION = "original-en-v1";
export const WORD_MODES = [
  "names",
  "compounds",
  "invented",
  "abbreviations",
  "concepts",
  "contradictions",
  "titles",
  "headlines",
  "associations",
] as const;
export type WordMode = (typeof WORD_MODES)[number];
export const TONES = ["any", "calm", "bold", "playful"] as const;
export interface WordInputs {
  seed: string;
  mode: WordMode;
  count: number;
  language?: string;
  minLength?: number;
  maxLength?: number;
  syllables?: number;
  include?: string;
  exclude?: string;
  tone?: (typeof TONES)[number];
}
export type WordResult =
  | { ok: true; words: string[] }
  | { ok: false; error: string };
// Original hand-selected English seed vocabulary; no external corpus or language claim.
const roots = [
  ["moss", "calm"],
  ["river", "calm"],
  ["cedar", "calm"],
  ["lumen", "calm"],
  ["harbor", "calm"],
  ["meadow", "calm"],
  ["linen", "calm"],
  ["quiet", "calm"],
  ["stone", "bold"],
  ["forge", "bold"],
  ["flare", "bold"],
  ["volt", "bold"],
  ["iron", "bold"],
  ["stride", "bold"],
  ["signal", "bold"],
  ["summit", "bold"],
  ["pebble", "playful"],
  ["pocket", "playful"],
  ["bubble", "playful"],
  ["wiggle", "playful"],
  ["spark", "playful"],
  ["kite", "playful"],
  ["pickle", "playful"],
  ["tumble", "playful"],
] as const;
const suffixes = [
  "works",
  "field",
  "house",
  "room",
  "line",
  "mark",
  "craft",
  "light",
];
export function countSyllables(text: string): number {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean)
    .reduce(
      (n, w) =>
        n + Math.max(1, (w.replace(/e$/, "").match(/[aeiouy]+/g) || []).length),
      0,
    );
}
export function generateWords(
  input: WordInputs,
  locked: Readonly<Record<number, string>> = {},
): WordResult {
  if (
    !input ||
    typeof input.seed !== "string" ||
    !WORD_MODES.includes(input.mode) ||
    !Number.isInteger(input.count) ||
    input.count < 1 ||
    input.count > 50 ||
    (input.language !== undefined && input.language !== "en") ||
    (input.tone !== undefined && !TONES.includes(input.tone)) ||
    (input.include !== undefined && typeof input.include !== "string") ||
    (input.exclude !== undefined && typeof input.exclude !== "string") ||
    !locked ||
    typeof locked !== "object"
  )
    return {
      ok: false,
      error: "Invalid inputs. Only English is supported; count must be 1–50.",
    };
  const min = input.minLength ?? 1,
    max = input.maxLength ?? 80;
  if (
    !Number.isInteger(min) ||
    !Number.isInteger(max) ||
    min < 1 ||
    max < min ||
    max > 120 ||
    (input.syllables !== undefined &&
      (!Number.isInteger(input.syllables) ||
        input.syllables < 1 ||
        input.syllables > 30))
  )
    return { ok: false, error: "Invalid length or syllable bounds." };
  const pool: string[] = [];
  for (const [root, tone] of roots) {
    if (input.tone && input.tone !== "any" && tone !== input.tone) continue;
    for (const suffix of suffixes) {
      switch (input.mode) {
        case "names":
          pool.push(`${root} ${suffix}`);
          break;
        case "compounds":
          pool.push(root + suffix);
          break;
        case "invented":
          pool.push(
            root.replace(/[aeiou]+$/, "") +
              ({
                works: "ora",
                field: "ivo",
                house: "ella",
                room: "uno",
                line: "ari",
                mark: "elo",
                craft: "ava",
                light: "umi",
              }[suffix] ?? "a"),
          );
          break;
        case "abbreviations":
          pool.push(`${(root[0] ?? "") + suffix[0]}C`);
          break;
        case "concepts":
          pool.push(`${root} as a shared ${suffix}`);
          break;
        case "contradictions":
          pool.push(`silent ${root}, restless ${suffix}`);
          break;
        case "titles":
          pool.push(`The ${root} ${suffix}`);
          break;
        case "headlines":
          pool.push(`Make space for ${root} ${suffix}`);
          break;
        case "associations":
          pool.push(`${root} → ${suffix} → discovery`);
          break;
      }
    }
  }
  const valid = (s: string) =>
    s.length >= min &&
    s.length <= max &&
    (!input.syllables || countSyllables(s) === input.syllables) &&
    (!input.include || s.toLowerCase().includes(input.include.toLowerCase())) &&
    !input.exclude
      ?.split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean)
      .some((x) => s.toLowerCase().includes(x));
  const words = Array<string>(input.count).fill("");
  const used = new Set<string>();
  for (const [key, value] of Object.entries(locked)) {
    const i = Number(key);
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= input.count ||
      typeof value !== "string" ||
      !valid(value) ||
      used.has(value.toLowerCase())
    )
      return {
        ok: false,
        error:
          "Unsatisfiable: locked words conflict with filters, count or uniqueness.",
      };
    words[i] = value;
    used.add(value.toLowerCase());
  }
  const candidates = [...new Set(pool)].filter(valid);
  const rng = createRandom(deriveSeed(input.seed, input.mode));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = rng.integer(0, i);
    const left = candidates[i],
      right = candidates[j];
    if (left === undefined || right === undefined)
      throw new Error("Invalid shuffle index");
    [candidates[i], candidates[j]] = [right, left];
  }
  for (let i = 0; i < words.length; i++) {
    if (words[i]) continue;
    const next = candidates.find((s) => !used.has(s.toLowerCase()));
    if (!next)
      return {
        ok: false,
        error:
          "Unsatisfiable: the bounded English dataset has too few matching unique results.",
      };
    words[i] = next;
    used.add(next.toLowerCase());
  }
  return { ok: true, words };
}
