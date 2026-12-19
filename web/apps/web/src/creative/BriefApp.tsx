import { useEffect, useId, useRef, useState } from "react";
import { createNamedSeed } from "../../../../packages/engines/randomness/src/named-seed";
import {
  downloadExportBlob,
  renderDocumentJpegPages,
  renderDocumentPng,
} from "../../../../packages/export/src/document-image";
import { encodeRasterPdf } from "../../../../packages/export/src/raster-pdf";
import {
  type BriefDocument,
  parseBriefDocument,
} from "../../../../packages/modules/brief/src/document";
import {
  BRIEF_FIELDS,
  BRIEF_MODES,
  BRIEF_VERSION,
  type BriefField,
  type BriefInputs,
  type BriefVersion,
  briefDataset,
  briefMarkdown,
  DATASET_VERSION,
  DISCIPLINES,
  type Discipline,
  generateBrief,
} from "../../../../packages/modules/brief/src/index";
import { downloadCreative } from "../../../../packages/modules/word/src/index";
import {
  Button95,
  ComboBox95,
  MenuBar95,
  ScrollArea95,
} from "../../../../packages/rndm95/src/index";
import { ProjectRepository } from "../../../../packages/storage/src/projects";
import "./creative.css";
export interface BriefAppProps {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
  onSendToBrief?: (name: string) => void;
}
const defaultInputs: BriefInputs = {
  seed: "brief-1",
  mode: "realistic",
  discipline: "branding",
  custom: "",
};
function handoff(
  value: unknown,
): value is { name?: string; palette?: string[] } {
  if (!value || typeof value !== "object") return false;
  const v = value as { name?: unknown; palette?: unknown };
  return (
    Object.keys(value).every((key) => key === "name" || key === "palette") &&
    (v.name !== undefined || v.palette !== undefined) &&
    (v.name === undefined ||
      (typeof v.name === "string" &&
        v.name.length > 0 &&
        v.name.length <= 10000)) &&
    (v.palette === undefined ||
      (Array.isArray(v.palette) &&
        v.palette.length > 0 &&
        v.palette.length <= 12 &&
        v.palette.every(
          (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c),
        )))
  );
}
function initial(value: unknown): BriefDocument {
  const parsed = parseBriefDocument(value);
  if (parsed) return parsed;
  const inputs = { ...defaultInputs, seed: createNamedSeed() };
  const result = generateBrief(inputs);
  if (!result.ok) throw new Error(result.error);
  const locks = handoff(value)
    ? {
        ...(value.name !== undefined ? { name: value.name } : {}),
        ...(value.palette ? { palette: value.palette.join(", ") } : {}),
      }
    : {};
  return {
    kind: "brief",
    engineVersion: BRIEF_VERSION,
    datasetVersion: DATASET_VERSION,
    inputs,
    output: { ...result.output, ...locks },
    locks,
    history: [],
  };
}
export function BriefApp({ onDirty, initialData }: BriefAppProps) {
  const dirtyRef = useRef(onDirty);
  dirtyRef.current = onDirty;
  const id = useId();
  const [doc, setDoc] = useState(() => initial(initialData));
  const latestDoc = useRef(doc);
  latestDoc.current = doc;
  const [repository] = useState(() => new ProjectRepository());
  useEffect(() => () => repository.close(), [repository]);
  const [status, setStatus] = useState(
    initialData !== undefined &&
      !handoff(initialData) &&
      !parseBriefDocument(initialData)
      ? "Saved BRIEF document could not be opened; the original is unchanged."
      : "Ready. Edit a field to lock it.",
  );
  const [busy, setBusy] = useState(false);
  const [seedLocked, setSeedLocked] = useState(false);
  useEffect(() => {
    if (initialData !== undefined) {
      const parsed = parseBriefDocument(initialData);
      if (parsed) {
        setDoc(parsed);
        setStatus("Opened saved BRIEF document.");
        dirtyRef.current(false);
      } else if (handoff(initialData)) {
        setDoc(initial(initialData));
        setStatus(
          initialData.palette
            ? "Palette received and locked as a copy."
            : "Name received from WORD and locked.",
        );
        dirtyRef.current(true);
      } else
        setStatus(
          "Saved BRIEF document could not be opened; the original is unchanged.",
        );
    }
  }, [initialData]);
  function inputs(patch: Partial<BriefInputs>) {
    setDoc((d) => ({ ...d, inputs: { ...d.inputs, ...patch } }));
    onDirty(true);
  }
  function generate(upgrade?: BriefVersion) {
    const engineVersion = upgrade ?? doc.engineVersion ?? "brief-v2";
    const datasetVersion = briefDataset(engineVersion);
    const runInputs = {
      ...doc.inputs,
      seed: seedLocked
        ? doc.inputs.seed
        : createNamedSeed([
            doc.inputs.seed,
            ...doc.history.map((item) => item.inputs.seed),
          ]),
    };
    const result = generateBrief(runInputs, doc.locks, engineVersion);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    setDoc((d) => ({
      ...d,
      inputs: runInputs,
      engineVersion,
      datasetVersion,
      output: result.output,
      history: [
        ...d.history,
        {
          inputs: { ...runInputs },
          engineVersion,
          datasetVersion,
          output: { ...result.output },
          locks: { ...d.locks },
        },
      ],
    }));
    onDirty(true);
    setStatus(`Generated a ${doc.inputs.discipline} brief.`);
  }
  function edit(field: BriefField, value: string) {
    setDoc((d) => ({
      ...d,
      output: { ...d.output, [field]: value },
      locks: { ...d.locks, [field]: value },
    }));
    onDirty(true);
  }
  async function save() {
    if (!parseBriefDocument(doc)) {
      setStatus(
        "Save failed: invalid document inputs. Generate a valid result first.",
      );
      return;
    }
    setBusy(true);
    try {
      const bundle = await repository.save({
        title: doc.output.name || "Untitled brief",
        kind: "brief",
        payload: JSON.parse(JSON.stringify(doc)),
        experiment: {
          module: "brief",
          engineVersion: doc.engineVersion ?? "brief-v2",
          datasetVersion: briefDataset(doc.engineVersion ?? "brief-v2"),
          seed: doc.inputs.seed,
          inputs: JSON.parse(JSON.stringify(doc.inputs)),
          locks: JSON.parse(JSON.stringify(doc.locks)),
          output: { ...doc.output },
          parentId: null,
        },
      });
      const verified = await repository.load(bundle.project.id);
      if (
        !verified ||
        JSON.stringify(verified.assets[0]?.payload) !== JSON.stringify(doc)
      )
        throw new Error("Saved document verification failed");
      setStatus(
        latestDoc.current === doc
          ? "Saved locally. Open it from Projects."
          : "Snapshot saved; newer changes remain unsaved.",
      );
      if (latestDoc.current === doc) onDirty(false);
    } catch (error) {
      setStatus(
        "Save failed: " +
          (error instanceof Error ? error.message : String(error)),
      );
    } finally {
      setBusy(false);
    }
  }
  function exportFile(format: "md" | "json") {
    try {
      downloadCreative(
        `brief.${format}`,
        format === "json"
          ? JSON.stringify(doc, null, 2)
          : briefMarkdown(doc.output),
        format === "json" ? "application/json" : "text/markdown;charset=utf-8",
      );
      setStatus(`Exported ${format.toUpperCase()}.`);
    } catch (e) {
      setStatus(`Export failed: ${String(e)}`);
    }
  }
  async function exportRendered(format: "png" | "pdf" = "png") {
    const snapshot = doc;
    setBusy(true);
    try {
      const content = {
        title: snapshot.output.name,
        subtitle: `Discipline: ${snapshot.inputs.discipline} · Mode: ${snapshot.inputs.mode} · Seed: ${snapshot.inputs.seed} · ${snapshot.engineVersion ?? "brief-v2"} · ${briefDataset(snapshot.engineVersion ?? "brief-v2")}`,
        fields: BRIEF_FIELDS.filter((field) => field !== "name").map(
          (field) => ({ label: field, text: snapshot.output[field] }),
        ),
      };
      const blob =
        format === "png"
          ? await renderDocumentPng(content)
          : new Blob(
              [
                new Uint8Array(
                  encodeRasterPdf(
                    await renderDocumentJpegPages(content),
                    content.title,
                  ),
                ),
              ],
              { type: "application/pdf" },
            );
      downloadExportBlob(
        `${snapshot.output.name.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "brief"}.${format}`,
        blob,
      );
      setStatus(
        format === "png"
          ? "Exported PNG challenge card."
          : "Exported PDF (rasterized; no embedded fonts).",
      );
    } catch (error) {
      setStatus(
        `Export failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      setBusy(false);
    }
  }
  function print() {
    // Print a clean sheet instead of the whole desktop. The old popup
    // (window.open + popup.print()) is blocked in desktop shells and by
    // default in browsers; a body-level sheet plus a temporary @media print
    // rule prints the same brief text from the current page.
    const sheet = document.createElement("pre");
    sheet.className = "rndm-print-sheet";
    sheet.textContent = briefMarkdown(doc.output);
    const style = document.createElement("style");
    style.textContent = `@media print {
      html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; background: #fff !important; }
      body > *:not(.rndm-print-sheet) { display: none !important; }
      body > .rndm-print-sheet {
        display: block !important;
        margin: 0;
        padding: 0;
        white-space: pre-wrap;
        color: #000;
        background: #fff;
        font: 11pt/1.45 "Courier New", Courier, monospace;
      }
      @page { margin: 16mm; }
    }`;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      sheet.remove();
      style.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    document.head.append(style);
    document.body.append(sheet);
    window.addEventListener("afterprint", cleanup);
    setStatus("Print dialog opened. Select a printer or Save as PDF.");
    try {
      window.print();
    } catch (e) {
      setStatus(`Print failed: ${String(e)}`);
    } finally {
      // Chromium/WebView2 blocks until the print preview closes; other
      // engines return earlier and the afterprint listener cleans up.
      cleanup();
    }
  }
  return (
    <div className="creative-app">
      <MenuBar95
        label="Brief menu"
        menus={[
          {
            id: "file",
            label: "File",
            items: [
              ...((doc.engineVersion ?? "brief-v2") === "brief-v2"
                ? [
                    {
                      id: "upgrade",
                      label: "Use latest generator",
                      onSelect: () => generate(BRIEF_VERSION),
                    },
                  ]
                : []),
              {
                id: "save",
                label: "Save",
                disabled: busy,
                onSelect: () => void save(),
              },
              {
                id: "md",
                label: "Export Markdown",
                onSelect: () => exportFile("md"),
              },
              {
                id: "json",
                label: "Export JSON",
                onSelect: () => exportFile("json"),
              },
              {
                id: "png",
                label: "Export PNG",
                disabled: busy,
                onSelect: () => {
                  void exportRendered();
                },
              },
              {
                id: "pdf",
                label: "Export PDF (rasterized)",
                disabled: busy,
                onSelect: () => {
                  void exportRendered("pdf");
                },
              },
              { id: "print", label: "Print", onSelect: print },
            ],
          },
        ]}
      />
      <div className="creative-toolbar">
        <Button95 onClick={() => generate()}>Generate</Button95>
        <Button95 disabled={busy} onClick={() => void save()}>
          Save
        </Button95>
        <label>
          Seed
          <input
            className="creative-seed-input"
            value={doc.inputs.seed}
            onChange={(e) => {
              setSeedLocked(true);
              inputs({ seed: e.target.value });
            }}
          />
        </label>
        <label className="creative-check">
          <input
            type="checkbox"
            checked={seedLocked}
            onChange={(event) => setSeedLocked(event.currentTarget.checked)}
          />
          Lock seed
        </label>
        <ComboBox95
          id={`${id}mode`}
          label="Mode"
          value={doc.inputs.mode}
          options={BRIEF_MODES.map((value) => ({ value, label: value }))}
          onValueChange={(value) =>
            inputs({ mode: value as BriefInputs["mode"] })
          }
        />
      </div>
      <div className="creative-workspace">
        <aside className="creative-properties">
          <fieldset>
            <legend>Parameters</legend>
            <ComboBox95
              id={`${id}discipline`}
              label="Discipline"
              value={doc.inputs.discipline}
              options={DISCIPLINES.map((value) => ({ value, label: value }))}
              onValueChange={(value) =>
                inputs({ discipline: value as Discipline })
              }
            />
            {doc.inputs.mode === "custom" && (
              <label>
                Custom direction
                <textarea
                  value={doc.inputs.custom ?? ""}
                  onChange={(e) => inputs({ custom: e.target.value })}
                />
              </label>
            )}
          </fieldset>
          <fieldset>
            <legend>History ({doc.history.length})</legend>
            <div className="creative-history">
              {doc.history.slice(-20).map((snapshot, i) => (
                <Button95
                  // biome-ignore lint/suspicious/noArrayIndexKey: History entries have stable absolute append-only positions.
                  key={`${doc.history.length - Math.min(20, doc.history.length) + i}-${snapshot.inputs.seed}`}
                  onClick={() => {
                    setDoc((d) => ({
                      ...d,
                      ...snapshot,
                      engineVersion: snapshot.engineVersion ?? "brief-v2",
                      datasetVersion: briefDataset(
                        snapshot.engineVersion ?? "brief-v2",
                      ),
                    }));
                    onDirty(true);
                    setStatus("Restored history result.");
                  }}
                >
                  {doc.history.length -
                    Math.min(20, doc.history.length) +
                    i +
                    1}
                  . {snapshot.inputs.seed}
                </Button95>
              ))}
            </div>
            <p className="creative-notice">
              Latest 20 shown. Save and JSON retain all history.
            </p>
          </fieldset>
        </aside>
        <ScrollArea95 label="Brief document" className="creative-document">
          <div className="creative-fields">
            {BRIEF_FIELDS.map((field) => (
              <div className="creative-field" key={field}>
                <label>
                  {field}
                  <textarea
                    aria-label={field}
                    rows={field === "concept" || field === "background" ? 3 : 2}
                    value={doc.output[field]}
                    onChange={(e) => edit(field, e.target.value)}
                  />
                </label>
                <label className="creative-lock">
                  <input
                    type="checkbox"
                    aria-label={`Lock ${field}`}
                    checked={Object.hasOwn(doc.locks, field)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setDoc((d) => {
                        const locks = { ...d.locks };
                        if (checked) locks[field] = d.output[field];
                        else delete locks[field];
                        return { ...d, locks };
                      });
                      onDirty(true);
                    }}
                  />
                  Lock
                </label>
              </div>
            ))}
          </div>
        </ScrollArea95>
      </div>
      <div className="creative-status" role="status">
        {status}
      </div>
    </div>
  );
}
