export const TYPE_VERSION = "type-v1";
export const PAIR_MODES = [
  "harmony",
  "contrast",
  "superfamily",
  "historical",
  "experimental",
  "chaos",
  "custom",
] as const;
export const SYSTEM_FONTS = [
  "Arial",
  "Verdana",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Trebuchet MS",
] as const;
export interface FontAxis {
  tag: string;
  min: number;
  default: number;
  max: number;
}
export interface TypeFont {
  family: string;
  source: "system" | "import";
  fileName?: string;
  axes: FontAxis[];
  values: Record<string, number>;
  notice?: string;
}
export interface TypeSnapshot {
  seed: string;
  mode: (typeof PAIR_MODES)[number];
  text: string;
  heading: TypeFont;
  body: TypeFont;
  size: number;
  ratio: number;
  tracking: number;
  rotation: number;
  width: number;
  role: "display" | "heading" | "body" | "technical";
  locks: { heading: boolean; body: boolean };
  engineVersion: typeof TYPE_VERSION;
  datasetVersion: typeof TYPE_VERSION;
}
export interface TypeDocument extends TypeSnapshot {
  kind: "type";
  schemaVersion: 1;
  seedLocked: boolean;
  history: TypeSnapshot[];
}
export function systemFont(family: string): TypeFont {
  return { family, source: "system", axes: [], values: {} };
}
export function createTypeDocument(): TypeDocument {
  return {
    kind: "type",
    schemaVersion: 1,
    engineVersion: TYPE_VERSION,
    datasetVersion: TYPE_VERSION,
    seed: "type",
    seedLocked: false,
    text: "The shape of language",
    mode: "contrast",
    heading: systemFont("Georgia"),
    body: systemFont("Arial"),
    size: 48,
    ratio: 1.25,
    tracking: 0,
    rotation: 0,
    width: 100,
    role: "heading",
    locks: { heading: false, body: false },
    history: [],
  };
}
export function typeSnapshot(d: TypeDocument): TypeSnapshot {
  const { history: _h, kind: _k, schemaVersion: _s, seedLocked: _l, ...s } = d;
  return structuredClone(s);
}
export function pairType(d: TypeDocument): TypeDocument {
  let n = 2166136261;
  for (const c of d.seed + ":" + d.mode)
    n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
  const i = n % SYSTEM_FONTS.length;
  const a = SYSTEM_FONTS[i]!;
  let b = SYSTEM_FONTS[(i + 1 + ((n >>> 8) % 5)) % 6]!;
  if (d.mode === "harmony" || d.mode === "superfamily") b = a;
  if (d.mode === "historical") b = i % 2 ? "Times New Roman" : "Georgia";
  if (d.mode === "contrast") b = i % 2 ? "Courier New" : "Arial";
  return {
    ...d,
    heading: d.locks.heading || d.mode === "custom" ? d.heading : systemFont(a),
    body: d.locks.body || d.mode === "custom" ? d.body : systemFont(b),
  };
}
const safeString = (x: unknown, max: number): x is string =>
  typeof x === "string" &&
  x.length > 0 &&
  x.length <= max &&
  Array.from(x).every(
    (c) => c.charCodeAt(0) >= 32 || [9, 10, 13].includes(c.charCodeAt(0)),
  );
