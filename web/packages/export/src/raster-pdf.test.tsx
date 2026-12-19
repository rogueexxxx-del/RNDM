import { describe, expect, it } from "vitest";
import { encodeRasterPdf } from "./raster-pdf";

// Real Chromium Canvas JPEG capture: opaque red, 2 × 3 pixels.
const jpeg = Uint8Array.from(
  atob(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAADAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABwn/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdAAYqm//Z",
  ),
  (c) => c.charCodeAt(0),
);
const page = { jpeg, width: 2, height: 3 };
const text = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes);

describe("encodeRasterPdf", () => {
  it("bounds pages, dimensions, metadata and JPEG byte budgets", () => {
    expect(() => encodeRasterPdf([], "")).toThrow();
    expect(() => encodeRasterPdf(Array(21).fill(page), "")).toThrow();
    for (const width of [
      0,
      -1,
      1.5,
      8193,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(() => encodeRasterPdf([{ ...page, width }], "")).toThrow();
      expect(() => encodeRasterPdf([{ ...page, height: width }], "")).toThrow();
    }
    expect(() => encodeRasterPdf([page], "a".repeat(2001))).toThrow();
    expect(() =>
      encodeRasterPdf(
        [{ ...page, jpeg: new Uint8Array(32 * 1024 * 1024 + 1) }],
        "",
      ),
    ).toThrow();
    const large = new Uint8Array(17 * 1024 * 1024);
    large.set(jpeg);
    expect(() =>
      encodeRasterPdf(
        [
          { ...page, jpeg: large },
          { ...page, jpeg: large },
        ],
        "",
      ),
    ).toThrow();
    expect(
      encodeRasterPdf(Array(20).fill(page), "a".repeat(2000)),
    ).toBeInstanceOf(Uint8Array);
  });

  it("rejects malformed, truncated, non-RGB and dimension-mismatched JPEG headers", () => {
    expect(() => encodeRasterPdf([{ ...page, width: 3 }], "")).toThrow();
    for (const bytes of [new Uint8Array(), jpeg.slice(1), jpeg.slice(0, -2)]) {
      expect(() => encodeRasterPdf([{ ...page, jpeg: bytes }], "")).toThrow();
    }
    const sof = jpeg.findIndex(
      (value, i) => value === 0xff && jpeg[i + 1] === 0xc0,
    );
    expect(sof).toBeGreaterThan(0);
    for (const [offset, value] of [
      [2, 255],
      [4, 12],
      [9, 1],
    ] as const) {
      const damaged = jpeg.slice();
      damaged[sof + offset] = value;
      expect(() => encodeRasterPdf([{ ...page, jpeg: damaged }], "")).toThrow();
    }
  });
  it("encodes real JPEG bytes in an A4 PDF with byte-correct cross references", () => {
    const result = encodeRasterPdf([page, page], "Card 日本 😀");
    const pdf = text(result);
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain("/MediaBox [0 0 595 842]");
    expect(pdf).toContain("/Count 2");
    expect(pdf).toContain("/Filter /DCTDecode");
    expect(pdf).toContain("/ColorSpace /DeviceRGB /BitsPerComponent 8");
    expect(pdf).toContain(
      "/Title <FEFF0043006100720064002065E5672C0020D83DDE00>",
    );
    const start = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    expect(pdf.slice(start, start + 4)).toBe("xref");
    const lines = pdf.slice(start).split("\n");
    const count = Number(lines[1]?.split(" ")[1]);
    for (let id = 1; id < count; id++) {
      const offset = Number(lines[id + 2]?.slice(0, 10));
      expect(pdf.slice(offset).startsWith(`${id} 0 obj\n`)).toBe(true);
    }
    const marker = new TextEncoder().encode(
      ` /Length ${jpeg.length} >>\nstream\n`,
    );
    let images = 0;
    for (let i = 0; i < result.length; i++) {
      if (marker.every((byte, j) => result[i + j] === byte)) {
        expect(
          result.slice(i + marker.length, i + marker.length + jpeg.length),
        ).toEqual(jpeg);
        images++;
      }
    }
    expect(images).toBe(2);
    expect(pdf.endsWith("%%EOF\n")).toBe(true);
    expect(encodeRasterPdf([page, page], "Card 日本 😀")).toEqual(result);
  });
});
