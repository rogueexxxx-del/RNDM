import { createRandom } from "../../../engines/randomness/src/index";

/** Frozen geometry/effect stream. Future changes require a new version branch. */
export const FORM_VERSION = "form-v1" as const;
export const FORM_MODES = [
  "primitives",
  "radial",
  "spiral",
  "modular",
  "interference",
  "waveform",
  "particles",
  "topographic",
  "geometric",
] as const;
export type FormMode = (typeof FORM_MODES)[number];
export interface FormParams {
  mode: FormMode;
  seed: string;
  count: number;
  angle: number;
  scale: number;
  stroke: number;
  color: string;
  background: string;
  translateX: number;
  translateY: number;
}
export const DEFAULT_FORM: FormParams = {
  mode: "radial",
  seed: "form",
  count: 32,
  angle: 137.5,
  scale: 1,
  stroke: 2,
  color: "#101080",
  background: "#ffffff",
  translateX: 0,
  translateY: 0,
};
export type FormLocks = Partial<
  Record<Exclude<keyof FormParams, "seed">, boolean>
>;
export type FormEffectKind =
  | "rotate"
  | "scale"
  | "translateX"
  | "translateY"
  | "mirrorX"
  | "wave";
export const FORM_EFFECTS: FormEffectKind[] = [
  "rotate",
  "scale",
  "translateX",
  "translateY",
  "mirrorX",
  "wave",
];
export interface FormEffect {
  kind: FormEffectKind;
  amount: number;
  enabled: boolean;
}
export interface FormPath {
  points: [number, number][];
  closed: boolean;
}
export interface FormOutput {
  width: 640;
  height: 640;
  paths: FormPath[];
}
export interface FormSnapshot {
  version: typeof FORM_VERSION;
  inputs: FormParams;
  locks: FormLocks;
  effects: FormEffect[];
  output: FormOutput;
  seedLocked: boolean;
}
export interface FormDocument extends FormSnapshot {
  kind: "form";
  history: FormSnapshot[];
}
const TAU = Math.PI * 2;
const round = (n: number) => Math.round(n * 1000) / 1000;
function geometry(p: FormParams): FormOutput {
  const r = createRandom(p.seed),
    paths: FormPath[] = [];
  const add = (points: [number, number][], closed = false) =>
    paths.push({ points, closed });
  const circle = (x: number, y: number, radius: number) =>
    add(
      Array.from({ length: 32 }, (_, j) => [
        x + Math.cos((j * TAU) / 32) * radius,
        y + Math.sin((j * TAU) / 32) * radius,
      ]),
      true,
    );
  for (let i = 0; i < p.count; i++) {
    const t = i / Math.max(1, p.count - 1),
      a = (i * p.angle * Math.PI) / 180,
      size = 6 + r.float() * 18;
    switch (p.mode) {
      case "primitives": {
        const x = 60 + r.float() * 520,
          y = 60 + r.float() * 520;
        if (i % 3 === 0) circle(x, y, size);
        else if (i % 3 === 1)
          add(
            [
              [x - size, y - size],
              [x + size, y - size],
              [x + size, y + size],
              [x - size, y + size],
            ],
            true,
          );
        else
          add(
            [
              [x, y - size],
              [x + size, y + size],
              [x - size, y + size],
            ],
            true,
          );
        break;
      }
      case "radial": {
        const b = (i * TAU) / p.count;
        add([
          [320 + Math.cos(b) * 65, 320 + Math.sin(b) * 65],
          [320 + Math.cos(b + a / 20) * 270, 320 + Math.sin(b + a / 20) * 270],
        ]);
        break;
      }
      case "spiral": {
        const radius = 20 + 260 * t;
        circle(
          320 + Math.cos(a) * radius,
          320 + Math.sin(a) * radius,
          4 + 12 * t,
        );
        break;
      }
      case "modular": {
        const n = Math.ceil(Math.sqrt(p.count)),
          cell = 540 / n,
          x = 50 + (i % n) * cell,
          y = 50 + Math.floor(i / n) * cell;
        add(
          [
            [x, y],
            [x + cell * 0.8, y],
            [x + cell * 0.8, y + cell * 0.8],
            [x, y + cell * 0.8],
          ],
          true,
        );
        break;
      }
      case "interference": {
        const radius = 12 + 270 * t;
        circle(265, 320, radius);
        circle(375, 320, radius);
        break;
      }
      case "waveform":
        add(
          Array.from({ length: 96 }, (_, j) => [
            40 + (j * 560) / 95,
            80 + 480 * t + Math.sin((j / 95) * TAU * 3 + a) * 30,
          ]),
        );
        break;
      case "particles":
        circle(
          40 + r.float() * 560,
          40 + r.float() * 560,
          1 + r.float() * size,
        );
        break;
      case "topographic":
        add(
          Array.from({ length: 96 }, (_, j) => {
            const b = (j * TAU) / 96,
              rad =
                (18 + 255 * t) *
                (1 +
                  0.12 * Math.sin(b * 5 + p.angle * 0.01) +
                  0.08 * Math.cos(b * 3 + t * 4));
            return [320 + Math.cos(b) * rad, 320 + Math.sin(b) * rad];
          }),
          true,
        );
        break;
      case "geometric": {
        const sides = 3 + (i % 6),
          rad = 20 + 255 * t;
        add(
          Array.from({ length: sides }, (_, j) => [
            320 + Math.cos((j * TAU) / sides + a) * rad,
            320 + Math.sin((j * TAU) / sides + a) * rad,
          ]),
          true,
        );
        break;
      }
    }
  }
  return {
    width: 640,
    height: 640,
    paths: paths.map((path) => ({
      ...path,
      points: path.points.map(([x, y]) => {
        const a = (p.angle * Math.PI) / 180;
        return [
          round(
            320 +
              ((x - 320) * Math.cos(a) - (y - 320) * Math.sin(a)) * p.scale +
              p.translateX,
          ),
          round(
            320 +
              ((x - 320) * Math.sin(a) + (y - 320) * Math.cos(a)) * p.scale +
              p.translateY,
          ),
        ];
      }),
    })),
  };
}
export function createFormDocument(
  inputs: FormParams = DEFAULT_FORM,
  locks: FormLocks = {},
  effects: FormEffect[] = [],
): FormDocument {
  validateParams(inputs);
  validateLocks(locks);
  validateEffects(effects);
  return {
    kind: "form",
    version: FORM_VERSION,
    inputs: { ...inputs },
    locks: { ...locks },
    effects: structuredClone(effects),
    seedLocked: false,
    output: geometry(inputs),
    history: [],
  };
}
export function formSvg(doc: FormSnapshot): string {
  validateParams(doc.inputs);
  validateEffects(doc.effects);
  const paths = doc.output.paths
    .map(
      (path) =>
        `<path d="${path.points
          .map((point) => effectPoint(point, doc.effects))
          .map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`)
          .join(" ")}${path.closed ? " Z" : ""}"/>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="${doc.inputs.background}"/><g fill="none" stroke="${doc.inputs.color}" stroke-width="${doc.inputs.stroke}" stroke-linejoin="round">${paths}</g></svg>`;
}
function effectPoint(
  point: [number, number],
  effects: FormEffect[],
): [number, number] {
  let [x, y] = point;
  for (const e of effects) {
    if (!e.enabled) continue;
    switch (e.kind) {
      case "rotate": {
        const a = (e.amount * Math.PI) / 180,
          dx = x - 320,
          dy = y - 320;
        x = 320 + dx * Math.cos(a) - dy * Math.sin(a);
        y = 320 + dx * Math.sin(a) + dy * Math.cos(a);
        break;
      }
      case "scale":
        x = 320 + (x - 320) * e.amount;
        y = 320 + (y - 320) * e.amount;
        break;
      case "translateX":
        x += e.amount;
        break;
      case "translateY":
        y += e.amount;
        break;
      case "mirrorX":
        x = 320 + (x - 320) * (1 - 2 * e.amount);
        break;
      case "wave":
        y += Math.sin((x / 640) * TAU * 3) * e.amount;
        break;
    }
  }
  return [round(x), round(y)];
}
export function formSnapshot(doc: FormSnapshot): FormSnapshot {
  const { version, inputs, locks, effects, output, seedLocked } = doc;
  return structuredClone({
    version,
    inputs,
    locks,
    effects,
    output,
    seedLocked,
  });
}
export function generateForm(
  doc: FormDocument,
  freshSeed: string,
): FormDocument {
  if (doc.history.length >= 50)
    throw new Error(
      "History is full. Save or export; existing snapshots were kept.",
    );
  const seed = doc.seedLocked ? doc.inputs.seed : freshSeed;
  const r = createRandom(seed),
    p = doc.inputs;
  const candidate: FormParams = {
    mode: FORM_MODES[r.integer(0, FORM_MODES.length - 1)]!,
    seed,
    count: r.integer(8, 96),
    angle: round(r.float() * 360),
    scale: round(0.5 + r.float() * 0.5),
    stroke: round(0.5 + r.float() * 4),
    color: `#${r.integer(0, 0x999999).toString(16).padStart(6, "0")}`,
    background: "#ffffff",
    translateX: r.integer(-40, 40),
    translateY: r.integer(-40, 40),
  };
  for (const key of Object.keys(doc.locks) as (keyof FormLocks)[])
    if (doc.locks[key]) Object.assign(candidate, { [key]: p[key] });
  return {
    ...createFormDocument(candidate, doc.locks, doc.effects),
    seedLocked: doc.seedLocked,
    history: [...doc.history, formSnapshot(doc)],
  };
}
export const FORM_BOUNDS = {
  count: [1, 256],
  angle: [-360, 360],
  scale: [0.05, 3],
  stroke: [0.1, 24],
  translateX: [-640, 640],
  translateY: [-640, 640],
} as const;
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function keys(value: Record<string, unknown>, allowed: readonly string[]) {
  if (Object.keys(value).some((k) => !allowed.includes(k)))
    throw new Error("Unknown FORM field.");
}
function validateParams(value: unknown): asserts value is FormParams {
  if (!record(value)) throw new Error("Invalid FORM parameters.");
  keys(value, Object.keys(DEFAULT_FORM));
  if (
    !FORM_MODES.includes(value.mode as FormMode) ||
    typeof value.seed !== "string" ||
    !value.seed.trim() ||
    value.seed.length > 200
  )
    throw new Error("Choose a mode and a seed of 1–200 characters.");
  for (const [key, [min, max]] of Object.entries(FORM_BOUNDS)) {
    const n = value[key];
    if (
      typeof n !== "number" ||
      !Number.isFinite(n) ||
      n < min ||
      n > max ||
      (key === "count" && !Number.isInteger(n))
    )
      throw new Error(
        `${key} must be ${min} to ${max}${key === "count" ? " (whole number)" : ""}.`,
      );
  }
  for (const key of ["color", "background"])
    if (typeof value[key] !== "string" || !/^#[0-9a-f]{6}$/i.test(value[key]))
      throw new Error(`${key} must be a six-digit HEX color.`);
}
function validateLocks(value: unknown): asserts value is FormLocks {
  if (!record(value)) throw new Error("Invalid FORM locks.");
  keys(
    value,
    Object.keys(DEFAULT_FORM).filter((k) => k !== "seed"),
  );
  if (Object.values(value).some((v) => typeof v !== "boolean"))
    throw new Error("Invalid FORM lock.");
}
export function effectBounds(kind: FormEffectKind): readonly [number, number] {
  return kind === "scale"
    ? [0.1, 3]
    : kind === "mirrorX"
      ? [0, 1]
      : kind === "rotate"
        ? [-360, 360]
        : [-640, 640];
}
function validateEffects(value: unknown): asserts value is FormEffect[] {
  if (!Array.isArray(value) || value.length > 8)
    throw new Error("At most 8 effects are allowed.");
  for (const e of value) {
    if (!record(e)) throw new Error("Invalid effect.");
    keys(e, ["kind", "amount", "enabled"]);
    if (
      !FORM_EFFECTS.includes(e.kind as FormEffectKind) ||
      typeof e.enabled !== "boolean" ||
      typeof e.amount !== "number" ||
      !Number.isFinite(e.amount)
    )
      throw new Error("Invalid effect.");
    const [min, max] = effectBounds(e.kind as FormEffectKind);
    if (e.amount < min || e.amount > max)
      throw new Error(`Effect amount must be ${min} to ${max}.`);
  }
}
function validateSnapshot(value: unknown): asserts value is FormSnapshot {
  if (
    !record(value) ||
    value.version !== FORM_VERSION ||
    typeof value.seedLocked !== "boolean"
  )
    throw new Error("Unsupported FORM version.");
  validateParams(value.inputs);
  validateLocks(value.locks);
  validateEffects(value.effects);
  if (!record(value.output)) throw new Error("Missing FORM geometry.");
  if (JSON.stringify(value.output) !== JSON.stringify(geometry(value.inputs)))
    throw new Error("FORM geometry does not match frozen v1 inputs.");
}
export function parseFormDocument(value: unknown): FormDocument | null {
  try {
    if (
      !record(value) ||
      value.kind !== "form" ||
      !Array.isArray(value.history) ||
      value.history.length > 50
    )
      return null;
    keys(value, [
      "kind",
      "version",
      "inputs",
      "locks",
      "effects",
      "output",
      "seedLocked",
      "history",
    ]);
    // Bound serialized storage work before replaying history.
    if (JSON.stringify(value).length > 32_000_000) return null;
    validateSnapshot(value);
    for (const entry of value.history) {
      if (!record(entry)) return null;
      keys(entry, [
        "version",
        "inputs",
        "locks",
        "effects",
        "output",
        "seedLocked",
      ]);
      validateSnapshot(entry);
    }
    return structuredClone(value) as unknown as FormDocument;
  } catch {
    return null;
  }
}
