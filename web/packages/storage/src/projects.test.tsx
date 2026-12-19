import { describe, expect, it } from "vitest";
import { type ProjectBundle, validateProjectBundle } from "./projects";

function fixture(): ProjectBundle {
  const p = crypto.randomUUID(),
    a = crypto.randomUUID(),
    e = crypto.randomUUID(),
    now = new Date().toISOString();
  return {
    project: {
      id: p,
      schemaVersion: 2,
      title: "Snapshot",
      createdAt: now,
      updatedAt: now,
      assetIds: [a],
      boardIds: [],
      settings: { seed: 0 },
    },
    assets: [
      {
        id: a,
        projectId: p,
        kind: "word",
        revision: 1,
        payload: { text: "word" },
        dependencies: [],
        provenance: null,
        thumbnailRef: null,
      },
    ],
    experiments: [
      {
        id: e,
        projectId: p,
        module: "word",
        engineVersion: "1",
        datasetVersion: "1",
        seed: 0,
        inputs: {},
        locks: {},
        output: { text: "word" },
        parentId: null,
        createdAt: now,
      },
    ],
  };
}
describe("project staging validation", () => {
  it.each(["color", "grid", "type", "form"])(
    "round-trips %s snapshots without changing their seed",
    (kind) => {
      const bundle = fixture();
      (bundle.assets[0] as unknown as { kind: string }).kind = kind;
      (bundle.experiments[0] as unknown as { module: string }).module = kind;
      const experiment = bundle.experiments[0];
      if (!experiment) throw new Error("Missing fixture");
      experiment.seed = "Amber Finch Grove";
      const copy = validateProjectBundle(bundle);
      expect(copy.assets[0]?.kind).toBe(kind);
      expect(copy.experiments[0]?.seed).toBe("Amber Finch Grove");
    },
  );
  it("returns detached JSON data", () => {
    const b = fixture(),
      copy = validateProjectBundle(b);
    copy.project.title = "Changed";
    expect(b.project.title).toBe("Snapshot");
  });
  it.each([undefined, NaN, Infinity, () => 0, new Date(), new Map()])(
    "rejects non JSON payload %s",
    (value) => {
      const b = fixture();
      (b.assets[0] as unknown as { payload: unknown }).payload = value;
      expect(() => validateProjectBundle(b)).toThrow();
    },
  );
  it("rejects sparse JSON arrays rather than silently filling holes", () => {
    const b = fixture();
    b.project.settings = Array(2);
    expect(() => validateProjectBundle(b)).toThrow();
  });
  it("rejects symbol object keys rather than silently dropping them", () => {
    const b = fixture();
    b.project.settings = Object.assign(
      { seed: 0 },
      { [Symbol("secret")]: "lost" },
    );
    expect(() => validateProjectBundle(b)).toThrow();
  });
  it("rejects invalid kinds and missing project references", () => {
    const b = fixture();
    Object.assign(b.assets[0] as object, { kind: "blob" });
    expect(() => validateProjectBundle(b)).toThrow();
    const c = fixture();
    Object.assign(c.assets[0] as object, { projectId: crypto.randomUUID() });
    expect(() => validateProjectBundle(c)).toThrow();
  });
  it("rejects parent cycles and missing experiment references", () => {
    const b = fixture();
    const e = b.experiments[0];
    if (!e) throw new Error("fixture");
    e.parentId = e.id;
    expect(() => validateProjectBundle(b)).toThrow();
    e.parentId = crypto.randomUUID();
    expect(() => validateProjectBundle(b)).toThrow();
  });
  it("bounds bytes and snapshot count without pruning", () => {
    const b = fixture();
    b.project.settings = "x".repeat(8 * 1024 * 1024);
    expect(() => validateProjectBundle(b)).toThrow(/8 MiB/);
    expect(b.assets).toHaveLength(1);
    const c = fixture();
    c.experiments = Array(1001).fill(c.experiments[0]);
    expect(() => validateProjectBundle(c)).toThrow(/count limit/);
  });
});
