import {
  TONES,
  WORD_MODES,
  type WordInputs,
} from "../../../engines/language/src/index";

export * from "../../../engines/language/src/index";
export interface WordDocument extends WordSnapshot {
  kind: "word";
  inputs: WordInputs;
  words: string[];
  locks: Record<number, string>;
  history: WordSnapshot[];
}
export interface WordSnapshot {
  engineVersion?: "language-v1" | "language-v2";
  datasetVersion?: string;
  inputs: WordInputs;
  words: string[];
  locks: Record<number, string>;
}
export function parseWordDocument(value: unknown): WordDocument | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const snapshot = (x: unknown): x is WordSnapshot => {
    if (!x || typeof x !== "object") return false;
    const s = x as WordSnapshot;
    return (
      (s.engineVersion === undefined ||
        s.engineVersion === "language-v1" ||
        s.engineVersion === "language-v2") &&
      (s.datasetVersion === undefined ||
        s.datasetVersion ===
          ((s.engineVersion ?? "language-v1") === "language-v1"
            ? "original-en-v1"
            : "original-en-v2")) &&
      !!s.inputs &&
      typeof s.inputs.seed === "string" &&
      WORD_MODES.includes(s.inputs.mode) &&
      Number.isInteger(s.inputs.count) &&
      s.inputs.count >= 1 &&
      s.inputs.count <= 50 &&
      (s.inputs.language === undefined || s.inputs.language === "en") &&
      (s.inputs.tone === undefined || TONES.includes(s.inputs.tone)) &&
      (s.inputs.minLength === undefined ||
        (Number.isInteger(s.inputs.minLength) &&
          s.inputs.minLength >= 1 &&
          s.inputs.minLength <= 120)) &&
      (s.inputs.maxLength === undefined ||
        (Number.isInteger(s.inputs.maxLength) &&
          s.inputs.maxLength >= (s.inputs.minLength ?? 1) &&
          s.inputs.maxLength <= 120)) &&
      (s.inputs.syllables === undefined ||
        (Number.isInteger(s.inputs.syllables) &&
          s.inputs.syllables >= 1 &&
          s.inputs.syllables <= 30)) &&
      (s.inputs.include === undefined ||
        typeof s.inputs.include === "string") &&
      (s.inputs.exclude === undefined ||
        typeof s.inputs.exclude === "string") &&
      Array.isArray(s.words) &&
      s.words.length === s.inputs.count &&
      s.words.every((w) => typeof w === "string" && w.length <= 10000) &&
      !!s.locks &&
      typeof s.locks === "object" &&
      Object.entries(s.locks).every(
        ([i, w]) =>
          Number.isInteger(Number(i)) &&
          Number(i) >= 0 &&
          Number(i) < s.words.length &&
          typeof w === "string",
      )
    );
  };
  if (
    v.kind !== "word" ||
    !snapshot(v) ||
    !Array.isArray(v.history) ||
    v.history.length > 10000 ||
    !v.history.every(snapshot)
  )
    return null;
  try {
    return JSON.parse(JSON.stringify(v)) as WordDocument;
  } catch {
    return null;
  }
}
export function wordCsv(words: readonly string[]): string {
  return (
    "word\r\n" +
    words
      .map(
        (w) =>
          '"' +
          (/^[=+@\-\t\r]/.test(w) ? "'" : "") +
          w.replaceAll('"', '""') +
          '"',
      )
      .join("\r\n")
  );
}
export function downloadCreative(
  filename: string,
  content: string,
  mime: string,
): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  try {
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
