import { describe, expect, it } from "vitest";
import {
  exportNoteBackup,
  NOTE_BACKUP_MAX_BYTES,
  NoteRepository,
  parseNoteBackup,
  StorageError,
} from "./index";

const note = {
  id: "f04e4567-e89b-42d3-a456-426614174000",
  title: "Note",
  text: "hello\nworld",
  revision: 1,
  createdAt: "2026-12-09T10:00:00.000Z",
  updatedAt: "2026-12-09T10:00:00.000Z",
};
describe("note backup", () => {
  it.each([
    { title: " " },
    { title: "x".repeat(121) },
    { text: "x".repeat(20001) },
    { id: "bad" },
    { revision: 0 },
    { revision: 1.5 },
    { createdAt: "yesterday" },
    { updatedAt: "2020-01-01T00:00:00.000Z" },
    { extra: true },
  ])("rejects invalid notes %j", (patch) => {
    expect(() => exportNoteBackup({ ...note, ...patch })).toThrow(StorageError);
    expect(() =>
      parseNoteBackup(
        JSON.stringify({
          format: "rndm-note",
          version: 1,
          note: { ...note, ...patch },
        }),
      ),
    ).toThrow(StorageError);
  });
  it.each([
    "{",
    "null",
    "[]",
    JSON.stringify({ format: "rndm-note", version: 2, note }),
    JSON.stringify({ format: "rndm", version: 1, note }),
    JSON.stringify({ format: "rndm-note", version: 1, note, extra: 1 }),
    "x".repeat(NOTE_BACKUP_MAX_BYTES + 1),
  ])("rejects invalid envelopes %#", (raw) =>
    expect(() => parseNoteBackup(raw)).toThrow(StorageError),
  );
  it("accepts content bounds and empty text", () => {
    expect(
      parseNoteBackup(
        exportNoteBackup({ ...note, title: "x".repeat(120), text: "" }),
      ).text,
    ).toBe("");
    expect(
      parseNoteBackup(exportNoteBackup({ ...note, text: "x".repeat(20000) }))
        .text,
    ).toHaveLength(20000);
  });
  it("checks UTF-8 bytes before parsing", () =>
    expect(() => parseNoteBackup("😀".repeat(40000))).toThrow("128 KiB"));
  it("validates saves before opening storage", async () => {
    const repository = new NoteRepository();
    await expect(
      repository.save({ title: " ", text: "" }),
    ).rejects.toMatchObject({ code: "validation" });
    await expect(
      repository.save({ title: "ok", text: "", expectedRevision: 1 }),
    ).rejects.toMatchObject({ code: "validation" });
    await expect(repository.load("bad")).rejects.toMatchObject({
      code: "validation",
    });
    repository.close();
  });
  it("reports unavailable IndexedDB and explicit close", async () => {
    const repository = new NoteRepository();
    await expect(repository.list()).rejects.toMatchObject({
      code: "unavailable",
    });
    repository.close();
    repository.close();
    await expect(repository.list()).rejects.toMatchObject({ code: "closed" });
  });
  it("round trips a versioned note backup", () => {
    const raw = exportNoteBackup(note);
    expect(JSON.parse(raw)).toMatchObject({ format: "rndm-note", version: 1 });
    expect(parseNoteBackup(raw)).toEqual(note);
  });
});
