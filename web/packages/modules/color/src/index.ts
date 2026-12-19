import {
  hslToRgb,
  parseHex,
  requireHex,
  rgbToHsl,
  toHex,
} from "../../../engines/color/src/index";
import {
  createRandom,
  deriveSeed,
} from "../../../engines/randomness/src/index";
export const COLOR_VERSIONS = ["color-hsl-v1", "color-hsl-v2"] as const;
export type ColorVersion = (typeof COLOR_VERSIONS)[number];
export const COLOR_VERSION = "color-hsl-v2";
export const COLOR_DATASET_VERSION = "color-harmonies-v2";
export const colorDataset = (version: ColorVersion) =>
  version === "color-hsl-v1" ? "color-harmonies-v1" : COLOR_DATASET_VERSION;
export const HARMONIES = [
  "analogous",
  "complementary",
  "triad",
  "mono",
] as const;
export interface PaletteInputs {
  seed: string;
  harmony: (typeof HARMONIES)[number];
  count: number;
}
export type PaletteLocks = Record<number, string>;
export type PaletteResult =
  | { ok: true; colors: string[] }
  | { ok: false; error: string };
export function generatePalette(
  inputs: PaletteInputs,
  locks: PaletteLocks = {},
  version: ColorVersion = COLOR_VERSION,
): PaletteResult {
  if (
    !inputs ||
    typeof inputs !== "object" ||
    !locks ||
    typeof locks !== "object" ||
    Array.isArray(locks) ||
    !COLOR_VERSIONS.includes(version) ||
    typeof inputs.seed !== "string" ||
    !inputs.seed.trim() ||
    inputs.seed.length > 200 ||
    !HARMONIES.includes(inputs.harmony) ||
    !Number.isInteger(inputs.count) ||
    inputs.count < 2 ||
    inputs.count > 12
  )
    return {
      ok: false,
      error: "Use a nonblank seed, a supported harmony and 2–12 swatches.",
    };
  for (const [key, value] of Object.entries(locks))
    if (
      !/^(0|[1-9]\d*)$/.test(key) ||
      Number(key) >= inputs.count ||
      !parseHex(value)
    )
      return {
        ok: false,
        error:
          "Invalid locked color or lock outside palette count. Unlock it before reducing count.",
      };
  const offset = (i: number) =>
    inputs.harmony === "analogous"
      ? (i - (inputs.count - 1) / 2) * 22
      : inputs.harmony === "complementary"
        ? (i % 2) * 180
        : inputs.harmony === "triad"
          ? (i % 3) * 120
          : 0;
  let base = createRandom(deriveSeed(inputs.seed, version)).float() * 360;
  if (version === "color-hsl-v2") {
    const anchors = Object.entries(locks)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([i, c]) => ({ i: Number(i), hsl: rgbToHsl(requireHex(c)) }))
      .filter(({ hsl }) => hsl.s >= 2);
    const first = anchors[0];
    if (first) base = (((first.hsl.h - offset(first.i)) % 360) + 360) % 360;
    for (const anchor of anchors) {
      const distance = Math.abs(
        ((((anchor.hsl.h - (base + offset(anchor.i)) + 540) % 360) + 360) %
          360) -
          180,
      );
      if (distance > 3)
        return {
          ok: false,
          error:
            "Unsatisfiable: locked colors conflict with this harmony. Change the harmony or unlock a swatch.",
        };
    }
  }
  const colors = Array.from({ length: inputs.count }, (_, i) => {
    if (Object.hasOwn(locks, i)) return toHex(requireHex(locks[i]));
    const rng = createRandom(deriveSeed(inputs.seed, `${version}:swatch:${i}`));
    const h =
      base +
      (inputs.harmony === "analogous"
        ? (i - (inputs.count - 1) / 2) * 22
        : inputs.harmony === "complementary"
          ? (i % 2) * 180
          : inputs.harmony === "triad"
            ? (i % 3) * 120
            : 0);
    return toHex(
      hslToRgb({
        h,
        s: 45 + rng.float() * 40,
        l:
          inputs.harmony === "mono"
            ? 18 + (64 * i) / (inputs.count - 1)
            : 25 + rng.float() * 52,
      }),
    );
  });
  return { ok: true, colors };
}
export interface PaletteSnapshot {
  engineVersion?: ColorVersion;
  datasetVersion?: string;
  inputs: PaletteInputs;
  colors: string[];
  locks: PaletteLocks;
}
export interface ColorDocument extends PaletteSnapshot {
  kind: "color";
  history: PaletteSnapshot[];
}
export function parseColorDocument(value: unknown): ColorDocument | null {
  function valid(v: unknown): v is PaletteSnapshot {
    if (!v || typeof v !== "object") return false;
    const s = v as PaletteSnapshot;
    return (
      !!s.inputs &&
      (s.engineVersion === undefined ||
        COLOR_VERSIONS.includes(s.engineVersion)) &&
      (s.datasetVersion === undefined ||
        s.datasetVersion === colorDataset(s.engineVersion ?? "color-hsl-v1")) &&
      !!s.locks &&
      typeof s.locks === "object" &&
      !Array.isArray(s.locks) &&
      generatePalette(s.inputs, s.locks, s.engineVersion ?? "color-hsl-v1")
        .ok &&
      Array.isArray(s.colors) &&
      s.colors.length === s.inputs.count &&
      s.colors.every((c) => !!parseHex(c)) &&
      Object.entries(s.locks).every(([i, c]) => {
        const a = parseHex(c),
          b = parseHex(s.colors[Number(i)]);
        return !!a && !!b && toHex(a) === toHex(b);
      })
    );
  }
  if (!valid(value)) return null;
  const v = value as ColorDocument;
  if (
    v.kind !== "color" ||
    !Array.isArray(v.history) ||
    v.history.length > 1000 ||
    !v.history.every(valid)
  )
    return null;
  return structuredClone(v);
}
export function paletteCss(colors: string[]): string {
  return (
    ":root {\n" +
    colors
      .map((c, i) => `  --color-${i + 1}: ${toHex(requireHex(c))};`)
      .join("\n") +
    "\n}\n"
  );
}
export function paletteSvg(colors: string[]): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${colors.length * 120}" height="160" viewBox="0 0 ${colors.length * 120} 160">${colors.map((c, i) => `<rect x="${i * 120}" width="120" height="160" fill="${toHex(requireHex(c))}"/>`).join("")}</svg>`;
}
export function paletteGpl(colors: string[]): string {
  return (
    "GIMP Palette\nName: RNDM palette\nColumns: " +
    colors.length +
    "\n#\n" +
    colors
      .map((c) => {
        const rgb = requireHex(c);
        return `${rgb.r} ${rgb.g} ${rgb.b}\t${toHex(rgb)}`;
      })
      .join("\n") +
    "\n"
  );
}
