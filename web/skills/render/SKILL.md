---
name: rndm-render
description: Creative rendering and export
---
# Creative rendering and export
Choose SVG for vectors, Canvas/WebGL for raster. Preserve originals, units, color space and non-destructive parameters. Bound work, cancel workers, release GPU resources. Validate exports in independent viewers; document rasterization and font licensing.
For offline PNG/PDF document exports, capture a stable document snapshot, wrap complete text with grapheme-safe handling, paginate rather than truncate, bound characters/page count/image dimensions, and release canvases after encoding. Label image-based PDFs explicitly as rasterized with no selectable text or embedded fonts. Verify actual browser download bytes across engines, then open PDFs with an independent parser and renderer (pypdf/PDFium), inspect first/final pages and Unicode metadata, and decode PNGs independently. Header or filename checks alone do not prove a valid complete export. Keep optional QA reader dependencies separate from the application's runtime bundle.
