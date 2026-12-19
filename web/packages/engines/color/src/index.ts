/** Opaque sRGB (0..255), HSL degrees/percent, OKLCH L 0..1, C >= 0.
 * Math: W3C CSS Color 4 conversion matrices and HSL algorithm:
 * https://www.w3.org/TR/css-color-4/#color-conversion-code
 * Contrast: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 */
export interface RGB {
  r: number;
  g: number;
  b: number;
}
export interface HSL {
  h: number;
  s: number;
  l: number;
}
export interface OKLCH {
  l: number;
  c: number;
  h: number;
}
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
function finite(...v: number[]) {
  if (!v.every(Number.isFinite))
    throw new RangeError("Color components must be finite");
}
const hue = (h: number) => ((h % 360) + 360) % 360;
export function parseHex(value: unknown): RGB | null {
  if (typeof value !== "string" || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value))
    return null;
  const h =
    value.length === 4
      ? value
          .slice(1)
          .split("")
          .map((c) => c + c)
          .join("")
      : value.slice(1);
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}
export function requireHex(value: unknown): RGB {
  const color = parseHex(value);
  if (!color) throw new RangeError("Expected #RGB or #RRGGBB");
  return color;
}
export function toHex({ r, g, b }: RGB): string {
  finite(r, g, b);
  return (
    "#" +
    [r, g, b]
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}
export function rgbToHsl({ r, g, b }: RGB): HSL {
  finite(r, g, b);
  [r, g, b] = [r, g, b].map((v) => clamp(v, 0, 255) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min,
    l = (max + min) / 2;
  let h = 0;
  if (d)
    h =
      max === r
        ? (g - b) / d + (g < b ? 6 : 0)
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
  return {
    h: h * 60,
    s: d ? (100 * d) / (1 - Math.abs(2 * l - 1)) : 0,
    l: l * 100,
  };
}
export function hslToRgb({ h, s, l }: HSL): RGB {
  finite(h, s, l);
  h = hue(h);
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return { r: f(0), g: f(8), b: f(4) };
}
const linear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const gamma = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
export function relativeLuminance({ r, g, b }: RGB): number {
  finite(r, g, b);
  return (
    0.2126 * linear(clamp(r, 0, 255) / 255) +
    0.7152 * linear(clamp(g, 0, 255) / 255) +
    0.0722 * linear(clamp(b, 0, 255) / 255)
  );
}
export function contrastRatio(a: RGB, b: RGB): number {
  const x = relativeLuminance(a),
    y = relativeLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function classifyContrast(ratio: number) {
  finite(ratio);
  return {
    aaNormal: ratio >= 4.5,
    aaaNormal: ratio >= 7,
    aaLarge: ratio >= 3,
    aaaLarge: ratio >= 4.5,
  };
}
export function rgbToOklch({ r, g, b }: RGB): OKLCH {
  finite(r, g, b);
  [r, g, b] = [r, g, b].map((v) => linear(clamp(v, 0, 255) / 255)) as [
    number,
    number,
    number,
  ];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(a, B);
  return { l: L, c, h: c < 1e-7 ? 0 : hue((Math.atan2(B, a) * 180) / Math.PI) };
}
function rawRgb({ l, c, h }: OKLCH): RGB {
  const a = c * Math.cos((h * Math.PI) / 180),
    b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: 255 * gamma(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    g: 255 * gamma(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    b: 255 * gamma(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  };
}
const inGamut = (r: RGB) =>
  Object.values(r).every((v) => v >= -0.0001 && v <= 255.0001);
/** Fixed 24-step constant-L/h chroma reduction (not CSS local-MINDE), final channel clipping. */
export function oklchToRgb(
  value: OKLCH,
): RGB & { gamutMapped: boolean; clipped: boolean; chroma: number } {
  finite(value.l, value.c, value.h);
  const l = clamp(value.l),
    c = clamp(value.c, 0, 4),
    h = hue(value.h);
  let chroma = c,
    rgb = rawRgb({ l, c, h });
  const gamutMapped = !inGamut(rgb);
  if (gamutMapped) {
    let low = 0,
      high = c;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      if (inGamut(rawRgb({ l, c: mid, h }))) low = mid;
      else high = mid;
    }
    chroma = low;
    rgb = rawRgb({ l, c: chroma, h });
  }
  return {
    r: clamp(rgb.r, 0, 255),
    g: clamp(rgb.g, 0, 255),
    b: clamp(rgb.b, 0, 255),
    gamutMapped,
    clipped: l !== value.l || c !== value.c || !inGamut(rgb),
    chroma,
  };
}
