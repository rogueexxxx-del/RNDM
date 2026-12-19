import { expect, it } from "vitest";
import { DEFAULT_GRID } from "../../../engines/geometry/src/index";
import {
  createGridDocument,
  gridCss,
  gridSvg,
  parseGridDocument,
  rouletteGrid,
} from "./index";

it("round trips validated resolved geometry and rejects tampering", () => {
  const doc = createGridDocument(DEFAULT_GRID, {});
  expect(parseGridDocument(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  expect(parseGridDocument({ ...doc, output: {} })).toBeNull();
  expect(gridSvg(doc.output)).toContain("<svg");
  expect(gridCss(doc)).toContain("grid-template-columns");
});
it("rejects malformed lock containers and unsupported lock keys", () => {
  const doc = createGridDocument(DEFAULT_GRID, {});
  expect(parseGridDocument({ ...doc, locks: [] })).toBeNull();
  expect(parseGridDocument({ ...doc, locks: { toString: true } })).toBeNull();
  expect(parseGridDocument({ ...doc, locks: { width: "true" } })).toBeNull();
  expect(
    parseGridDocument({ ...doc, history: [{ ...doc, output: {} }] }),
  ).toBeNull();
});
it("roulette is deterministic and preserves locked fields", () => {
  const a = rouletteGrid(
    DEFAULT_GRID,
    { columns: true, marginLeft: true },
    "mint-window",
  );
  expect(a).toEqual(
    rouletteGrid(
      DEFAULT_GRID,
      { columns: true, marginLeft: true },
      "mint-window",
    ),
  );
  expect(a.columns).toBe(DEFAULT_GRID.columns);
  expect(a.marginLeft).toBe(DEFAULT_GRID.marginLeft);
  expect(() => createGridDocument(a, {})).not.toThrow();
});
