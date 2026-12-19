export const FRAME_VERSION = "frame-v1" as const;
export const FRAME_MODES = ["import", "sequence", "grid", "mosaic"] as const;
export type FrameMode = (typeof FRAME_MODES)[number];

import { createRandom } from "../../../engines/randomness/src/index";
export interface FrameParams {
  mode: FrameMode;
  seed: string;
  count: number;
  scale: number;
  rotation: number;
  mirror: boolean;
}
export const DEFAULT_FRAME: FrameParams = {
  mode: "import",
  seed: "frame",
  count: 1,
  scale: 1,
  rotation: 0,
  mirror: false,
};
export type FrameLocks = Partial<
  Record<Exclude<keyof FrameParams, "seed">, boolean>
>;
export interface FrameSnapshot {
  version: typeof FRAME_VERSION;
  inputs: FrameParams;
  locks: FrameLocks;
  seedLocked?: boolean;
}
export interface FrameDocument extends FrameSnapshot {
  kind: "frame";
  history: FrameSnapshot[];
}
export const FRAME_EFFECTS = [
  "rotate",
  "scale",
  "translateX",
  "translateY",
  "mirror",
] as const;
export interface FrameEffect {
  kind: (typeof FRAME_EFFECTS)[number];
  amount: number;
  enabled: boolean;
}
export function createFrameDocument(
  inputs: FrameParams = DEFAULT_FRAME,
  locks: FrameLocks = {},
): FrameDocument {
  return {
    kind: "frame",
    version: FRAME_VERSION,
    inputs: { ...inputs },
    locks,
    history: [],
  };
}
export function frameSvg(doc: FrameSnapshot): string {
  const { inputs: { mode, count, scale, mirror } } = doc;
  let paths: string[] = [];
  switch (mode) {
    case "import":
      paths = ["import placeholder"];
      break;
    case "sequence": {
      const tau = Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const t = (i / Math.max(1, count - 1)) * tau;
        paths.push(
          `M 320 320 L ${320 + Math.cos(t) * 200 * scale} ${320 + Math.sin(t) * 200 * scale}`,
        );
      }
      break;
    }
    case "grid": {
      const step = 80 * scale;
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 4; y++)
          paths.push(
            `M ${320 + x * step} ${320 + y * step} h ${step} v ${step} z`,
          );
      break;
    }
    case "mosaic": {
      const cell = 64 * scale;
      for (let i = 0; i < count && i < 16; i++) {
        const x = (i % 4) * cell;
        const y = Math.floor(i / 4) * cell;
        paths.push(`M ${320 + x} ${320 + y} h ${cell} v ${cell} z`);
      }
      break;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="#ffffff"/><g stroke="#101080" stroke-width="${mirror ? 2 : 1}" stroke-linejoin="round">${paths.join("")}</g></svg>`;
}
export function generateFrame(
  doc: FrameDocument,
  freshSeed: string,
): FrameDocument {
  if (doc.history.length >= 50)
    throw new Error(
      "History is full. Save or export; existing snapshots were kept.",
    );
  const r = createRandom(freshSeed);
  const candidate: FrameParams = {
    mode: FRAME_MODES[r.integer(0, FRAME_MODES.length - 1)]!,
    seed: freshSeed,
    count: r.integer(8, 96),
    scale: round(0.5 + r.float() * 0.5),
    rotation: round(r.float() * 360),
    mirror: r.boolean(),
  };
  for (const key of Object.keys(doc.locks) as (keyof FrameLocks)[])
    if (doc.locks[key]) Object.assign(candidate, { [key]: doc.inputs[key] });
  return {
    ...createFrameDocument(candidate),
    seedLocked: doc.seedLocked,
    history: [...doc.history],
  } as FrameDocument;
}
function round(n: number) {
  return Math.round(n * 1000) / 1000;
}
