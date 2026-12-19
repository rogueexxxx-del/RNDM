export interface ExportDocument {
  title: string;
  subtitle: string;
  fields: readonly { label: string; text: string }[];
}
export interface DocumentLine {
  text: string;
  size: number;
  bold: boolean;
  gap: number;
  keepNext: boolean;
}
export const DOCUMENT_WIDTH = 1190,
  PDF_PAGE_HEIGHT = 1684,
  MAX_CARD_HEIGHT = 4096;
const MARGIN = 64,
  TOP = 116,
  BOTTOM = 86;
/** Reusable raster document adapter. No remote assets or redistributed fonts. */
export function wrapDocumentText(
  text: string,
  maxWidth: number,
  measure: (value: string) => number,
): string[] {
  if (!Number.isFinite(maxWidth) || maxWidth <= 0)
    throw new Error("Invalid text width");
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    let line = "";
    const words = paragraph.match(/\S+|\s+/gu) ?? [""];
    for (const word of words) {
      if (measure(line + word) <= maxWidth) {
        line += word;
        continue;
      }
      if (line.trim()) {
        lines.push(line.trimEnd());
        line = "";
      }
      const token = word.trimStart();
      if (measure(token) <= maxWidth) {
        line = token;
        continue;
      }
      const segments =
        typeof Intl.Segmenter === "function"
          ? Array.from(
              new Intl.Segmenter("en", { granularity: "grapheme" }).segment(
                token,
              ),
              (part) => part.segment,
            )
          : Array.from(token);
      for (const grapheme of segments) {
        if (measure(grapheme) > maxWidth)
          throw new Error("A glyph exceeds the export width");
        if (line && measure(line + grapheme) > maxWidth) {
          lines.push(line);
          line = "";
        }
        line += grapheme;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
function validate(document: ExportDocument) {
  if (
    !document ||
    typeof document.title !== "string" ||
    document.title.length > 2000 ||
    typeof document.subtitle !== "string" ||
    document.subtitle.length > 5000 ||
    !Array.isArray(document.fields) ||
    document.fields.length > 64
  )
    throw new Error("Invalid export document");
  let length = document.title.length + document.subtitle.length;
  for (const field of document.fields) {
    if (
      !field ||
      typeof field.label !== "string" ||
      field.label.length > 120 ||
      typeof field.text !== "string" ||
      field.text.length > 10000
    )
      throw new Error("Invalid export field");
    length += field.label.length + field.text.length;
  }
  if (length > 50000)
    throw new Error("Export exceeds 50,000 characters; reduce the document.");
}
function font(context: CanvasRenderingContext2D, size: number, bold: boolean) {
  context.font = `${bold ? "bold " : ""}${size}px Arial, sans-serif`;
}
export function prepareDocument(
  context: CanvasRenderingContext2D,
  document: ExportDocument,
): DocumentLine[] {
  validate(document);
  const lines: DocumentLine[] = [];
  const block = (
    text: string,
    size: number,
    bold: boolean,
    gap: number,
    keepNext = false,
  ) => {
    font(context, size, bold);
    const wrapped = wrapDocumentText(
      text,
      DOCUMENT_WIDTH - MARGIN * 2,
      (value) => context.measureText(value).width,
    );
    wrapped.forEach((value, i) => {
      lines.push({
        text: value,
        size,
        bold,
        gap: i === wrapped.length - 1 ? gap : 0,
        keepNext: keepNext && i === wrapped.length - 1,
      });
    });
  };
  block(document.title || "Untitled brief", 38, true, 16, true);
  block(document.subtitle, 18, false, 24);
  for (const field of document.fields) {
    block(field.label.toUpperCase(), 18, true, 5, true);
    block(field.text || "—", 22, false, 22);
  }
  return lines;
}
function contextFor(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas export is unavailable");
  return context;
}
function paint(
  canvas: HTMLCanvasElement,
  lines: readonly DocumentLine[],
  page: number,
  total: number,
) {
  const context = contextFor(canvas);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000080";
  context.fillRect(MARGIN, 52, canvas.width - MARGIN * 2, 4);
  font(context, 16, true);
  context.fillText("RNDM — CREATIVE BRIEF", MARGIN, 34);
  let y = TOP;
  context.fillStyle = "#000";
  for (const line of lines) {
    font(context, line.size, line.bold);
    context.textBaseline = "top";
    context.fillText(line.text, MARGIN, y);
    y += Math.ceil(line.size * 1.35) + line.gap;
  }
  context.fillStyle = "#666";
  font(context, 14, false);
  context.textBaseline = "alphabetic";
  context.fillText(
    `ROGUEX · Rasterized export · Page ${page} of ${total}`,
    MARGIN,
    canvas.height - 32,
  );
}
function asBlob(canvas: HTMLCanvasElement, mime: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("The image encoder could not create a file")),
      mime,
      quality,
    ),
  );
}
async function canvasAndLines(document: ExportDocument) {
  validate(document);
  if (documentFontsReady()) await globalThis.document.fonts.ready;
  const canvas = globalThis.document.createElement("canvas");
  canvas.width = DOCUMENT_WIDTH;
  canvas.height = PDF_PAGE_HEIGHT;
  return { canvas, lines: prepareDocument(contextFor(canvas), document) };
}
function documentFontsReady() {
  return typeof document !== "undefined" && !!document.fonts;
}
export async function renderDocumentPng(
  document: ExportDocument,
): Promise<Blob> {
  const { canvas, lines } = await canvasAndLines(document);
  try {
    const height = Math.max(
      600,
      TOP +
        BOTTOM +
        lines.reduce(
          (sum, line) => sum + Math.ceil(line.size * 1.35) + line.gap,
          0,
        ),
    );
    if (height > MAX_CARD_HEIGHT)
      throw new Error(
        "PNG card exceeds 4096 pixels; use PDF for the complete document.",
      );
    canvas.height = height;
    paint(canvas, lines, 1, 1);
    const blob = await asBlob(canvas, "image/png");
    if (blob.type !== "image/png") throw new Error("PNG export is unsupported");
    return blob;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
export async function renderDocumentJpegPages(
  document: ExportDocument,
): Promise<{ jpeg: Uint8Array; width: number; height: number }[]> {
  const { canvas, lines } = await canvasAndLines(document);
  const pages: DocumentLine[][] = [[]];
  let y = TOP;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const height = Math.ceil(line.size * 1.35) + line.gap;
    const next = lines[i + 1];
    const reserve =
      line.keepNext && next ? Math.ceil(next.size * 1.35) + next.gap : 0;
    if (y + height + reserve > PDF_PAGE_HEIGHT - BOTTOM) {
      if (pages.length >= 20) {
        canvas.width = 0;
        canvas.height = 0;
        throw new Error("PDF exceeds 20 pages; reduce the document.");
      }
      pages.push([]);
      y = TOP;
    }
    pages[pages.length - 1]?.push(line);
    y += height;
  }
  const encoded: { jpeg: Uint8Array; width: number; height: number }[] = [];
  try {
    for (let i = 0; i < pages.length; i++) {
      paint(canvas, pages[i] ?? [], i + 1, pages.length);
      const blob = await asBlob(canvas, "image/jpeg", 0.94);
      if (blob.type !== "image/jpeg")
        throw new Error("JPEG encoding for PDF is unsupported");
      encoded.push({
        jpeg: new Uint8Array(await blob.arrayBuffer()),
        width: DOCUMENT_WIDTH,
        height: PDF_PAGE_HEIGHT,
      });
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    return encoded;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
export function downloadExportBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
