import { expect, it } from "vitest";
import { DEFAULT_GRID } from "../../../engines/geometry/src/index";
import {
  createGridDocument,
  gridCss,
  gridSvg,
  parseGridDocument,
} from "./index";

it("renders a mirrored facing-page spread without changing single-page geometry", () => {
  const doc = createGridDocument(
    { ...DEFAULT_GRID, bleed: 0, marginLeft: 30, marginRight: 50 },
    {},
  );
  const xml = new DOMParser().parseFromString(
    gridSvg(doc.output, true, true),
    "image/svg+xml",
  );
  expect(xml.documentElement.getAttribute("width")).toBe(
    String(doc.output.width * 2),
  );
  expect(xml.querySelectorAll("g[data-page]")).toHaveLength(2);
  expect(
    xml.querySelector("[data-page=left]")?.getAttribute("transform"),
  ).toContain("scale(-1 1)");
  expect(doc.output.content.x).toBe(30);
});
it("exports responsive tracks and a narrow-viewport fallback", () => {
  const doc = Object.assign(createGridDocument(DEFAULT_GRID, {}), {
    responsiveCss: true,
    facingPages: true,
  });
  const css = gridCss(doc);
  expect(css).toContain("@media");
  expect(css).toContain("max-width: 100%");
  expect(css).toContain(".spread");
  expect(css).toContain("fr");
});
it("validates display options and preserves legacy documents", () => {
  const doc = createGridDocument(DEFAULT_GRID, {});
  expect(parseGridDocument(doc)).not.toBeNull();
  expect(parseGridDocument({ ...doc, facingPages: "yes" })).toBeNull();
  expect(parseGridDocument({ ...doc, responsiveCss: 1 })).toBeNull();
});
