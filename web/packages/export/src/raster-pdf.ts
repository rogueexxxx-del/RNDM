/** Validate the bounded JPEG header, not entropy-coded image data. */
function validateJpeg(jpeg: Uint8Array, width: number, height: number): void {
  const invalid = () => new Error("Invalid or unsupported RGB JPEG");
  if (
    jpeg.length < 4 ||
    jpeg[0] !== 255 ||
    jpeg[1] !== 216 ||
    jpeg[jpeg.length - 2] !== 255 ||
    jpeg[jpeg.length - 1] !== 217
  )
    throw invalid();
  const word = (offset: number) =>
    (jpeg[offset] ?? 0) * 256 + (jpeg[offset + 1] ?? 0);
  let position = 2;
  let frame = false;
  while (position < jpeg.length - 2) {
    if (jpeg[position++] !== 255) throw invalid();
    while (jpeg[position] === 255) position++;
    const marker = jpeg[position++];
    if (
      marker === undefined ||
      marker === 0 ||
      marker === 216 ||
      marker === 217 ||
      (marker >= 208 && marker <= 215)
    )
      throw invalid();
    const size = word(position);
    if (size < 2 || position + size > jpeg.length - 2) throw invalid();
    if (
      marker >= 192 &&
      marker <= 207 &&
      marker !== 196 &&
      marker !== 200 &&
      marker !== 204
    ) {
      if (
        frame ||
        (marker !== 192 && marker !== 194) ||
        size !== 17 ||
        jpeg[position + 2] !== 8 ||
        word(position + 3) !== height ||
        word(position + 5) !== width ||
        jpeg[position + 7] !== 3
      )
        throw invalid();
      frame = true;
    }
    if (marker === 218) {
      const components = jpeg[position + 2] ?? 0;
      if (
        !frame ||
        components < 1 ||
        components > 3 ||
        size !== 6 + components * 2 ||
        position + size >= jpeg.length - 2
      )
        throw invalid();
      return;
    }
    position += size;
  }
  throw invalid();
}

/** A rasterized A4 PDF; no selectable text or embedded fonts. */
export function encodeRasterPdf(
  pages: readonly { jpeg: Uint8Array; width: number; height: number }[],
  title: string,
): Uint8Array {
  const budget = 32 * 1024 * 1024;
  if (!Array.isArray(pages) || pages.length < 1 || pages.length > 20)
    throw new RangeError("PDF requires 1–20 pages");
  if (typeof title !== "string" || title.length > 2000)
    throw new RangeError("PDF title exceeds 2000 UTF-16 code units");
  let total = 0;
  for (const page of pages) {
    if (!page || !(page.jpeg instanceof Uint8Array))
      throw new TypeError("JPEG bytes are required");
    const { jpeg, width, height } = page;
    if (
      ![width, height].every(
        (value) => Number.isInteger(value) && value > 0 && value <= 8192,
      )
    )
      throw new RangeError("Invalid JPEG dimensions");
    total += jpeg.length;
    if (jpeg.length > budget || total > budget)
      throw new RangeError("JPEG input exceeds 32 MiB");
  }
  for (const { jpeg, width, height } of pages)
    validateJpeg(jpeg, width, height);
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets = [0];
  let length = 0;
  const append = (value: string | Uint8Array) => {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string) => {
    offsets[id] = length;
    append(`${id} 0 obj\n${body}\nendobj\n`);
  };
  append("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(
    2,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ")}] >>`,
  );
  let hex = "FEFF";
  for (let i = 0; i < title.length; i++)
    hex += title.charCodeAt(i).toString(16).padStart(4, "0").toUpperCase();
  object(3, `<< /Title <${hex}> >>`);
  pages.forEach(({ jpeg, width, height }, i) => {
    const id = 4 + i * 3;
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`,
    );
    offsets[id + 1] = length;
    append(
      `${id + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    );
    append(jpeg);
    append("\nendstream\nendobj\n");
    const commands = "q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n";
    object(
      id + 2,
      `<< /Length ${encoder.encode(commands).length} >>\nstream\n${commands}endstream`,
    );
  });
  const xref = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const offset of offsets.slice(1))
    append(`${offset.toString().padStart(10, "0")} 00000 n \n`);
  append(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  const output = new Uint8Array(length);
  let position = 0;
  for (const chunk of chunks) {
    output.set(chunk, position);
    position += chunk.length;
  }
  return output;
}
