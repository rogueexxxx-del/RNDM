export type SavedNote = {
  id: string;
  title: string;
  text: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
};
export type StorageErrorCode =
  | "validation"
  | "corrupt"
  | "conflict"
  | "unavailable"
  | "quota"
  | "abort"
  | "blocked"
  | "closed";
export class StorageError extends Error {
  constructor(
    public readonly code: StorageErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "StorageError";
  }
}
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail = (message: string): never => {
  throw new StorageError("validation", message);
};
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return fail("Expected an object");
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, expected: string[]) {
  if (
    Object.keys(value).length !== expected.length ||
    expected.some((key) => !Object.hasOwn(value, key))
  )
    fail("Unexpected or missing fields");
}
function content(title: unknown, text: unknown) {
  if (typeof title !== "string" || !title.trim() || title.length > 120)
    fail("Title must be nonblank and at most 120 characters");
  if (typeof text !== "string" || text.length > 20_000)
    fail("Text must be at most 20000 characters");
}
function id(value: unknown): asserts value is string {
  if (typeof value !== "string" || !uuid.test(value)) fail("Invalid UUID");
}
function timestamp(value: unknown): asserts value is string {
  if (
    typeof value !== "string" ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString() !== value
  )
    fail("Invalid ISO timestamp");
}
function validateNote(value: unknown): SavedNote {
  const n = record(value);
  keys(n, ["id", "title", "text", "revision", "createdAt", "updatedAt"]);
  id(n.id);
  content(n.title, n.text);
  timestamp(n.createdAt);
  timestamp(n.updatedAt);
  if (
    !Number.isSafeInteger(n.revision) ||
    (n.revision as number) < 1 ||
    n.updatedAt < n.createdAt
  )
    fail("Invalid note revision or timestamp order");
  return {
    id: n.id,
    title: n.title as string,
    text: n.text as string,
    revision: n.revision as number,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  };
}
type Project = {
  id: string;
  schemaVersion: 1;
  title: string;
  createdAt: string;
  updatedAt: string;
  assetIds: string[];
  boardIds: never[];
  settings: Record<string, never>;
};
type NoteAsset = {
  id: string;
  projectId: string;
  kind: "note";
  revision: number;
  payload: { text: string };
  dependencies: never[];
  provenance: { source: "scratchpad" };
  thumbnailRef: null;
};
function storedNote(projectValue: unknown, assetValue: unknown): SavedNote {
  try {
    const p = record(projectValue);
    const a = record(assetValue);
    keys(p, [
      "id",
      "schemaVersion",
      "title",
      "createdAt",
      "updatedAt",
      "assetIds",
      "boardIds",
      "settings",
    ]);
    keys(a, [
      "id",
      "projectId",
      "kind",
      "revision",
      "payload",
      "dependencies",
      "provenance",
      "thumbnailRef",
    ]);
    id(a.id);
    if (
      p.schemaVersion !== 1 ||
      !Array.isArray(p.assetIds) ||
      p.assetIds.length !== 1 ||
      p.assetIds[0] !== a.id ||
      a.projectId !== p.id ||
      a.kind !== "note" ||
      !Array.isArray(p.boardIds) ||
      p.boardIds.length ||
      !Array.isArray(a.dependencies) ||
      a.dependencies.length ||
      a.thumbnailRef !== null
    )
      fail("Invalid project/asset relationship");
    keys(record(p.settings), []);
    keys(record(a.provenance), ["source"]);
    if (record(a.provenance).source !== "scratchpad")
      fail("Invalid provenance");
    const payload = record(a.payload);
    keys(payload, ["text"]);
    return validateNote({
      id: p.id,
      title: p.title,
      text: payload.text,
      revision: a.revision,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    });
  } catch (cause) {
    throw new StorageError("corrupt", "Stored Scratchpad project is invalid", {
      cause,
    });
  }
}
function storageFailure(cause: unknown): StorageError {
  if (cause instanceof StorageError) return cause;
  const name =
    cause instanceof Error || cause instanceof DOMException ? cause.name : "";
  const code =
    name === "QuotaExceededError"
      ? "quota"
      : name === "AbortError"
        ? "abort"
        : "unavailable";
  return new StorageError(
    code,
    `Storage operation failed (${name || "unknown error"})`,
    { cause },
  );
}
export type SaveNoteInput = {
  id?: string;
  title: string;
  text: string;
  expectedRevision?: number;
};
export class NoteRepository {
  private connection: Promise<IDBDatabase> | undefined;
  private database: IDBDatabase | undefined;
  private closed = false;
  constructor(private readonly databaseName = "rndm-scratchpad") {}
  close(): void {
    this.closed = true;
    this.database?.close();
  }
  private open(): Promise<IDBDatabase> {
    if (this.closed)
      return Promise.reject(new StorageError("closed", "Repository is closed"));
    if (this.connection) return this.connection;
    this.connection = new Promise((resolve, reject) => {
      try {
        if (!globalThis.indexedDB)
          throw new StorageError("unavailable", "IndexedDB is unavailable");
        const request = globalThis.indexedDB.open(this.databaseName, 1);
        let blocked = false;
        request.onupgradeneeded = () => {
          request.result.createObjectStore("projects", { keyPath: "id" });
          request.result.createObjectStore("assets", { keyPath: "id" });
        };
        request.onblocked = () => {
          blocked = true;
          reject(
            new StorageError(
              "blocked",
              "Database open is blocked by another connection",
            ),
          );
        };
        request.onerror = () => reject(storageFailure(request.error));
        request.onsuccess = () => {
          const db = request.result;
          if (blocked || this.closed) {
            db.close();
            reject(
              new StorageError("closed", "Repository is closed or blocked"),
            );
            return;
          }
          this.database = db;
          db.onversionchange = () => this.close();
          resolve(db);
        };
      } catch (cause) {
        reject(storageFailure(cause));
      }
    });
    return this.connection;
  }
  private async transact<T>(
    mode: IDBTransactionMode,
    operation: (
      projects: IDBObjectStore,
      assets: IDBObjectStore,
      result: (value: T) => void,
      reject: (cause: unknown) => void,
    ) => void,
  ): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      try {
        const tx = db.transaction(["projects", "assets"], mode);
        let value: T;
        let failure: unknown;
        const stop = (cause: unknown) => {
          failure = cause;
          tx.abort();
        };
        tx.oncomplete = () => resolve(value);
        tx.onabort = () =>
          reject(
            storageFailure(
              failure ??
                tx.error ??
                new DOMException("Transaction aborted", "AbortError"),
            ),
          );
        tx.onerror = (event) => {
          failure ??= (event.target as IDBRequest | null)?.error ?? tx.error;
        };
        operation(
          tx.objectStore("projects"),
          tx.objectStore("assets"),
          (result) => {
            value = result;
          },
          stop,
        );
      } catch (cause) {
        reject(storageFailure(cause));
      }
    });
  }
  async list(): Promise<SavedNote[]> {
    return this.transact("readonly", (projects, assets, done, stop) => {
      const p = projects.getAll();
      const a = assets.getAll();
      let ready = 0;
      const finish = () => {
        if (++ready !== 2) return;
        try {
          const projectRecords = p.result as unknown[];
          const assetRecords = a.result as unknown[];
          const notes = projectRecords.map((value) => {
            const project = record(value);
            const ids = project.assetIds;
            const asset = assetRecords.find(
              (candidate) =>
                record(candidate).id ===
                (Array.isArray(ids) ? ids[0] : undefined),
            );
            return storedNote(value, asset);
          });
          if (
            assetRecords.length !== notes.length ||
            new Set(projectRecords.map((value) => record(value).id)).size !==
              notes.length
          )
            throw new StorageError(
              "corrupt",
              "Orphan or duplicate project assets",
            );
          done(
            notes.sort(
              (a, b) =>
                b.updatedAt.localeCompare(a.updatedAt) ||
                a.id.localeCompare(b.id),
            ),
          );
        } catch (cause) {
          stop(
            cause instanceof StorageError && cause.code === "corrupt"
              ? cause
              : new StorageError("corrupt", "Invalid stored records", {
                  cause,
                }),
          );
        }
      };
      p.onsuccess = finish;
      a.onsuccess = finish;
    });
  }
  async load(noteId: string): Promise<SavedNote | undefined> {
    id(noteId);
    return this.transact("readonly", (projects, assets, done, stop) => {
      const request = projects.get(noteId);
      request.onsuccess = () => {
        if (request.result === undefined) {
          done(undefined);
          return;
        }
        try {
          const project = record(request.result);
          const ids = project.assetIds;
          if (
            !Array.isArray(ids) ||
            ids.length !== 1 ||
            typeof ids[0] !== "string"
          )
            throw new StorageError("corrupt", "Invalid asset reference");
          const asset = assets.get(ids[0]);
          asset.onsuccess = () => {
            try {
              done(storedNote(project, asset.result));
            } catch (cause) {
              stop(cause);
            }
          };
        } catch (cause) {
          stop(new StorageError("corrupt", "Invalid project", { cause }));
        }
      };
    });
  }
  async save(input: SaveNoteInput): Promise<SavedNote> {
    content(input.title, input.text);
    if (input.id !== undefined) id(input.id);
    if (input.id === undefined && input.expectedRevision !== undefined)
      fail("New notes cannot have an expected revision");
    if (
      input.id !== undefined &&
      (!Number.isSafeInteger(input.expectedRevision) ||
        (input.expectedRevision ?? 0) < 1)
    )
      fail("Updating a note requires its expectedRevision");
    let projectId: string;
    let assetId: string;
    try {
      projectId = input.id ?? globalThis.crypto.randomUUID();
      assetId = globalThis.crypto.randomUUID();
    } catch (cause) {
      throw new StorageError(
        "unavailable",
        "Secure UUID generation is unavailable",
        { cause },
      );
    }
    return this.transact("readwrite", (projects, assets, done, stop) => {
      const write = (previous?: SavedNote, previousAssetId?: string) => {
        try {
          const now = new Date().toISOString();
          const note = validateNote({
            id: projectId,
            title: input.title,
            text: input.text,
            revision: previous ? previous.revision + 1 : 1,
            createdAt: previous?.createdAt ?? now,
            updatedAt:
              previous && previous.updatedAt > now ? previous.updatedAt : now,
          });
          const project: Project = {
            id: projectId,
            schemaVersion: 1,
            title: note.title,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
            assetIds: [previousAssetId ?? assetId],
            boardIds: [],
            settings: {},
          };
          const asset: NoteAsset = {
            id: previousAssetId ?? assetId,
            projectId,
            kind: "note",
            revision: note.revision,
            payload: { text: note.text },
            dependencies: [],
            provenance: { source: "scratchpad" },
            thumbnailRef: null,
          };
          if (previous) {
            projects.put(project);
            assets.put(asset);
          } else {
            projects.add(project);
            assets.add(asset);
          }
          done(note);
        } catch (cause) {
          stop(cause);
        }
      };
      if (input.id === undefined) {
        write();
        return;
      }
      const request = projects.get(projectId);
      request.onsuccess = () => {
        try {
          if (!request.result)
            throw new StorageError("conflict", "The note no longer exists");
          const p = record(request.result);
          const ids = p.assetIds;
          if (
            !Array.isArray(ids) ||
            ids.length !== 1 ||
            typeof ids[0] !== "string"
          )
            throw new StorageError("corrupt", "Invalid asset reference");
          const existingAssetId = ids[0];
          const asset = assets.get(existingAssetId);
          asset.onsuccess = () => {
            try {
              const previous = storedNote(p, asset.result);
              if (previous.revision !== input.expectedRevision)
                throw new StorageError(
                  "conflict",
                  "Note changed since it was loaded; reopen before saving",
                );
              write(previous, existingAssetId);
            } catch (cause) {
              stop(cause);
            }
          };
        } catch (cause) {
          stop(
            cause instanceof StorageError
              ? cause
              : new StorageError("corrupt", "Invalid project", { cause }),
          );
        }
      };
    });
  }
}
export const NOTE_BACKUP_MAX_BYTES = 128 * 1024;
export function exportNoteBackup(note: SavedNote): string {
  return JSON.stringify(
    { format: "rndm-note", version: 1, note: validateNote(note) },
    null,
    2,
  );
}
export function parseNoteBackup(raw: string): SavedNote {
  if (
    typeof raw !== "string" ||
    raw.length > NOTE_BACKUP_MAX_BYTES ||
    new TextEncoder().encode(raw).byteLength > NOTE_BACKUP_MAX_BYTES
  )
    fail("Backup exceeds 128 KiB");
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return fail("Backup is not valid JSON");
  }
  const backup = record(value);
  keys(backup, ["format", "version", "note"]);
  if (backup.format !== "rndm-note" || backup.version !== 1)
    fail("Unsupported note backup format or version");
  return validateNote(backup.note);
}

export * from "./projects";
