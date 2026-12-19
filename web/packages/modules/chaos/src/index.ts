export const CHAOS_VERSION = "chaos-v1" as const;
export const CHAOS_MODES = ["perturb", "branch", "morph", "reset"] as const;
export type ChaosMode = (typeof CHAOS_MODES)[number];

import { createRandom } from "../../../engines/randomness/src/index";
export interface ChaosParams {
  mode: ChaosMode;
  seed: string;
  mutationRate: number;
  chaosFactor: number;
  preserveBest: boolean;
}
export const DEFAULT_CHAOS: ChaosParams = {
  mode: "perturb",
  seed: "chaos",
  mutationRate: 0.1,
  chaosFactor: 0.5,
  preserveBest: false,
};
export type ChaosLocks = Partial<
  Record<Exclude<keyof ChaosParams, "seed">, boolean>
>;
export interface ChaosSnapshot {
  version: typeof CHAOS_VERSION;
  inputs: ChaosParams;
  locks: ChaosLocks;
  seedLocked?: boolean;
}
export interface ChaosDocument extends ChaosSnapshot {
  kind: "chaos";
  history: ChaosSnapshot[];
}
export const CHAOS_EFFECTS = ["shift", "scale", "rotate", "color"] as const;
export interface ChaosEffect {
  kind: (typeof CHAOS_EFFECTS)[number];
  amount: number;
  enabled: boolean;
}
export function createChaosDocument(
  inputs: ChaosParams = DEFAULT_CHAOS,
  locks: ChaosLocks = {},
): ChaosDocument {
  return {
    kind: "chaos",
    version: CHAOS_VERSION,
    inputs: { ...inputs },
    locks,
    history: [],
  };
}
export function chaosSvg(doc: ChaosSnapshot): string {
  const { inputs: { mode } } = doc;
  let mutations: string[] = [];
  switch (mode) {
    case "perturb":
      mutations = ["small random shift", "scale variation", "color jitter"];
      break;
    case "branch":
      mutations = ["branch A", "branch B", "merge branches"];
      break;
    case "morph":
      mutations = ["gradient morph", "shape transition", "attribute blend"];
      break;
    case "reset":
      mutations = ["full reset", "clean slate", "start anew"];
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="#101080"/><text x="320" y="240" text-anchor="middle" fill="#ffffff" font-family="Arial" font-size="20">CHAOS: ${mode}</text><text x="320" y="260" text-anchor="middle" fill="#ffffff" font-family="Arial" font-size="14">Mutations: ${mutations.join(", ")}</text></svg>`;
}
export function generateChaos(
  doc: ChaosDocument,
  freshSeed: string,
): ChaosDocument {
  if (doc.history.length >= 50)
    throw new Error(
      "History is full. Save or export; existing snapshots were kept.",
    );
  const r = createRandom(freshSeed);
  const candidate: ChaosParams = {
    mode: CHAOS_MODES[r.integer(0, CHAOS_MODES.length - 1)]!,
    seed: freshSeed,
    mutationRate: round(r.float() * 1.0),
    chaosFactor: round(r.float() * 1.0),
    preserveBest: r.boolean(),
  };
  for (const key of Object.keys(doc.locks) as (keyof ChaosLocks)[])
    if (doc.locks[key]) Object.assign(candidate, { [key]: doc.inputs[key] });
  return {
    ...createChaosDocument(candidate),
    seedLocked: doc.seedLocked,
    history: [...doc.history],
  } as ChaosDocument;
}
function round(n: number) {
  return Math.round(n * 1000) / 1000;
}
