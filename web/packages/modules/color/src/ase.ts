import { parseHex, toHex } from "../../../engines/color/src/index";
/** ASE v1: ungrouped RGB normal swatches. No ICC profile or print simulation.
 * Binary layout cross-checked against upstream GIMP's ASE reader:
 * https://github.com/GNOME/gimp/blob/master/app/core/gimppalette-load.c
 * Original encoder, no third-party implementation copied. */
export function paletteAse(colors: readonly string[]): Uint8Array {
  if (!Array.isArray(colors) || colors.length < 2 || colors.length > 12)
    throw new RangeError("ASE requires 2–12 swatches");
  const blocks = colors.map((value, i) => {
    const rgb = parseHex(value);
    if (!rgb) throw new RangeError("Invalid ASE color");
    const name = `Swatch ${i + 1} ${toHex(rgb)}`;
    return { rgb, name, size: 2 + (name.length + 1) * 2 + 4 + 12 + 2 };
  });
  const result = new Uint8Array(
    12 + blocks.reduce((sum, b) => sum + 6 + b.size, 0),
  );
  const view = new DataView(result.buffer);
  let offset = 0;
  function u16(value: number) {
    view.setUint16(offset, value, false);
    offset += 2;
  }
  function u32(value: number) {
    view.setUint32(offset, value, false);
    offset += 4;
  }
  function ascii(value: string) {
    for (const char of value) result[offset++] = char.charCodeAt(0);
  }
  ascii("ASEF");
  u16(1);
  u16(0);
  u32(blocks.length);
  for (const block of blocks) {
    u16(1);
    u32(block.size);
    u16(block.name.length + 1);
    for (let i = 0; i < block.name.length; i++) u16(block.name.charCodeAt(i));
    u16(0);
    ascii("RGB ");
    for (const channel of [block.rgb.r, block.rgb.g, block.rgb.b]) {
      view.setFloat32(offset, channel / 255, false);
      offset += 4;
    }
    u16(2);
  }
  if (offset !== result.length) throw new Error("ASE length mismatch");
  return result;
}
