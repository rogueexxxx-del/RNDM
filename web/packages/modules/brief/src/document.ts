import {
  BRIEF_FIELDS,
  BRIEF_MODES,
  type BriefField,
  type BriefInputs,
  type BriefOutput,
  DISCIPLINES,
} from "./index";
export interface BriefSnapshot {
  engineVersion?: "brief-v2" | "brief-v3";
  datasetVersion?: string;
  inputs: BriefInputs;
  output: BriefOutput;
  locks: Partial<BriefOutput>;
}
export interface BriefDocument extends BriefSnapshot {
  kind: "brief";
  history: BriefSnapshot[];
}
export function parseBriefDocument(value: unknown): BriefDocument | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const snapshot = (x: unknown): x is BriefSnapshot => {
    if (!x || typeof x !== "object") return false;
    const s = x as BriefSnapshot;
    return (
      (s.engineVersion === undefined ||
        s.engineVersion === "brief-v2" ||
        s.engineVersion === "brief-v3") &&
      (s.datasetVersion === undefined ||
        s.datasetVersion ===
          ((s.engineVersion ?? "brief-v2") === "brief-v2"
            ? "brief-prompts-v2+original-en-v1"
            : "brief-profiles-v3+original-en-v2")) &&
      !!s.inputs &&
      typeof s.inputs.seed === "string" &&
      BRIEF_MODES.includes(s.inputs.mode) &&
      DISCIPLINES.includes(s.inputs.discipline) &&
      (s.inputs.custom === undefined || typeof s.inputs.custom === "string") &&
      !!s.output &&
      BRIEF_FIELDS.every(
        (f) => typeof s.output[f] === "string" && s.output[f].length <= 10000,
      ) &&
      !!s.locks &&
      typeof s.locks === "object" &&
      Object.entries(s.locks).every(
        ([f, v]) =>
          BRIEF_FIELDS.includes(f as BriefField) &&
          typeof v === "string" &&
          v.length <= 10000,
      )
    );
  };
  if (
    v.kind !== "brief" ||
    !snapshot(v) ||
    !Array.isArray(v.history) ||
    v.history.length > 10000 ||
    !v.history.every(snapshot)
  )
    return null;
  try {
    return JSON.parse(JSON.stringify(v)) as BriefDocument;
  } catch {
    return null;
  }
}
