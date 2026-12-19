import {
  Button95,
  Dialog95,
  MenuBar95,
  ScrollArea95,
  StatusBar95,
} from "@rndm/rndm95";
import {
  exportNoteBackup,
  NOTE_BACKUP_MAX_BYTES,
  NoteRepository,
  parseNoteBackup,
  type SavedNote,
} from "@rndm/storage";
import { useEffect, useId, useRef, useState } from "react";
import { ScratchpadEditor } from "./Scratchpad";

const repository = new NoteRepository();
const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "The document could not be saved or opened.";
/** Documents are explicitly saved; desktop layout never contains their text. */
export function SavedScratchpad({
  onDirty,
  initialData,
}: {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
}) {
  const incoming =
    initialData &&
    typeof initialData === "object" &&
    !Array.isArray(initialData)
      ? (initialData as Record<string, unknown>)
      : null;
  const incomingText =
    typeof incoming?.text === "string" && incoming.text.length <= 20000
      ? incoming.text
      : "";
  const incomingTitle =
    typeof incoming?.title === "string" &&
    incoming.title.trim() &&
    incoming.title.length <= 120
      ? incoming.title
      : "Untitled";
  const initialized = useRef(false);
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      if (incomingText) onDirty(true);
    }
  }, [incomingText, onDirty]);
  const savedText = useRef(""),
    pending = useRef<(() => void) | null>(null);
  const [text, setText] = useState(incomingText);
  const [saved, setSaved] = useState<SavedNote | null>(null);
  const [mode, setMode] = useState<"save" | "open" | "discard" | null>(null);
  const [title, setTitle] = useState(incomingTitle),
    [documents, setDocuments] = useState<SavedNote[]>([]);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("Not saved"),
    [error, setError] = useState("");
  const titleId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  function backup() {
    if (!saved || text !== savedText.current) return;
    try {
      const url = URL.createObjectURL(
        new Blob([exportNoteBackup(saved)], { type: "application/json" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${saved.title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "Scratchpad"}.rndm-note.json`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup exported");
    } catch (cause) {
      setError(errorText(cause));
    }
  }
  async function importNote(note: SavedNote) {
    setBusy(true);
    setError("");
    try {
      const imported = await repository.save({
        title: note.title,
        text: note.text,
      });
      setSaved(imported);
      savedText.current = imported.text;
      setText(imported.text);
      setTitle(imported.title);
      onDirty(false);
      setMode(null);
      setMessage("Imported");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }
  async function restoreBackup(file: File) {
    setBusy(true);
    setError("");
    try {
      if (file.size > NOTE_BACKUP_MAX_BYTES)
        throw new Error("Backup exceeds 128 KiB");
      const note = parseNoteBackup(await file.text());
      if (text !== savedText.current) {
        pending.current = () => {
          void importNote(note);
        };
        setMode("discard");
      } else await importNote(note);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }
  async function save(nextTitle: string, asNew = false) {
    setBusy(true);
    setError("");
    try {
      const record = await repository.save({
        title: nextTitle,
        text,
        ...(saved && !asNew
          ? { id: saved.id, expectedRevision: saved.revision }
          : {}),
      });
      savedText.current = text;
      setSaved(record);
      setTitle(record.title);
      onDirty(false);
      setMode(null);
      setMessage("Saved");
    } catch (cause) {
      setError(errorText(cause));
      setMessage("Save failed");
    } finally {
      setBusy(false);
    }
  }
  async function open() {
    setMode("open");
    setError("");
    setBusy(true);
    setDocuments([]);
    try {
      setDocuments(await repository.list());
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }
  async function load(id: string) {
    setBusy(true);
    setError("");
    try {
      const record = await repository.load(id);
      if (!record) throw new Error("This document is no longer available.");
      setSaved(record);
      savedText.current = record.text;
      setText(record.text);
      setTitle(record.title);
      onDirty(false);
      setMode(null);
      setMessage("Opened");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }
  function guarded(action: () => void) {
    setError("");
    if (text !== savedText.current) {
      pending.current = action;
      setMode("discard");
    } else action();
  }
  return (
    <div className="scratchpad">
      <input
        ref={fileInput}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void restoreBackup(file);
        }}
      />
      <MenuBar95
        label="Scratchpad commands"
        menus={[
          {
            id: "file",
            label: "File",
            items: [
              {
                id: "open",
                label: "Open",
                disabled: busy,
                onSelect: () =>
                  guarded(() => {
                    void open();
                  }),
              },
              {
                id: "save",
                label: "Save",
                disabled: busy,
                onSelect: () => {
                  setError("");
                  if (saved) void save(saved.title);
                  else {
                    setMode("save");
                  }
                },
              },
              {
                id: "save-as",
                label: "Save as",
                disabled: busy,
                onSelect: () => {
                  setError("");
                  setTitle(
                    saved ? `${saved.title.slice(0, 115)} copy` : "Untitled",
                  );
                  setMode("save");
                },
              },
              { id: "backup-separator", separator: true },
              {
                id: "import",
                label: "Import backup",
                disabled: busy,
                onSelect: () => fileInput.current?.click(),
              },
              {
                id: "export",
                label: "Export backup",
                disabled: busy || !saved || text !== savedText.current,
                onSelect: backup,
              },
            ],
          },
        ]}
      />
      <ScratchpadEditor
        text={text}
        disabled={busy}
        onChange={(value) => {
          setText(value);
          onDirty(value !== savedText.current);
          setMessage(
            value === savedText.current
              ? saved
                ? "Saved"
                : "Not saved"
              : "Unsaved",
          );
          setError("");
        }}
      />
      <StatusBar95
        parts={[{ id: "document", text: busy ? "Working…" : error || message }]}
      />
      <Dialog95
        open={mode !== null}
        title={
          mode === "save"
            ? "Save scratchpad"
            : mode === "open"
              ? "Open scratchpad"
              : "Unsaved changes"
        }
        onClose={() => {
          if (!busy) {
            setMode(null);
            pending.current = null;
          }
        }}
        actions={
          <>
            <Button95
              disabled={busy}
              onClick={() => {
                setMode(null);
                pending.current = null;
              }}
            >
              Cancel
            </Button95>
            {mode === "save" && (
              <Button95
                disabled={busy || !title.trim()}
                onClick={() => {
                  void save(title, true);
                }}
              >
                Save
              </Button95>
            )}
            {mode === "discard" && (
              <Button95
                onClick={() => {
                  const action = pending.current;
                  pending.current = null;
                  setMode(null);
                  action?.();
                }}
              >
                Discard
              </Button95>
            )}
          </>
        }
      >
        {error && <p role="alert">{error}</p>}
        {mode === "save" && (
          <div className="scratchpad-save">
            <label htmlFor={titleId}>Title</label>
            <input
              id={titleId}
              data-initial-focus
              value={title}
              maxLength={120}
              disabled={busy}
              onChange={(event) => setTitle(event.currentTarget.value)}
            />
          </div>
        )}
        {mode === "open" && (
          <ScrollArea95
            label="Saved scratchpads"
            className="scratchpad-open-list"
          >
            <div className="scratchpad-files">
              {busy ? (
                <p>Reading documents…</p>
              ) : documents.length === 0 && !error ? (
                <p>No saved scratchpads.</p>
              ) : (
                documents.map((document) => (
                  <div key={document.id} className="scratchpad-file">
                    <Button95
                      aria-describedby={`${titleId}-${document.id}`}
                      disabled={busy}
                      onClick={() => {
                        void load(document.id);
                      }}
                    >
                      {document.title}
                    </Button95>
                    <span
                      id={`${titleId}-${document.id}`}
                      className="scratchpad-file-info"
                    >
                      {document.updatedAt.slice(0, 19).replace("T", " ")} UTC ·{" "}
                      {document.id.slice(0, 8)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </ScrollArea95>
        )}
        {mode === "discard" && (
          <p>Replace the unsaved text in this scratchpad?</p>
        )}
      </Dialog95>
    </div>
  );
}
