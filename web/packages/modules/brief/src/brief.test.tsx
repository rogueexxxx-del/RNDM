import { expect, it } from "vitest";
import { DELIVERABLES, DISCIPLINES, generateBrief } from "./index";

it("generates all fields deterministically with valid deliverables", () => {
  for (const discipline of DISCIPLINES) {
    const input = { seed: "fixture", mode: "realistic" as const, discipline };
    const a = generateBrief(input);
    expect(a).toEqual(generateBrief(input));
    expect(a.ok).toBe(true);
    if (a.ok) {
      expect(Object.keys(a.output)).toHaveLength(17);
      expect(DELIVERABLES[discipline]).toContain(a.output.deliverables);
    }
  }
});
it("varies unlocked concepts, objectives and positioning across seeds", () => {
  const outputs = Array.from({ length: 24 }, (_, i) =>
    generateBrief({
      seed: `variation-${i}`,
      mode: "realistic",
      discipline: "branding",
    }),
  );
  for (const field of ["concept", "objective", "positioning"] as const) {
    const values = outputs.map((result) => {
      if (!result.ok) throw new Error(result.error);
      return result.output[field];
    });
    expect(new Set(values).size).toBeGreaterThan(1);
  }
});

it("retains edited locks and rejects incompatible locks", () => {
  const input = {
    seed: "x",
    mode: "custom" as const,
    discipline: "poster" as const,
  };
  const a = generateBrief(input, { name: "Edited name" });
  expect(a.ok && a.output.name).toBe("Edited name");
  expect(generateBrief(input, { deliverables: "Website" }).ok).toBe(false);
  expect(
    generateBrief(input, { constraints: "full color", palette: "monochrome" })
      .ok,
  ).toBe(false);
});
