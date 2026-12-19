import { useEffect, useId, useRef, useState } from "react";
import { createNamedSeed } from "../../../../packages/engines/randomness/src/named-seed";
import { downloadExportBlob } from "../../../../packages/export/src/document-image";
import { encodeRasterPdf } from "../../../../packages/export/src/raster-pdf";
import {
  createFormDocument,
  DEFAULT_FORM,
  FORM_BOUNDS,
  FORM_EFFECTS,
  FORM_MODES,
  FORM_VERSION,
  type FormDocument,
  type FormEffect,
  type FormEffectKind,
  type FormLocks,
  type FormParams,
  formSvg,
  generateForm,
  parseFormDocument,
} from "../../../../packages/modules/form/src/index";
import {
  Button95,
  ComboBox95,
  ScrollArea95,
} from "../../../../packages/rndm95/src/index";
import { ProjectRepository } from "../../../../packages/storage/src/projects";
import "./form-app.css";
export interface FormAppProps {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
}
type Values = Record<keyof FormParams, string>;
type EffectDraft = Omit<FormEffect, "amount"> & { amount: string };
interface Draft {
  values: Values;
  locks: FormLocks;
  effects: EffectDraft[];
  seedLocked: boolean;
}
function draftFrom(doc: FormDocument): Draft {
  return {
    values: Object.fromEntries(
      Object.entries(doc.inputs).map(([k, v]) => [k, String(v)]),
    ) as Values,
    locks: { ...doc.locks },
    effects: doc.effects.map((e) => ({ ...e, amount: String(e.amount) })),
    seedLocked: doc.seedLocked,
  };
}
const LABELS = {
  count: "Count",
  angle: "Angle",
  scale: "Scale",
  stroke: "Stroke",
  translateX: "Translate X",
  translateY: "Translate Y",
} as const;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
export function FormApp({ onDirty, initialData }: FormAppProps) {
  const id = useId();
  const [doc, setDoc] = useState(
    () =>
      parseFormDocument(initialData) ??
      createFormDocument({ ...DEFAULT_FORM, seed: createNamedSeed() }),
  );
  const [draft, setDraft] = useState(() => draftFrom(doc));
  const [error, setError] = useState(
    initialData !== undefined && !parseFormDocument(initialData)
      ? "Saved FORM document could not be opened; original is unchanged."
      : "",
  );
  const [status, setStatus] = useState("Ready."),
    [busy, setBusy] = useState(false),
    [effectKind, setEffectKind] = useState<FormEffectKind>("rotate");
  const [repository] = useState(() => new ProjectRepository());
  const revision = useRef(0),
    dirty = useRef(onDirty);
  dirty.current = onDirty;
  useEffect(() => () => repository.close(), [repository]);
  useEffect(() => {
    if (initialData === undefined) return;
    revision.current++;
    const parsed = parseFormDocument(initialData);
    if (!parsed) {
      setError(
        "Saved FORM document could not be opened; original is unchanged.",
      );
      return;
    }
    setDoc(parsed);
    setDraft(draftFrom(parsed));
    setError("");
    setStatus("Opened saved FORM document.");
    dirty.current(false);
  }, [initialData]);
  function edit(next: Draft) {
    revision.current++;
    onDirty(true);
    setDraft(next);
    try {
      const p = { ...next.values } as unknown as FormParams;
      for (const key of Object.keys(
        FORM_BOUNDS,
      ) as (keyof typeof FORM_BOUNDS)[])
        p[key] =
          next.values[key].trim() === "" ? NaN : Number(next.values[key]);
      const effects = next.effects.map((e) => ({
        ...e,
        amount: e.amount.trim() === "" ? NaN : Number(e.amount),
      }));
      const result = createFormDocument(p, next.locks, effects);
      setDoc({ ...result, seedLocked: next.seedLocked, history: doc.history });
      setError("");
    } catch (e) {
      setError(message(e));
    }
  }
  function value(key: keyof FormParams, text: string) {
    edit({
      ...draft,
      values: { ...draft.values, [key]: text },
      seedLocked: key === "seed" ? true : draft.seedLocked,
    });
  }
  function install(next: FormDocument) {
    revision.current++;
    setDoc(next);
    setDraft(draftFrom(next));
    setError("");
    onDirty(true);
  }
  function generate() {
    try {
      const seed = doc.seedLocked
        ? doc.inputs.seed
        : createNamedSeed([
            doc.inputs.seed,
            ...doc.history.map((h) => h.inputs.seed),
          ]);
      install(generateForm(doc, seed));
      setStatus("Generated form.");
    } catch (e) {
      setStatus(message(e));
    }
  }
  async function save() {
    const captured = revision.current,
      saved = structuredClone(doc);
    setBusy(true);
    try {
      const bundle = await repository.save({
        title: `Form ${saved.inputs.mode}`,
        kind: "form",
        payload: JSON.parse(JSON.stringify(saved)),
        experiment: {
          module: "form",
          engineVersion: saved.version,
          datasetVersion: saved.version,
          seed: saved.inputs.seed,
          inputs: JSON.parse(
            JSON.stringify({ ...saved.inputs, effects: saved.effects }),
          ),
          locks: JSON.parse(JSON.stringify(saved.locks)),
          output: JSON.parse(JSON.stringify(saved.output)),
          parentId: null,
        },
      });
      const read = await repository.load(bundle.project.id);
      if (JSON.stringify(read?.assets[0]?.payload) !== JSON.stringify(saved))
        throw new Error("Saved readback differs.");
      const unchanged = captured === revision.current;
      if (unchanged) onDirty(false);
      setStatus(
        unchanged
          ? "Saved locally and verified."
          : "Snapshot saved; newer changes remain unsaved.",
      );
    } catch (e) {
      setStatus(`Save failed: ${message(e)}`);
    } finally {
      setBusy(false);
    }
  }
  async function exportFile(format: "SVG" | "PNG" | "PDF" | "JSON") {
    const saved = structuredClone(doc);
    setBusy(true);
    try {
      const svg = formSvg(saved);
      let blob: Blob;
      if (format === "SVG") blob = new Blob([svg], { type: "image/svg+xml" });
      else if (format === "JSON")
        blob = new Blob([JSON.stringify(saved, null, 2)], {
          type: "application/json",
        });
      else {
        const canvas = document.createElement("canvas");
        canvas.width = format === "PDF" ? 1190 : 640;
        canvas.height = format === "PDF" ? 1684 : 640;
        const url = URL.createObjectURL(
          new Blob([svg], { type: "image/svg+xml" }),
        );
        try {
          const image = new Image();
          image.src = url;
          await image.decode();
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable.");
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const size = Math.min(canvas.width, canvas.height);
          ctx.drawImage(
            image,
            (canvas.width - size) / 2,
            (canvas.height - size) / 2,
            size,
            size,
          );
          const encoded = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
              (b) =>
                b ? resolve(b) : reject(new Error("Image encoding failed.")),
              format === "PNG" ? "image/png" : "image/jpeg",
              0.95,
            ),
          );
          if (format === "PNG") blob = encoded;
          else
            blob = new Blob(
              [
                new Uint8Array(
                  encodeRasterPdf(
                    [
                      {
                        jpeg: new Uint8Array(await encoded.arrayBuffer()),
                        width: canvas.width,
                        height: canvas.height,
                      },
                    ],
                    "FORM rasterized artwork",
                  ),
                ),
              ],
              { type: "application/pdf" },
            );
        } finally {
          URL.revokeObjectURL(url);
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      downloadExportBlob(`form.${format.toLowerCase()}`, blob);
      setStatus(
        format === "PDF"
          ? "Exported rasterized A4 PDF; no selectable text."
          : `Exported ${format}.`,
      );
    } catch (e) {
      setStatus(`Export failed: ${message(e)}`);
    } finally {
      setBusy(false);
    }
  }
  function effect(index: number, patch: Partial<EffectDraft>) {
    edit({
      ...draft,
      effects: draft.effects.map((e, i) =>
        i === index ? { ...e, ...patch } : e,
      ),
    });
  }
  function move(index: number, by: number) {
    const effects = [...draft.effects],
      target = index + by;
    const a = effects[index],
      b = effects[target];
    if (!a || !b) return;
    effects[index] = b;
    effects[target] = a;
    edit({ ...draft, effects });
  }
  return (
    <div className="form-app">
      <div className="form-toolbar">
        <Button95 onClick={generate} disabled={busy || !!error}>
          Generate
        </Button95>
        <Button95 onClick={() => void save()} disabled={busy || !!error}>
          Save
        </Button95>
        {(["SVG", "PNG", "PDF", "JSON"] as const).map((f) => (
          <Button95
            key={f}
            onClick={() => void exportFile(f)}
            disabled={busy || !!error}
          >
            Export {f}
          </Button95>
        ))}
      </div>
      <ScrollArea95 label="Form editor" className="form-editor-scroll">
        <div className="form-layout">
          <div className="form-controls">
            <fieldset>
              <legend>Geometry</legend>
              <ComboBox95
                id={`${id}-mode`}
                label="Mode"
                value={draft.values.mode}
                options={FORM_MODES.map((v) => ({ value: v, label: v }))}
                onValueChange={(v) => value("mode", v)}
              />
              <label className="form-lock">
                <input
                  type="checkbox"
                  aria-label="Lock Mode"
                  checked={!!draft.locks.mode}
                  onChange={(e) =>
                    edit({
                      ...draft,
                      locks: { ...draft.locks, mode: e.target.checked },
                    })
                  }
                />
                Lock mode
              </label>
              {(Object.keys(FORM_BOUNDS) as (keyof typeof FORM_BOUNDS)[]).map(
                (k) => (
                  <div className="form-field" key={k}>
                    <label htmlFor={`${id}-${k}`}>{LABELS[k]}</label>
                    <input
                      id={`${id}-${k}`}
                      type="number"
                      step={k === "count" ? "1" : "any"}
                      min={FORM_BOUNDS[k][0]}
                      max={FORM_BOUNDS[k][1]}
                      value={draft.values[k]}
                      onChange={(e) => value(k, e.target.value)}
                    />
                    <label className="form-lock">
                      <input
                        type="checkbox"
                        aria-label={`Lock ${LABELS[k]}`}
                        checked={!!draft.locks[k]}
                        onChange={(e) =>
                          edit({
                            ...draft,
                            locks: { ...draft.locks, [k]: e.target.checked },
                          })
                        }
                      />
                      Lock
                    </label>
                  </div>
                ),
              )}
              {(["color", "background"] as const).map((k) => (
                <div className="form-field" key={k}>
                  <label htmlFor={`${id}-${k}`}>
                    {k === "color" ? "Color" : "Background"}
                  </label>
                  <input
                    id={`${id}-${k}`}
                    value={draft.values[k]}
                    maxLength={7}
                    onChange={(e) => value(k, e.target.value)}
                  />
                  <label className="form-lock">
                    <input
                      type="checkbox"
                      aria-label={`Lock ${k}`}
                      checked={!!draft.locks[k]}
                      onChange={(e) =>
                        edit({
                          ...draft,
                          locks: { ...draft.locks, [k]: e.target.checked },
                        })
                      }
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
                value={draft.values.seed}
                maxLength={200}
                onChange={(e) => value("seed", e.target.value)}
              />
              <label className="form-lock">
                <input
                  type="checkbox"
                  checked={draft.seedLocked}
                  onChange={(e) =>
                    edit({ ...draft, seedLocked: e.target.checked })
                  }
                />
                Lock seed
              </label>
            </fieldset>
            <fieldset>
              <legend>Effects</legend>
              <ComboBox95
                id={`${id}-effect`}
                label="New effect"
                value={effectKind}
                options={FORM_EFFECTS.map((v) => ({ value: v, label: v }))}
                onValueChange={(v) => setEffectKind(v as FormEffectKind)}
              />
              <Button95
                disabled={draft.effects.length >= 8}
                onClick={() =>
                  edit({
                    ...draft,
                    effects: [
                      ...draft.effects,
                      {
                        kind: effectKind,
                        amount:
                          effectKind === "scale" || effectKind === "mirrorX"
                            ? "1"
                            : "30",
                        enabled: true,
                      },
                    ],
                  })
                }
              >
                Add effect
              </Button95>
              {draft.effects.map((e, i) => (
                <div className="form-effect" key={`${i}-${e.kind}`}>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Enable effect ${i + 1}`}
                      checked={e.enabled}
                      onChange={(event) =>
                        effect(i, { enabled: event.target.checked })
                      }
                    />
                    {i + 1}. {e.kind}
                  </label>
                  <label>
                    Amount
                    <input
                      type="number"
                      step="any"
                      aria-label={`Effect ${i + 1} amount`}
                      value={e.amount}
                      onChange={(event) =>
                        effect(i, { amount: event.target.value })
                      }
                    />
                  </label>
                  <div className="form-effect-actions">
                    <Button95
                      aria-label={`Move effect ${i + 1} up`}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      Up
                    </Button95>
                    <Button95
                      aria-label={`Move effect ${i + 1} down`}
                      disabled={i === draft.effects.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      Down
                    </Button95>
                    <Button95
                      aria-label={`Remove effect ${i + 1}`}
                      onClick={() =>
                        edit({
                          ...draft,
                          effects: draft.effects.filter((_, j) => j !== i),
                        })
                      }
                    >
                      Remove
                    </Button95>
                  </div>
                </div>
              ))}
            </fieldset>
            <fieldset>
              <legend>History</legend>
              <ComboBox95
                id={`${id}-history`}
                label="Form history"
                value=""
                disabled={!doc.history.length || busy}
                options={[
                  { value: "", label: "Restore form", disabled: true },
                  ...doc.history.map((h, i) => ({
                    value: String(i),
                    label: `${i + 1}. ${h.inputs.mode} ${h.inputs.seed}`,
                  })),
                ]}
                onValueChange={(v) => {
                  const h = doc.history[Number(v)];
                  if (h) {
                    install({
                      ...doc,
                      ...structuredClone(h),
                      version: h.version,
                    });
                    setStatus("Restored form.");
                  }
                }}
              />
            </fieldset>
          </div>
          <section className="form-workspace" aria-label="Form workspace">
            <div className="form-preview">
              <img
                alt="Form preview"
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(formSvg(doc))}`}
              />
            </div>
            <p>
              640 × 640 px · {doc.output.paths.length} paths · {FORM_VERSION}
            </p>
            <p>Effects are vector geometry. PDF export is rasterized.</p>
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
