export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };
export type AssetKind =
  | "note"
  | "brief"
  | "word"
  | "color"
  | "grid"
  | "type"
  | "form"
  | "board";
export interface Project {
  id: string;
  schemaVersion: 2;
  title: string;
  createdAt: string;
  updatedAt: string;
  assetIds: string[];
  boardIds: string[];
  settings: JsonValue;
}
interface AssetBase {
  id: string;
  projectId: string;
  revision: number;
  payload: JsonValue;
  dependencies: string[];
  provenance: JsonValue;
  thumbnailRef: null;
}
export type Asset = AssetBase &
  (
    | { kind: "note" }
    | { kind: "brief" }
    | { kind: "word" }
    | { kind: "color" }
    | { kind: "grid" }
    | { kind: "type" }
    | { kind: "form" }
    | { kind: "board" }
  );
export interface Experiment {
  id: string;
  projectId: string;
  module: "brief" | "word" | "color" | "grid" | "type" | "form" | "board";
  engineVersion: string;
  datasetVersion: string;
  seed: string | number;
  inputs: JsonValue;
  locks: JsonValue;
  output: JsonValue;
  parentId: string | null;
  createdAt: string;
}
export interface ProjectBundle {
  project: Project;
  assets: Asset[];
  experiments: Experiment[];
}
export interface SaveProjectInput {
  title: string;
  kind: AssetKind;
  payload: JsonValue;
  experiment?: Omit<Experiment, "id" | "projectId" | "createdAt">;
}
export const PROJECT_LIMITS = {
  bytes: 8 * 1024 * 1024,
  assets: 256,
  experiments: 1000,
  projects: 1000,
} as const;
export class ProjectStorageError extends Error {
  constructor(
    public readonly code:
      | "corrupt"
      | "quota"
      | "abort"
      | "unavailable"
      | "limit",
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ProjectStorageError";
  }
}
function bad(message: string): never {
  throw new ProjectStorageError("corrupt", message);
}
function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) bad("Expected object");
  return v as Record<string, unknown>;
}
function text(v: unknown, max = 256): asserts v is string {
  if (typeof v !== "string" || !v.length || v.length > max) bad("Invalid text");
}
function id(v: unknown): asserts v is string {
  if (
    typeof v !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      v,
    )
  )
    bad("Invalid UUID");
}
function stamp(v: unknown) {
  if (
    typeof v !== "string" ||
    !Number.isFinite(Date.parse(v)) ||
    new Date(v).toISOString() !== v
  )
    bad("Invalid timestamp");
}
function json(v: unknown, depth = 0, seen = new Set<object>()): void {
  if (depth > 64) bad("JSON nesting limit");
  if (v === null || typeof v === "string" || typeof v === "boolean") return;
  if (typeof v === "number" && Number.isFinite(v)) return;
  if (typeof v !== "object" || !v) bad("Non JSON value");
  if (seen.has(v)) bad("Cyclic JSON");
  seen.add(v);
  if (
    !Array.isArray(v) &&
    Object.getPrototypeOf(v) !== Object.prototype &&
    Object.getPrototypeOf(v) !== null
  )
    bad("Non JSON object");
  if (Object.getOwnPropertySymbols(v).length) bad("Symbol JSON keys");
  if (Array.isArray(v)) {
    if (Object.keys(v).length !== v.length)
      bad("Sparse or extended JSON array");
    for (let i = 0; i < v.length; i++)
      if (!Object.hasOwn(v, i)) bad("Sparse JSON array");
  }
  for (const x of Object.values(v)) json(x, depth + 1, seen);
  seen.delete(v);
}
function ids(v: unknown): asserts v is string[] {
  if (!Array.isArray(v) || v.length > PROJECT_LIMITS.experiments)
    bad("Invalid references");
  for (const x of v) id(x);
  if (new Set(v).size !== v.length) bad("Duplicate references");
}
function acyclic(nodes: Map<string, string[]>) {
  const active = new Set<string>(),
    done = new Set<string>();
  function visit(n: string, depth: number) {
    if (depth > 1000 || active.has(n)) bad("Reference cycle");
    if (done.has(n)) return;
    active.add(n);
    for (const ref of nodes.get(n) ?? []) {
      if (!nodes.has(ref)) bad("Missing reference");
      visit(ref, depth + 1);
    }
    active.delete(n);
    done.add(n);
  }
  for (const n of nodes.keys()) visit(n, 0);
}
/** Validates the complete staging bundle before persistence; returns a detached copy. */
export function validateProjectBundle(value: unknown): ProjectBundle {
  json(value);
  const raw = JSON.stringify(value);
  if (new TextEncoder().encode(raw).length > PROJECT_LIMITS.bytes)
    throw new ProjectStorageError("limit", "Snapshot exceeds 8 MiB");
  const b = record(value),
    p = record(b.project);
  id(p.id);
  if (p.schemaVersion !== 2) bad("Unsupported project schema");
  text(p.title);
  stamp(p.createdAt);
  stamp(p.updatedAt);
  ids(p.assetIds);
  ids(p.boardIds);
  if (p.boardIds.length) bad("Unsupported board reference");
  if (!("settings" in p)) bad("Missing settings");
  if (
    !Array.isArray(b.assets) ||
    !Array.isArray(b.experiments) ||
    b.assets.length > PROJECT_LIMITS.assets ||
    b.experiments.length > PROJECT_LIMITS.experiments
  )
    bad("Snapshot count limit");
  const all = new Set<string>([p.id]),
    assetGraph = new Map<string, string[]>(),
    experimentGraph = new Map<string, string[]>();
  for (const a0 of b.assets) {
    const a = record(a0);
    id(a.id);
    if (all.has(a.id)) bad("Duplicate ID");
    all.add(a.id);
    if (a.projectId !== p.id) bad("Unknown project reference");
    if (
      ![
        "note",
        "brief",
        "word",
        "color",
        "grid",
        "type",
        "form",
        "board",
      ].includes(String(a.kind))
    )
      bad("Unsupported asset kind");
    if (!Number.isSafeInteger(a.revision) || Number(a.revision) < 1)
      bad("Invalid revision");
    ids(a.dependencies);
    if (!("payload" in a) || !("provenance" in a) || a.thumbnailRef !== null)
      bad("Invalid asset data");
    assetGraph.set(a.id, a.dependencies);
  }
  if (
    p.assetIds.length !== assetGraph.size ||
    p.assetIds.some((x) => !assetGraph.has(x))
  )
    bad("Asset index mismatch");
  acyclic(assetGraph);
  for (const e0 of b.experiments) {
    const e = record(e0);
    id(e.id);
    if (all.has(e.id)) bad("Duplicate ID");
    all.add(e.id);
    if (e.projectId !== p.id) bad("Unknown experiment project");
    if (
      !["brief", "word", "color", "grid", "type", "form", "board"].includes(
        String(e.module),
      )
    )
      bad("Unsupported module");
    text(e.engineVersion);
    text(e.datasetVersion);
    if (typeof e.seed !== "string" && typeof e.seed !== "number")
      bad("Invalid seed");
    if (typeof e.seed === "string" && e.seed.length > 1024)
      bad("Seed too long");
    stamp(e.createdAt);
    for (const k of ["inputs", "locks", "output"])
      if (!(k in e)) bad("Missing experiment snapshot");
    if (e.parentId !== null) id(e.parentId);
    experimentGraph.set(
      e.id,
      e.parentId === null ? [] : [e.parentId as string],
    );
  }
  acyclic(experimentGraph);
  return JSON.parse(raw) as ProjectBundle;
}
function mappedError(error: unknown): ProjectStorageError {
  if (error instanceof ProjectStorageError) return error;
  const name = error instanceof DOMException ? error.name : "";
  return new ProjectStorageError(
    name === "QuotaExceededError"
      ? "quota"
      : name === "AbortError"
        ? "abort"
        : "unavailable",
    error instanceof Error ? error.message : "IndexedDB failure",
    { cause: error },
  );
}
const stores = ["projects", "assets", "experiments"] as const;
export class ProjectRepository {
  private database: Promise<IDBDatabase> | undefined;
  private open(): Promise<IDBDatabase> {
    if (this.database) return this.database;
    this.database = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new ProjectStorageError("unavailable", "IndexedDB unavailable"));
        return;
      }
      const request = indexedDB.open("rndm-projects", 2);
      let migrationError: unknown;
      let blocked = false;
      request.onupgradeneeded = () => {
        const db = request.result,
          tx = request.transaction;
        if (!tx) {
          reject(
            new ProjectStorageError("abort", "Missing upgrade transaction"),
          );
          return;
        }
        if (blocked) {
          tx.abort();
          return;
        }
        for (const s of stores)
          if (!db.objectStoreNames.contains(s))
            db.createObjectStore(s, { keyPath: "id" });
        // All reads and version conversion run inside the native versionchange transaction.
        const projects = tx.objectStore("projects").getAll(),
          assets = tx.objectStore("assets").getAll();
        let pending = 2;
        const finish = () => {
          if (--pending) return;
          try {
            for (const original of projects.result as Record<
              string,
              unknown
            >[]) {
              if (original.schemaVersion !== 1)
                bad("Unsupported v1 record schema");
              const migrated = { ...original, schemaVersion: 2 };
              validateProjectBundle({
                project: migrated,
                assets: (assets.result as Asset[]).filter(
                  (a) => a.projectId === original.id,
                ),
                experiments: [],
              });
              tx.objectStore("projects").put(migrated);
            }
            for (const a of assets.result as Asset[])
              if (
                !(projects.result as Project[]).some(
                  (p) => p.id === a.projectId,
                )
              )
                bad("Orphan v1 asset");
          } catch (e) {
            migrationError = e;
            tx.abort();
          }
        };
        projects.onsuccess = finish;
        assets.onsuccess = finish;
      };
      request.onerror = () => {
        this.database = undefined;
        reject(mappedError(migrationError ?? request.error));
      };
      request.onblocked = () => {
        blocked = true;
        this.database = undefined;
        reject(
          new ProjectStorageError(
            "unavailable",
            "Database upgrade blocked: close other tabs",
          ),
        );
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) {
          db.close();
          return;
        }
        db.onversionchange = () => {
          db.close();
          this.database = undefined;
        };
        resolve(db);
      };
    });
    return this.database;
  }
  async list(): Promise<Project[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([...stores], "readonly"),
        p = tx.objectStore("projects").getAll(),
        a = tx.objectStore("assets").getAll(),
        e = tx.objectStore("experiments").getAll();
      tx.oncomplete = () => {
        try {
          const known = new Set(
            (p.result as Project[]).map((project) => project.id),
          );
          if (
            [...(a.result as Asset[]), ...(e.result as Experiment[])].some(
              (item) => !known.has(item.projectId),
            )
          )
            bad("Orphan project data");
          resolve(
            (p.result as Project[]).map(
              (project) =>
                validateProjectBundle({
                  project,
                  assets: (a.result as Asset[]).filter(
                    (x) => x.projectId === project.id,
                  ),
                  experiments: (e.result as Experiment[]).filter(
                    (x) => x.projectId === project.id,
                  ),
                }).project,
            ),
          );
        } catch (error) {
          reject(error);
        }
      };
      tx.onabort = () => reject(mappedError(tx.error));
    });
  }
  async load(projectId: string): Promise<ProjectBundle | undefined> {
    id(projectId);
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([...stores], "readonly"),
        p = tx.objectStore("projects").get(projectId),
        a = tx.objectStore("assets").getAll(),
        e = tx.objectStore("experiments").getAll();
      tx.oncomplete = () => {
        try {
          resolve(
            p.result === undefined
              ? undefined
              : validateProjectBundle({
                  project: p.result,
                  assets: (a.result as Asset[]).filter(
                    (x) => x.projectId === projectId,
                  ),
                  experiments: (e.result as Experiment[]).filter(
                    (x) => x.projectId === projectId,
                  ),
                }),
          );
        } catch (error) {
          reject(error);
        }
      };
      tx.onabort = () => reject(mappedError(tx.error));
    });
  }
  async save(input: SaveProjectInput): Promise<ProjectBundle> {
    const projectId = crypto.randomUUID(),
      assetId = crypto.randomUUID(),
      now = new Date().toISOString();
    return this.commit(
      validateProjectBundle({
        project: {
          id: projectId,
          schemaVersion: 2,
          title: input.title,
          createdAt: now,
          updatedAt: now,
          assetIds: [assetId],
          boardIds: [],
          settings: input.experiment ? { seed: input.experiment.seed } : {},
        },
        assets: [
          {
            id: assetId,
            projectId,
            kind: input.kind,
            revision: 1,
            payload: input.payload,
            dependencies: [],
            provenance: null,
            thumbnailRef: null,
          },
        ],
        experiments: input.experiment
          ? [
              {
                ...input.experiment,
                id: crypto.randomUUID(),
                projectId,
                createdAt: now,
              },
            ]
          : [],
      }),
    );
  }
  async importBundle(value: ProjectBundle): Promise<ProjectBundle> {
    const b = validateProjectBundle(value),
      map = new Map<string, string>();
    for (const x of [b.project, ...b.assets, ...b.experiments])
      map.set(x.id, crypto.randomUUID());
    const remap = (x: string): string => {
      const mapped = map.get(x);
      if (!mapped) bad("Missing remapped reference");
      return mapped;
    };
    b.project.id = remap(b.project.id);
    b.project.assetIds = b.project.assetIds.map(remap);
    for (const a of b.assets) {
      a.id = remap(a.id);
      a.projectId = b.project.id;
      a.dependencies = a.dependencies.map(remap);
    }
    for (const e of b.experiments) {
      e.id = remap(e.id);
      e.projectId = b.project.id;
      e.parentId = e.parentId === null ? null : remap(e.parentId);
    }
    return this.commit(validateProjectBundle(b));
  }
  private async commit(bundle: ProjectBundle): Promise<ProjectBundle> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([...stores], "readwrite");
      let failure: unknown;
      tx.oncomplete = () => resolve(bundle);
      tx.onabort = () =>
        reject(
          mappedError(
            failure ??
              tx.error ??
              new DOMException("Transaction aborted", "AbortError"),
          ),
        );
      const count = tx.objectStore("projects").count();
      count.onsuccess = () => {
        try {
          if (count.result >= PROJECT_LIMITS.projects)
            throw new ProjectStorageError(
              "limit",
              "Project limit reached; export history before removing data",
            );
          tx.objectStore("projects").add(bundle.project);
          for (const a of bundle.assets) tx.objectStore("assets").add(a);
          for (const e of bundle.experiments)
            tx.objectStore("experiments").add(e);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  }
  close(): void {
    const current = this.database;
    this.database = undefined;
    void current?.then(
      (db) => db.close(),
      () => {},
    );
  }
}
