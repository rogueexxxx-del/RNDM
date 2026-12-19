import { toHex } from "../../../engines/color/src/index";
/** Deterministic 4-bit RGB histogram, alpha < 128 ignored. A sampling approximation, not perceptual clustering. */
export function extractPixels(
  data: Uint8ClampedArray,
  count: number,
): string[] {
  if (
    !Number.isInteger(count) ||
    count < 2 ||
    count > 12 ||
    data.length % 4 ||
    data.length > 256 * 256 * 4
  )
    throw new Error("Invalid bounded pixel sample");
  const bins = new Map<
    number,
    { n: number; r: number; g: number; b: number }
  >();
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3],
      r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    if (
      alpha === undefined ||
      r === undefined ||
      g === undefined ||
      b === undefined
    )
      throw new Error("Incomplete RGBA sample");
    if (alpha < 128) continue;
    const key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
    const v = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    v.n++;
    v.r += r;
    v.g += g;
    v.b += b;
    bins.set(key, v);
  }
  const sorted = [...bins.entries()].sort(
    (a, b) => b[1].n - a[1].n || a[0] - b[0],
  );
  if (!sorted.length)
    throw new Error("Image contains no sufficiently opaque pixels");
  return sorted
    .slice(0, count)
    .map(([, v]) => toHex({ r: v.r / v.n, g: v.g / v.n, b: v.b / v.n }));
}
export async function extractImage(
  file: File,
  count: number,
): Promise<string[]> {
  if (file.size > 16 * 1024 * 1024 || file.size === 0)
    throw new Error("Image must be nonempty and no larger than 16 MiB");
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Choose a PNG, JPEG or WebP image");
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Image could not be decoded"));
      image.src = url;
    });
    const w = image.naturalWidth,
      h = image.naturalHeight;
    if (!w || !h || w * h > 16_000_000)
      throw new Error("Image must contain no more than 16 million pixels");
    const scale = Math.min(1, 256 / Math.max(w, h)),
      canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    try {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return extractPixels(
        ctx.getImageData(0, 0, canvas.width, canvas.height).data,
        count,
      );
    } finally {
      canvas.width = canvas.height = 0;
    }
  } finally {
    image.src = "";
    URL.revokeObjectURL(url);
  }
}
