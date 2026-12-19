import { useEffect, useId, useRef, useState } from "react";
import {
  DEFAULT_GRID,
  GRID_MODES,
  GRID_VERSION,
  type GridParams,
} from "../../../../packages/engines/geometry/src/index";
import { createNamedSeed } from "../../../../packages/engines/randomness/src/named-seed";
import { downloadExportBlob } from "../../../../packages/export/src/document-image";
import { encodeRasterPdf } from "../../../../packages/export/src/raster-pdf";
import {
  createGridDocument,
  GRID_RENDER_VERSION,
  type GridDocument,
  type GridLocks,
  type GridSnapshot,
  gridCss,
  gridSvg,
  parseGridDocument,
  rouletteGrid,
} from "../../../../packages/modules/grid/src/index";
import {
  Button95,
  ComboBox95,
  ScrollArea95,
} from "../../../../packages/rndm95/src/index";
import { ProjectRepository } from "../../../../packages/storage/src/projects";
import "./grid-app.css";
export interface GridAppProps {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
}
const FIELDS = [
  ["width", "Width"],
  ["height", "Height"],
  ["dpi", "DPI"],
  ["bleed", "Bleed"],
  ["marginTop", "Top margin"],
  ["marginRight", "Right margin"],
  ["marginBottom", "Bottom margin"],
  ["marginLeft", "Left margin"],
  ["gutterX", "Column gutter"],
  ["gutterY", "Row gutter"],
  ["columns", "Columns"],
  ["rows", "Rows"],
  ["baseline", "Baseline"],
] as const;
type NumericField = (typeof FIELDS)[number][0];
function drafts(p: GridParams): Record<NumericField, string> {
  return Object.fromEntries(FIELDS.map(([k]) => [k, String(p[k])])) as Record<
    NumericField,
    string
  >;
}
function snapshot(d: GridDocument): GridSnapshot {
  return {
    renderVersion: d.renderVersion,
    facingPages: d.facingPages ?? false,
    responsiveCss: d.responsiveCss ?? false,
    inputs: { ...d.inputs },
    locks: { ...d.locks },
    output: structuredClone(d.output),
  };
}
export function GridApp({ onDirty, initialData }: GridAppProps) {
  const id = useId(),
    dirty = useRef(onDirty);
  dirty.current = onDirty;
  const [doc, setDoc] = useState(
    () =>
      parseGridDocument(initialData) ??
      createGridDocument({ ...DEFAULT_GRID, seed: createNamedSeed() }, {}),
  );
  const [values, setValues] = useState(() => drafts(doc.inputs));
  const [pending, setPending] = useState(doc.inputs);
  const [error, setError] = useState(
    initialData !== undefined && !parseGridDocument(initialData)
      ? "Saved GRID document could not be opened; original is unchanged."
      : "",
  );
  const [status, setStatus] = useState("Ready."),
    [showGrid, setShowGrid] = useState(true),
    [busy, setBusy] = useState(false);
  const [repository] = useState(() => new ProjectRepository());
  const current = useRef(doc);
  const draftRevision = useRef(0);
  current.current = doc;
  useEffect(() => () => repository.close(), [repository]);
  useEffect(() => {
    if (initialData === undefined) return;
    const parsed = parseGridDocument(initialData);
    if (parsed) {
      setDoc(parsed);
      setValues(drafts(parsed.inputs));
      setPending(parsed.inputs);
      setError("");
      setStatus("Opened saved GRID document.");
      dirty.current(false);
    } else
      setError(
        "Saved GRID document could not be opened; original is unchanged.",
      );
  }, [initialData]);
  function apply(
    p: GridParams,
    locks: GridLocks = doc.locks,
    raw = values,
    seedLocked = doc.seedLocked,
  ) {
    draftRevision.current++;
    onDirty(true);
    setPending(p);
    const inputs = { ...p };
    for (const [field] of FIELDS)
      inputs[field] = raw[field].trim() === "" ? NaN : Number(raw[field]);
    try {
      const next = createGridDocument(inputs, locks);
      setDoc({
        ...next,
        seedLocked,
        history: doc.history,
        renderVersion: doc.renderVersion,
        facingPages: doc.facingPages ?? false,
        responsiveCss: doc.responsiveCss ?? false,
      });
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  function number(k: NumericField, value: string) {
    const next = { ...values, [k]: value };
    setValues(next);
    apply(pending, doc.locks, next);
  }
  function roulette() {
    if (error) return;
    if (doc.history.length >= 50) {
      setStatus(
        "History is full. Save or export this project and open a new GRID window; existing snapshots were kept.",
      );
      return;
    }
    try {
      const seed = doc.seedLocked
        ? doc.inputs.seed
        : createNamedSeed([
            doc.inputs.seed,
            ...doc.history.map((h) => h.inputs.seed),
          ]);
      const inputs = rouletteGrid(doc.inputs, doc.locks, seed);
      const next = createGridDocument(inputs, doc.locks);
      setDoc({
        ...next,
        seedLocked: doc.seedLocked,
        renderVersion: doc.renderVersion,
        facingPages: doc.facingPages ?? false,
        responsiveCss: doc.responsiveCss ?? false,
        history: [...doc.history, snapshot(doc)],
      });
      setValues(drafts(inputs));
      setPending(inputs);
      onDirty(true);
      setStatus("Generated layout.");
    } catch (e) {
      setStatus(
        `Generation failed: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
  async function save() {
    if (error) return;
    const revision = draftRevision.current;
    const saved = structuredClone(doc);
    setBusy(true);
    try {
      const bundle = await repository.save({
        title: `Grid ${saved.inputs.mode}`,
        kind: "grid",
        payload: JSON.parse(JSON.stringify(saved)),
        experiment: {
          module: "grid",
          engineVersion: GRID_VERSION,
          datasetVersion: saved.renderVersion ?? GRID_VERSION,
          seed: saved.inputs.seed,
          inputs: JSON.parse(
            JSON.stringify({
              ...saved.inputs,
              render: {
                version: saved.renderVersion ?? "grid-render-v1",
                facingPages: saved.facingPages ?? false,
                responsiveCss: saved.responsiveCss ?? false,
              },
            }),
          ),
          locks: JSON.parse(JSON.stringify(saved.locks)),
          output: JSON.parse(JSON.stringify(saved.output)),
          parentId: null,
        },
      });
      const read = await repository.load(bundle.project.id);
      if (JSON.stringify(read?.assets[0]?.payload) !== JSON.stringify(saved))
        throw new Error("Saved readback differs.");
      const unchanged =
        current.current === doc && draftRevision.current === revision;
      if (unchanged) onDirty(false);
      setStatus(
        unchanged
          ? "Saved locally and verified."
          : "Snapshot saved; newer changes remain unsaved.",
      );
    } catch (e) {
      setStatus(`Save failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }
  async function exportFile(format: "SVG" | "CSS" | "JSON" | "PNG" | "PDF") {
    const saved = structuredClone(doc),
      svg = gridSvg(saved.output, showGrid, saved.facingPages ?? false);
    setBusy(true);
    try {
      let blob: Blob;
      if (format === "SVG") blob = new Blob([svg], { type: "image/svg+xml" });
      else if (format === "CSS")
        blob = new Blob([gridCss(saved)], { type: "text/css" });
      else if (format === "JSON")
        blob = new Blob([JSON.stringify(saved, null, 2)], {
          type: "application/json",
        });
      else {
        const w =
            saved.output.width * (saved.facingPages ? 2 : 1) +
            2 * saved.output.bleed,
          h = saved.output.height + 2 * saved.output.bleed;
        if (w > 8192 || h > 8192 || w * h > 16000000)
          throw new Error(
            "Raster export exceeds 8192 px or 16 million pixels. Use SVG.",
          );
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(w);
        canvas.height = Math.ceil(h);
        const url = URL.createObjectURL(
          new Blob([svg], { type: "image/svg+xml" }),
        );
        try {
          const image = new Image();
          image.src = url;
          await image.decode();
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable.");
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          if (format === "PNG")
            blob = await new Promise<Blob>((resolve, reject) =>
              canvas.toBlob(
                (b) =>
                  b ? resolve(b) : reject(new Error("PNG encoding failed.")),
                "image/png",
              ),
            );
          else {
            // Existing encoder uses A4 pages: letterbox to retain the grid aspect ratio.
            const page = document.createElement("canvas");
            page.width = 1190;
            page.height = 1684;
            try {
              const c = page.getContext("2d");
              if (!c) throw new Error("Canvas unavailable.");
              c.fillStyle = "white";
              c.fillRect(0, 0, page.width, page.height);
              const scale = Math.min(page.width / w, page.height / h);
              c.drawImage(
                canvas,
                (page.width - w * scale) / 2,
                (page.height - h * scale) / 2,
                w * scale,
                h * scale,
              );
              const jpeg = await new Promise<Blob>((resolve, reject) =>
                page.toBlob(
                  (b) =>
                    b ? resolve(b) : reject(new Error("JPEG encoding failed.")),
                  "image/jpeg",
                  0.95,
                ),
              );
              const bytes = encodeRasterPdf(
                [
                  {
                    jpeg: new Uint8Array(await jpeg.arrayBuffer()),
                    width: page.width,
                    height: page.height,
                  },
                ],
                "GRID rasterized overlay",
              );
              blob = new Blob([new Uint8Array(bytes)], {
                type: "application/pdf",
              });
            } finally {
              page.width = 0;
              page.height = 0;
            }
          }
        } finally {
          URL.revokeObjectURL(url);
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      downloadExportBlob(`grid.${format.toLowerCase()}`, blob);
      setStatus(
        format === "PDF"
          ? "Exported rasterized A4 PDF; no selectable text."
          : `Exported ${format}.`,
      );
    } catch (e) {
      setStatus(`Export failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid-app">
      <div className="grid-toolbar">
        <Button95 onClick={roulette} disabled={busy || !!error}>
          Generate
        </Button95>
        <Button95 onClick={() => void save()} disabled={busy || !!error}>
          Save
        </Button95>
        {(["SVG", "PNG", "PDF", "CSS", "JSON"] as const).map((f) => (
          <Button95
            key={f}
            onClick={() => void exportFile(f)}
            disabled={busy || !!error}
          >
            Export {f}
          </Button95>
        ))}
      </div>
      <ScrollArea95 label="Grid editor" className="grid-editor-scroll">
        <div className="grid-layout">
          <div className="grid-controls">
            <fieldset>
              <legend>Layout</legend>

              <ComboBox95
                label="Mode"
                id={`${id}-mode`}
                value={pending.mode}
                options={GRID_MODES.map((value) => ({ value, label: value }))}
                onValueChange={(mode) =>
                  apply({ ...pending, mode: mode as GridParams["mode"] })
                }
              />

              <ComboBox95
                label="Units"
                id={`${id}-unit`}
                value={pending.unit}
                options={["px", "mm", "in"].map((value) => ({
                  value,
                  label: value,
                }))}
                onValueChange={(unit) => {
                  apply({ ...pending, unit: unit as GridParams["unit"] });
                }}
              />
              {FIELDS.map(([key, label]) => (
                <div className="grid-field" key={key}>
                  <label htmlFor={`${id}-${key}`}>{label}</label>
                  <input
                    id={`${id}-${key}`}
                    type="number"
                    step="any"
                    value={values[key]}
                    onChange={(e) => number(key, e.target.value)}
                  />
                  <label className="grid-lock">
                    <input
                      type="checkbox"
                      aria-label={`Lock ${label}`}
                      checked={!!doc.locks[key]}
                      onChange={(e) => {
                        setDoc({
                          ...doc,
                          locks: { ...doc.locks, [key]: e.target.checked },
                        });
                        onDirty(true);
                      }}
                    />
                    Lock
                  </label>
                </div>
              ))}
            </fieldset>
            <fieldset>
              <legend>Seed</legend>
              <label htmlFor={`${id}-seed`}>Seed</label>
              <input
                id={`${id}-seed`}
                value={pending.seed}
                maxLength={200}
                onChange={(e) => {
                  apply(
                    { ...pending, seed: e.target.value },
                    doc.locks,
                    values,
                    true,
                  );
                }}
              />
              <label>
                <input
                  type="checkbox"
                  checked={doc.seedLocked}
                  onChange={(e) => {
                    setDoc({ ...doc, seedLocked: e.target.checked });
                    onDirty(true);
                  }}
                />
                Lock seed
              </label>
            </fieldset>
            <fieldset>
              <legend>History</legend>
              <ComboBox95
                id={`${id}-history`}
                label="Grid history"
                value=""
                disabled={busy || !doc.history.length}
                options={[
                  { value: "", label: "Restore layout", disabled: true },
                  ...doc.history.map((h, index) => ({
                    value: String(index),
                    label: `${index + 1}. ${h.inputs.mode} ${h.inputs.seed}`,
                  })),
                ]}
                onValueChange={(value) => {
                  const h = doc.history[Number(value)];
                  if (h) {
                    setDoc({
                      ...doc,
                      ...structuredClone(h),
                      renderVersion: h.renderVersion,
                      facingPages: h.facingPages ?? false,
                      responsiveCss: h.responsiveCss ?? false,
                    });
                    setValues(drafts(h.inputs));
                    setPending(h.inputs);
                    setError("");
                    onDirty(true);
                  }
                }}
              />
            </fieldset>
          </div>
          <section className="grid-workspace" aria-label="Grid workspace">
            <div className="grid-view-options">
              <label>
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                />
                Show grid
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={doc.facingPages ?? false}
                  disabled={busy}
                  onChange={(event) => {
                    setDoc({
                      ...doc,
                      renderVersion: GRID_RENDER_VERSION,
                      facingPages: event.target.checked,
                    });
                    onDirty(true);
                  }}
                />
                Facing pages
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={doc.responsiveCss ?? false}
                  disabled={busy}
                  onChange={(event) => {
                    setDoc({
                      ...doc,
                      renderVersion: GRID_RENDER_VERSION,
                      responsiveCss: event.target.checked,
                    });
                    onDirty(true);
                  }}
                />
                Responsive CSS export
              </label>
            </div>
            <div
              className="grid-preview"
              role="img"
              aria-label="Grid preview"
              data-width={doc.output.width * (doc.facingPages ? 2 : 1)}
              data-height={doc.output.height}
            >
              <img
                alt=""
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(gridSvg(doc.output, showGrid, doc.facingPages ?? false))}`}
              />
            </div>
            <p>
              Red: trim. Green: content margins. Blue: grid. White outside trim:
              bleed.
            </p>
            {doc.facingPages && (
              <p>Left margin is inner; right margin is outer.</p>
            )}
            <p>
              {doc.output.width * (doc.facingPages ? 2 : 1)} ×{" "}
              {doc.output.height} px · {doc.inputs.dpi} DPI
            </p>
            {error && (
              <p role="alert">{error} Previous valid preview retained.</p>
            )}
          </section>
        </div>
      </ScrollArea95>
      <p role="status">{status}</p>
    </div>
  );
}
