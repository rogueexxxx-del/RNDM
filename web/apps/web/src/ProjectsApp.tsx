import {
  Button95,
  Dialog95,
  MenuBar95,
  ScrollArea95,
  StatusBar95,
} from "@rndm/rndm95";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  exportProjectArchive,
  parseProjectArchive,
} from "../../../packages/export/src/index";
import {
  type Project,
  ProjectRepository,
} from "../../../packages/storage/src/projects";
import "./projects.css";

const repository = new ProjectRepository();
const messageFor = (error: unknown) =>
  error instanceof Error ? error.message : "Project operation failed.";
export function ProjectsApp({
  onOpen,
  onDirty,
}: {
  onOpen: (
    app: "brief" | "word" | "color" | "grid" | "type" | "form" | "notes" | "board",
    data: unknown,
  ) => void;
  onDirty: (value: boolean) => void;
}) {
  const [projects, setProjects] = useState<Project[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("Ready");
  const [mode, setMode] = useState<"new" | "storage" | null>(null),
    [title, setTitle] = useState("Untitled"),
    [notes, setNotes] = useState("");
  const [storage, setStorage] = useState(""),
    [persistent, setPersistent] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    prefix = useId();
  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const rows = await repository.list();
      setProjects(rows);
      let seen = false;
      try {
        seen = localStorage.getItem("rndm.projects.seen") === "1";
        if (rows.length) localStorage.setItem("rndm.projects.seen", "1");
      } catch {
        /* Optional empty-library hint must not block IndexedDB. */
      }
      setMessage(
        rows.length
          ? `${rows.length} project snapshots`
          : seen
            ? "No project data found. Restore a backup if storage was cleared."
            : "No saved projects.",
      );
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  async function create() {
    setBusy(true);
    try {
      await repository.save({ title, kind: "note", payload: { text: notes } });
      setMode(null);
      onDirty(false);
      await refresh();
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  async function open(id: string) {
    setBusy(true);
    try {
      const bundle = await repository.load(id);
      if (!bundle) throw new Error("Project no longer exists.");
      const asset = bundle.assets[0];
      if (!asset) throw new Error("Project has no supported asset.");
      onOpen(
        asset.kind === "note" ? "notes" : asset.kind,
        asset.kind === "note"
          ? {
              ...(typeof asset.payload === "object" &&
              asset.payload &&
              !Array.isArray(asset.payload)
                ? asset.payload
                : {}),
              title: bundle.project.title,
            }
          : asset.payload,
      );
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  async function exportProject(id: string) {
    setBusy(true);
    try {
      const bundle = await repository.load(id);
      if (!bundle) throw new Error("Project no longer exists.");
      const bytes = await exportProjectArchive(bundle);
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${bundle.project.title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "Project"}.rndm`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Project exported");
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  async function importProject(file: File) {
    setBusy(true);
    try {
      if (file.size > 16 * 1024 * 1024)
        throw new Error("Project archive exceeds 16 MiB.");
      const staged = await parseProjectArchive(
        new Uint8Array(await file.arrayBuffer()),
      );
      await repository.importBundle(staged);
      await refresh();
      setMessage("Imported project copy");
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  async function showStorage() {
    setMode("storage");
    try {
      const estimate = await navigator.storage?.estimate?.();
      const retained = await navigator.storage?.persisted?.();
      setPersistent(retained === true);
      setStorage(
        estimate
          ? `${((estimate.usage ?? 0) / 1048576).toFixed(1)} MiB used of ${((estimate.quota ?? 0) / 1048576).toFixed(1)} MiB estimated quota.`
          : "Storage estimates are unavailable.",
      );
    } catch (error) {
      setStorage(messageFor(error));
    }
  }
  async function retain() {
    setBusy(true);
    let timeout: ReturnType<typeof setTimeout> | undefined;
    setStorage(
      "Respond to the browser storage-permission request if prompted.",
    );
    try {
      const granted = await Promise.race([
        navigator.storage?.persist?.(),
        new Promise<boolean>((_resolve, reject) => {
          timeout = setTimeout(
            () =>
              reject(
                new Error(
                  "Storage permission is still pending. Respond in the browser or keep external backups.",
                ),
              ),
            3000,
          );
        }),
      ]);
      setPersistent(granted === true);
      setStorage(
        granted
          ? "Persistent storage granted. Keep external backups too."
          : "Persistent storage was not granted. Keep exported backups; browser storage can be cleared or evicted.",
      );
    } catch (error) {
      setStorage(messageFor(error));
    } finally {
      if (timeout !== undefined) clearTimeout(timeout);
      setBusy(false);
    }
  }
  function closeDialog() {
    if (!busy) {
      setMode(null);
      onDirty(false);
    }
  }
  return (
    <div className="projects-app">
      <input
        hidden
        ref={input}
        type="file"
        accept=".rndm,application/zip"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void importProject(file);
        }}
      />
      <MenuBar95
        label="Project commands"
        menus={[
          {
            id: "file",
            label: "File",
            items: [
              {
                id: "new",
                label: "New project",
                disabled: busy,
                onSelect: () => {
                  setTitle("Untitled");
                  setNotes("");
                  setMode("new");
                },
              },
              {
                id: "import",
                label: "Import project",
                disabled: busy,
                onSelect: () => input.current?.click(),
              },
              {
                id: "refresh",
                label: "Refresh",
                disabled: busy,
                onSelect: () => {
                  void refresh();
                },
              },
            ],
          },
          {
            id: "storage",
            label: "Storage",
            items: [
              {
                id: "storage-status",
                label: "Storage status",
                onSelect: () => {
                  void showStorage();
                },
              },
            ],
          },
        ]}
      />
      <ScrollArea95 label="Saved projects">
        <div className="projects-list">
          {projects.map((project) => (
            <section
              key={project.id}
              className="project-entry"
              aria-labelledby={`${prefix}-${project.id}`}
            >
              <h3 id={`${prefix}-${project.id}`}>{project.title}</h3>
              <p>
                {project.updatedAt} · {project.id.slice(0, 8)}
              </p>
              <div className="project-actions">
                <Button95
                  disabled={busy}
                  onClick={() => {
                    void open(project.id);
                  }}
                >
                  Open
                </Button95>
                <Button95
                  disabled={busy}
                  onClick={() => {
                    void exportProject(project.id);
                  }}
                >
                  Export
                </Button95>
              </div>
            </section>
          ))}
        </div>
      </ScrollArea95>
      <StatusBar95
        parts={[{ id: "status", text: busy ? "Working…" : message }]}
      />
      <Dialog95
        open={mode !== null}
        title={mode === "new" ? "New project" : "Storage status"}
        onClose={closeDialog}
        actions={
          <>
            <Button95 disabled={busy} onClick={closeDialog}>
              {mode === "new" ? "Cancel" : "Close"}
            </Button95>
            {mode === "new" && (
              <Button95
                disabled={busy || !title.trim()}
                onClick={() => {
                  void create();
                }}
              >
                Save
              </Button95>
            )}
          </>
        }
      >
        {mode === "new" ? (
          <div className="project-form">
            <label htmlFor={`${prefix}-title`}>Title</label>
            <input
              id={`${prefix}-title`}
              data-initial-focus
              value={title}
              maxLength={120}
              disabled={busy}
              onChange={(event) => {
                setTitle(event.currentTarget.value);
                onDirty(true);
              }}
            />
            <label htmlFor={`${prefix}-notes`}>Notes</label>
            <textarea
              id={`${prefix}-notes`}
              value={notes}
              maxLength={20000}
              disabled={busy}
              onChange={(event) => {
                setNotes(event.currentTarget.value);
                onDirty(true);
              }}
            />
          </div>
        ) : (
          <div className="project-storage">
            <p>{storage || "Reading storage status…"}</p>
            <p>
              {persistent
                ? "Persistent storage is enabled."
                : "Storage is best-effort; retain external backups."}
            </p>
            <Button95
              disabled={busy || persistent || !navigator.storage?.persist}
              onClick={() => {
                void retain();
              }}
            >
              Keep local storage
            </Button95>
          </div>
        )}
      </Dialog95>
    </div>
  );
}