function validFont(f: TypeFont): boolean {
  return (
    !!f &&
    safeString(f.family, 200) &&
    (f.source === "system" || f.source === "import") &&
    Array.isArray(f.axes) &&
    f.axes.length <= 32 &&
    !!f.values &&
    Object.keys(f.values).length <= 32 &&
    f.axes.every(
      (a) =>
        a &&
        /^[A-Za-z0-9 ]{4}$/.test(a.tag) &&
        [a.min, a.default, a.max].every(Number.isFinite) &&
        a.min <= a.default &&
        a.default <= a.max &&
        Number.isFinite(f.values[a.tag]) &&
        f.values[a.tag]! >= a.min &&
        f.values[a.tag]! <= a.max,
    ) &&
    Object.keys(f.values).every((k) => f.axes.some((a) => a.tag === k)) &&
    (f.fileName === undefined || safeString(f.fileName, 255))
  );
}
function validSnapshot(d: TypeSnapshot): boolean {
  return (
    !!d &&
    d.engineVersion === TYPE_VERSION &&
    d.datasetVersion === TYPE_VERSION &&
    safeString(d.seed, 200) &&
    safeString(d.text, 400) &&
    PAIR_MODES.includes(d.mode) &&
    ["display", "heading", "body", "technical"].includes(d.role) &&
    validFont(d.heading) &&
    validFont(d.body) &&
    !!d.locks &&
    typeof d.locks.heading === "boolean" &&
    typeof d.locks.body === "boolean" &&
    [
      ["size", 8, 144],
      ["ratio", 1, 2],
      ["tracking", -5, 20],
      ["rotation", -45, 45],
      ["width", 50, 150],
    ].every(([k, min, max]) => {
      const v = d[k as "size"];
      return Number.isFinite(v) && v >= Number(min) && v <= Number(max);
    })
  );
}
export function parseTypeDocument(x: unknown): TypeDocument | null {
  try {
    const d = x as TypeDocument;
    if (
      !d ||
      d.kind !== "type" ||
      d.schemaVersion !== 1 ||
      typeof d.seedLocked !== "boolean" ||
      !validSnapshot(d) ||
      !Array.isArray(d.history) ||
      d.history.length > 50 ||
      !d.history.every(validSnapshot)
    )
      return null;
    return structuredClone(d);
  } catch {
    return null;
  }
}
export const xml = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
export const cssString = (s: string) =>
  '"' +
  Array.from(s, (c) =>
    /[A-Za-z0-9 -]/.test(c) ? c : "\\" + c.codePointAt(0)!.toString(16) + " ",
  ).join("") +
  '"';
export function fontSettings(f: TypeFont) {
  return (
    f.axes.map((a) => `"${a.tag}" ${f.values[a.tag]}`).join(", ") || "normal"
  );
}
export function typeCss(d: TypeDocument) {
  return `/* Font references only; supply licensed fonts separately. Width is geometric, not a variable axis. */\n.specimen { font-family: ${cssString(d.heading.family)}; font-size: ${d.size}px; letter-spacing: ${d.tracking}px; font-variation-settings: ${fontSettings(d.heading)}; transform: rotate(${d.rotation}deg) scaleX(${d.width / 100}); }\n.body { font-family: ${cssString(d.body.family)}; font-size: ${d.size / d.ratio}px; font-variation-settings: ${fontSettings(d.body)}; }`;
}
export function typeTokens(d: TypeDocument) {
  return {
    version: TYPE_VERSION,
    fontFamily: { heading: d.heading.family, body: d.body.family },
    fontSize: {
      display: Math.min(144, d.size * d.ratio),
      heading: d.size,
      body: d.size / d.ratio,
      technical: d.size / d.ratio / d.ratio,
    },
    tracking: d.tracking,
    scale: d.ratio,
  };
}
export function typeSvg(d: TypeDocument) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><title>TYPE specimen — font references, not outlines</title><rect width="1200" height="900" fill="white"/><g fill="black" transform="translate(600 450) rotate(${d.rotation}) scale(${d.width / 100} 1)">${[0, 1, 2, 3].map((i) => `<text x="0" y="${(i - 1.5) * 150}" text-anchor="middle" font-family="${xml(i === 0 ? d.heading.family : d.body.family)}" font-size="${Math.min(144, d.size * d.ratio ** (2 - i - ["display", "heading", "body", "technical"].indexOf(d.role)))}" letter-spacing="${d.tracking}" style="font-variation-settings:${xml(fontSettings(i === 0 ? d.heading : d.body))}">${xml(d.text)}</text>`).join("")}</g></svg>`;
}
