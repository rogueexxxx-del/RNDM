import type { FontAxis } from "./index";
export const MAX_FONT_BYTES = 8 * 1024 * 1024;
/** sfnt directory and fvar per Microsoft OpenType spec; browser remains final decoder. */
export function inspectFont(
  bytes: ArrayBuffer,
  fileName: string,
): { family: string; axes: FontAxis[]; notice: string } {
  if (
    !/\.(ttf|otf|woff|woff2)$/i.test(fileName) ||
    fileName.length > 255 ||
    bytes.byteLength < 12 ||
    bytes.byteLength > MAX_FONT_BYTES
  )
    throw Error("Use a TTF, OTF, WOFF or WOFF2 font up to 8 MiB.");
  const v = new DataView(bytes),
    magic = v.getUint32(0),
    text = (p: number, n: number) =>
      String.fromCharCode(...new Uint8Array(bytes, p, n));
  let family = fileName.replace(/\.[^.]+$/, "").slice(0, 160),
    axes: FontAxis[] = [];
  if (magic === 0x774f4646 || magic === 0x774f4632) {
    if (bytes.byteLength < (magic === 0x774f4646 ? 44 : 48))
      throw Error("Truncated web font.");
    return {
      family,
      axes,
      notice:
        "WOFF compressed metadata introspection is unsupported; browser loading is supported. No variable controls inferred.",
    };
  }
  if (magic !== 0x10000 && magic !== 0x4f54544f)
    throw Error("Unsupported font signature.");
  const count = v.getUint16(4);
  if (count < 1 || count > 256 || 12 + 16 * count > bytes.byteLength)
    throw Error("Invalid font directory.");
  const tables = new Map<string, { offset: number; length: number }>();
  for (let i = 0; i < count; i++) {
    const p = 12 + 16 * i,
      offset = v.getUint32(p + 8),
      length = v.getUint32(p + 12);
    if (offset + length > bytes.byteLength)
      throw Error("Font table exceeds file bounds.");
    const tag = text(p, 4);
    if (tables.has(tag)) throw Error("Duplicate font table.");
    tables.set(tag, { offset, length });
  }
  const name = tables.get("name");
  if (name && name.length >= 6) {
    const n = v.getUint16(name.offset + 2),
      base = v.getUint16(name.offset + 4);
    if (n > 512 || 6 + 12 * n > name.length || base > name.length)
      throw Error("Invalid name table.");
    for (let i = 0; i < n; i++) {
      const p = name.offset + 6 + 12 * i,
        id = v.getUint16(p + 6),
        size = v.getUint16(p + 8),
        off = v.getUint16(p + 10),
        platform = v.getUint16(p);
      if (base + off + size > name.length)
        throw Error("Invalid font name bounds.");
      if (
        (id === 1 || id === 16) &&
        (platform === 0 || platform === 3) &&
        size <= 400 &&
        size % 2 === 0
      ) {
        let s = "";
        for (let j = 0; j < size; j += 2)
          s += String.fromCharCode(v.getUint16(name.offset + base + off + j));
        s = Array.from(s)
          .filter((c) => c.charCodeAt(0) >= 32)
          .join("")
          .trim();
        if (s) family = s;
        if (id === 16) break;
      }
    }
  }
  const f = tables.get("fvar");
  if (f) {
    const o = f.offset;
    if (f.length < 16 || v.getUint16(o) !== 1)
      throw Error("Unsupported fvar header.");
    const start = v.getUint16(o + 4),
      n = v.getUint16(o + 8),
      stride = v.getUint16(o + 10);
    if (n > 32 || stride < 20 || start < 16 || start + n * stride > f.length)
      throw Error("Invalid fvar axis bounds.");
    for (let i = 0; i < n; i++) {
      const p = o + start + i * stride,
        tag = text(p, 4),
        min = v.getInt32(p + 4) / 65536,
        def = v.getInt32(p + 8) / 65536,
        max = v.getInt32(p + 12) / 65536;
      if (
        !/^[A-Za-z0-9 ]{4}$/.test(tag) ||
        axes.some((a) => a.tag === tag) ||
        min > def ||
        def > max
      )
        throw Error("Invalid variable axis.");
      axes.push({ tag, min, default: def, max });
    }
  }
  return {
    family,
    axes,
    notice: axes.length
      ? "Axes read from OpenType fvar."
      : "No variable axes declared in this font.",
  };
}
