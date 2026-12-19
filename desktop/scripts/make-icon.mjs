// Renders the RNDM pixel monogram into a multi-resolution Windows .ico.
// Usage: node scripts/make-icon.mjs   (run from the RNDM folder)
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(here, "..");
const repoRoot = path.resolve(desktopDir, "..");
const webDir = path.join(repoRoot, "web");
const svgPath = path.join(webDir, "apps", "web", "src", "assets", "rndm95-mark.svg");
const outPath = path.join(desktopDir, "RNDM.Desktop", "Assets", "rndm.ico");
const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];

const require = createRequire(path.join(webDir, "package.json"));
const { chromium } = require("playwright");

const svg = fs.readFileSync(svgPath, "utf8");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const pngs = await page.evaluate(
    async ({ svg, sizes }) => {
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await img.decode();
      // Pixel-exact 16x16 master from the crispEdges SVG.
      const master = document.createElement("canvas");
      master.width = 16;
      master.height = 16;
      const mctx = master.getContext("2d");
      mctx.imageSmoothingEnabled = false;
      mctx.drawImage(img, 0, 0, 16, 16);
      const out = [];
      for (const size of sizes) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const ctx = c.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(master, 0, 0, size, size);
        out.push({
          size,
          png: c.toDataURL("image/png").split(",")[1],
        });
      }
      return out;
    },
    { svg, sizes },
  );

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  const blobs = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, png } of pngs) {
    const buf = Buffer.from(png, "base64");
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    entries.push(e);
    blobs.push(buf);
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.concat([header, ...entries, ...blobs]));
  console.log(`Wrote ${outPath} (${sizes.join(", ")} px)`);
} finally {
  await browser.close();
}
