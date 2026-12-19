import { describe, expect, it } from "vitest";
import {
  createFormDocument,
  DEFAULT_FORM,
  FORM_MODES,
  formSnapshot,
  formSvg,
  generateForm,
  parseFormDocument,
} from "./index";

describe("FORM v1 geometry", () => {
  it("applies bounded ordered effects without changing the editable original", () => {
    const base = createFormDocument(DEFAULT_FORM);
    const effects = [
      { kind: "translateX" as const, amount: 50, enabled: true },
      { kind: "rotate" as const, amount: 90, enabled: true },
    ];
    const doc = createFormDocument(DEFAULT_FORM, {}, effects);
    const rendered = formSvg(doc);
    expect(rendered).not.toBe(formSvg(base));
    expect(rendered).not.toBe(
      formSvg(createFormDocument(DEFAULT_FORM, {}, [...effects].reverse())),
    );
    expect(
      formSvg(
        createFormDocument(
          DEFAULT_FORM,
          {},
          effects.map((e) => ({ ...e, enabled: false })),
        ),
      ),
    ).toBe(formSvg(base));
    expect(doc.output).toEqual(base.output);
    expect(parseFormDocument(doc)).toEqual(doc);
    expect(() =>
      createFormDocument(DEFAULT_FORM, {}, Array(9).fill(effects[0])),
    ).toThrow();
    expect(() =>
      createFormDocument(DEFAULT_FORM, {}, [
        { kind: "scale", amount: 100, enabled: true },
      ]),
    ).toThrow();
  });
  it("replays locked seed and fields, records actual snapshots and refuses full history", () => {
    const doc = createFormDocument(DEFAULT_FORM, {
      count: true,
      color: true,
      mode: true,
    });
    const a = generateForm(doc, "next seed");
    expect(a.inputs.seed).toBe("next seed");
    expect(a.inputs.count).toBe(doc.inputs.count);
    expect(a.inputs.color).toBe(doc.inputs.color);
    expect(a.inputs.mode).toBe(doc.inputs.mode);
    expect(a.history).toEqual([formSnapshot(doc)]);
    const locked = { ...doc, seedLocked: true };
    expect(generateForm(locked, "ignored").inputs).toEqual(
      generateForm(locked, "other").inputs,
    );
    expect(() =>
      generateForm(
        { ...doc, history: Array(50).fill(formSnapshot(doc)) },
        "no",
      ),
    ).toThrow(/History/);
    expect(parseFormDocument(a)).toEqual(a);
  });
  it("rejects unsafe inputs and only opens fully validated resolved documents", () => {
    const doc = createFormDocument(DEFAULT_FORM);
    expect(parseFormDocument(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    for (const patch of [
      { count: 513 },
      { count: 1.5 },
      { scale: Infinity },
      { seed: "" },
      { color: 'red" onload="x' },
      { mode: "unknown" },
    ]) {
      expect(() =>
        createFormDocument({
          ...DEFAULT_FORM,
          ...patch,
        } as typeof DEFAULT_FORM),
      ).toThrow();
    }
    for (const patch of [
      { version: "form-v2" },
      { history: new Array(51).fill(doc) },
      { extra: true },
      { output: { width: 640, height: 640, paths: [] } },
      { locks: { notAField: true } },
    ]) {
      expect(parseFormDocument({ ...doc, ...patch })).toBeNull();
    }
    expect(parseFormDocument(null)).toBeNull();
    expect(
      parseFormDocument({
        ...doc,
        output: {
          ...doc.output,
          paths: [{ closed: true, points: [[Infinity, 0]] }],
        },
      }),
    ).toBeNull();
  });
  it("replays every initial mode with distinct bounded original SVG", () => {
    const outputs = FORM_MODES.map((mode) => {
      const a = createFormDocument({
        ...DEFAULT_FORM,
        mode,
        seed: "literal seed",
      });
      expect(a).toEqual(
        createFormDocument({ ...DEFAULT_FORM, mode, seed: "literal seed" }),
      );
      expect(a.output.paths.length).toBeGreaterThan(0);
      expect(a.output.paths.length).toBeLessThanOrEqual(512);
      const svg = formSvg(a);
      expect(svg).toContain("<svg");
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
      return svg;
    });
    expect(new Set(outputs).size).toBe(FORM_MODES.length);
  });
});
