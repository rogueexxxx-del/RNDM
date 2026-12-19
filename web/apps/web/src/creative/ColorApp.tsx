import { useEffect, useId, useRef, useState } from "react";
import {
  classifyContrast,
  contrastRatio,
  parseHex,
  requireHex,
  rgbToHsl,
  rgbToOklch,
  toHex,
} from "../../../../packages/engines/color/src/index";
import { createNamedSeed } from "../../../../packages/engines/randomness/src/named-seed";
import { downloadExportBlob } from "../../../../packages/export/src/document-image";
import { paletteAse } from "../../../../packages/modules/color/src/ase";
import { extractImage } from "../../../../packages/modules/color/src/image";
import {
  COLOR_DATASET_VERSION,
  COLOR_VERSION,
  type ColorDocument,
  colorDataset,
  generatePalette,
  HARMONIES,
  type PaletteInputs,
  paletteCss,
  paletteGpl,
  paletteSvg,
  parseColorDocument,
} from "../../../../packages/modules/color/src/index";
import {
  Button95,
  ComboBox95,
  MenuBar95,
} from "../../../../packages/rndm95/src/index";
import { ProjectRepository } from "../../../../packages/storage/src/projects";
import "./creative.css";
import "./color-app.css";
export interface ColorAppProps {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
  onSendToBrief?: (palette: string[]) => void;
}
function initial(data: unknown): ColorDocument {
  const parsed = parseColorDocument(data);
  if (parsed) return parsed;
  const inputs: PaletteInputs = {
    seed: createNamedSeed(),
    harmony: "analogous",
    count: 5,
  };
  const result = generatePalette(inputs);
  if (!result.ok) throw new Error(result.error);
  return {
    kind: "color",
    engineVersion: COLOR_VERSION,
    datasetVersion: COLOR_DATASET_VERSION,
    inputs,
    colors: result.colors,
    locks: {},
    history: [],
  };
}
function HexEditor({
  value,
  index,
  onCommit,
  disabled,
  onDraft,
}: {
  value: string;
  index: number;
  onCommit: (hex: string) => void;
  disabled: boolean;
  onDraft: (value: string | null) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [edited, setEdited] = useState(false);
  useEffect(() => {
    setDraft(value);
    setEdited(false);
  }, [value]);
  const parsed = parseHex(draft);
  const invalid = !parsed;
  function commit() {
    if (parsed && edited) {
      onCommit(toHex(parsed));
      setEdited(false);
      onDraft(null);
    }
  }
  return (
    <label>
      HEX {index + 1}
      <input
        type="text"
        aria-label={`HEX ${index + 1}`}
        aria-invalid={invalid}
        disabled={disabled}
        value={draft}
        maxLength={7}
        onChange={(e) => {
          setDraft(e.target.value);
          setEdited(true);
          onDraft(e.target.value);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setDraft(value);
            setEdited(false);
            onDraft(null);
          }
        }}
      />
      {invalid && (
        <small role="alert">
          Use #RGB or #RRGGBB. Escape restores the saved color.
        </small>
      )}
    </label>
  );
}
export function ColorApp({
  onDirty,
  initialData,
  onSendToBrief,
}: ColorAppProps) {
  const [doc, setDoc] = useState(() => initial(initialData));
  const prefix = useId();
  const imageInput = useRef<HTMLInputElement>(null);
  const [countDraft, setCountDraft] = useState(String(doc.inputs.count));
  const [hexDrafts, setHexDrafts] = useState<Record<number, string>>({});
  useEffect(() => setCountDraft(String(doc.inputs.count)), [doc.inputs.count]);
  const countValid =
    countDraft.trim() !== "" &&
    Number.isInteger(Number(countDraft)) &&
    Number(countDraft) >= 2 &&
    Number(countDraft) <= 12;
  const draftsValid =
    countValid && Object.values(hexDrafts).every((value) => !!parseHex(value));
  const latest = useRef(doc);
  latest.current = doc;
  const [seedLocked, setSeedLocked] = useState(false),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(
      initialData !== undefined && !parseColorDocument(initialData)
        ? "Saved COLOR document could not be opened; original unchanged."
        : "Ready.",
    );
  const [foreground, setForeground] = useState(0),
    [background, setBackground] = useState(1);
  const [repository] = useState(() => new ProjectRepository());
  useEffect(() => () => repository.close(), [repository]);
  const dirty = useRef(onDirty);
  dirty.current = onDirty;
  useEffect(() => {
    if (initialData !== undefined) {
      const parsed = parseColorDocument(initialData);
      if (parsed) {
        setDoc(parsed);
        setHexDrafts({});
        setStatus("Opened saved COLOR document.");
        dirty.current(false);
      } else
        setStatus(
          "Saved COLOR document could not be opened; original unchanged.",
        );
    }
  }, [initialData]);
  function update(next: ColorDocument) {
    setDoc(next);
    onDirty(true);
  }
  function run(upgrade = false) {
    try {
      if (doc.history.length >= 1000)
        throw new Error(
          "History is full. Save this project and start a new palette; existing snapshots were kept.",
        );
      const inputs = {
        ...doc.inputs,
        seed: seedLocked
          ? doc.inputs.seed
          : createNamedSeed(
              doc.history.map((s) => s.inputs.seed).concat(doc.inputs.seed),
            ),
      };
      const version = upgrade
        ? COLOR_VERSION
        : (doc.engineVersion ?? "color-hsl-v1");
      const result = generatePalette(inputs, doc.locks, version);
      if (!result.ok) {
        setStatus(result.error);
        return;
      }
      const snapshot = {
        inputs,
        colors: result.colors,
        locks: { ...doc.locks },
        engineVersion: version,
        datasetVersion: colorDataset(version),
      };
      update({
        ...doc,
        ...snapshot,
        history: [...doc.history, snapshot],
      });
      setStatus("Generated palette.");
    } catch (error) {
      setStatus(`Generation failed: ${String(error)}`);
    }
  }
  function edit(index: number, hex: string) {
    const colors = [...doc.colors];
    colors[index] = hex;
    update({ ...doc, colors, locks: { ...doc.locks, [index]: hex } });
  }
  async function save() {
    const snapshot = doc;
    if (!draftsValid || !parseColorDocument(snapshot)) {
      setStatus("Save failed: invalid document. Generate valid inputs first.");
      return;
    }
    setBusy(true);
    try {
      const bundle = await repository.save({
        title: `Palette ${snapshot.inputs.seed}`.slice(0, 120),
        kind: "color",
        payload: JSON.parse(JSON.stringify(snapshot)),
        experiment: {
          module: "color",
          engineVersion: snapshot.engineVersion ?? "color-hsl-v1",
          datasetVersion:
            snapshot.datasetVersion ??
            colorDataset(snapshot.engineVersion ?? "color-hsl-v1"),
          seed: snapshot.inputs.seed,
          inputs: JSON.parse(JSON.stringify(snapshot.inputs)),
          locks: JSON.parse(JSON.stringify(snapshot.locks)),
          output: { colors: snapshot.colors },
          parentId: null,
        },
      });
      const readback = await repository.load(bundle.project.id);
      if (
        JSON.stringify(readback?.assets[0]?.payload) !==
        JSON.stringify(snapshot)
      )
        throw new Error("Saved document verification failed");
      if (latest.current === snapshot) onDirty(false);
      setStatus(
        latest.current === snapshot
          ? "Saved locally. Open it from Projects."
          : "Snapshot saved; newer changes remain unsaved.",
      );
    } catch (error) {
      setStatus(`Save failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  }
  async function exportFile(format: string) {
    setBusy(true);
    try {
      let blob: Blob;
      if (!draftsValid || (format === "JSON" && !parseColorDocument(doc)))
        throw new Error(
          "Resolve input drafts and Generate before exporting this document.",
        );
      if (format === "PNG") {
        const canvas = document.createElement("canvas");
        canvas.width = doc.colors.length * 120;
        canvas.height = 160;
        try {
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          doc.colors.forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.fillRect(i * 120, 0, 120, 160);
          });
          blob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
              (b) =>
                b ? resolve(b) : reject(new Error("PNG encoding failed")),
              "image/png",
            ),
          );
        } finally {
          canvas.width = canvas.height = 0;
        }
      } else if (format === "ASE") {
        blob = new Blob([new Uint8Array(paletteAse(doc.colors))], {
          type: "application/octet-stream",
        });
      } else {
        const content =
          format === "JSON"
            ? JSON.stringify(doc, null, 2)
            : format === "CSS"
              ? paletteCss(doc.colors)
              : format === "SVG"
                ? paletteSvg(doc.colors)
                : paletteGpl(doc.colors);
        blob = new Blob([content], {
          type:
            format === "JSON"
              ? "application/json"
              : format === "SVG"
                ? "image/svg+xml"
                : format === "CSS"
                  ? "text/css"
                  : "text/plain",
        });
      }
      downloadExportBlob(`palette.${format.toLowerCase()}`, blob);
      setStatus(`Exported ${format}.`);
    } catch (error) {
      setStatus(`Export failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  }
  async function extract(file: File) {
    setBusy(true);
    try {
      if (doc.history.length >= 1000)
        throw new Error("History is full. Existing snapshots were kept.");
      if (!draftsValid)
        throw new Error("Resolve input drafts before extracting an image.");
      const valid = generatePalette(
        doc.inputs,
        doc.locks,
        doc.engineVersion ?? "color-hsl-v1",
      );
      if (!valid.ok) throw new Error(valid.error);
      const colors = await extractImage(file, doc.inputs.count);
      const next = Array.from({ length: doc.inputs.count }, (_, i) => {
        const color = doc.locks[i] ?? colors[i % colors.length];
        if (!color) throw new Error("Image did not produce a usable palette.");
        return color;
      });
      const snapshot = {
        inputs: { ...doc.inputs },
        colors: next,
        locks: { ...doc.locks },
      };
      update({
        ...doc,
        ...snapshot,
        history: [...doc.history, snapshot],
      });
      setStatus(
        `Extracted ${colors.length} sampled colors locally. Locks preserved; original file unchanged.`,
      );
    } catch (error) {
      setStatus(`Image extraction failed: ${String(error)}`);
    } finally {
      setBusy(false);
    }
  }
  const fg = doc.colors[Math.min(foreground, doc.colors.length - 1)],
    bg = doc.colors[Math.min(background, doc.colors.length - 1)];
  if (!fg || !bg) throw new Error("Invalid contrast palette");
  const ratio = contrastRatio(requireHex(fg), requireHex(bg)),
    grades = classifyContrast(ratio);
  return (
    <div className="creative-app color-app">
      <MenuBar95
        label="Color menu"
        menus={[
          {
            id: "file",
            label: "File",
            items: [
              ...(doc.engineVersion !== COLOR_VERSION
                ? [
                    {
                      id: "upgrade",
                      label: "Use latest generator",
                      disabled: busy || !draftsValid,
                      onSelect: () => run(true),
                    },
                  ]
                : []),
              {
                id: "save",
                label: "Save",
                disabled: busy || !draftsValid,
                onSelect: () => void save(),
              },
              ...["JSON", "CSS", "SVG", "PNG", "GPL", "ASE"].map((format) => ({
                id: format,
                label: `Export ${format}`,
                disabled: busy || !draftsValid,
                onSelect: () => void exportFile(format),
              })),
            ],
          },
        ]}
      />
      <div className="creative-toolbar">
        <Button95 disabled={busy || !draftsValid} onClick={() => run()}>
          Generate
        </Button95>
        <Button95 disabled={busy || !draftsValid} onClick={() => void save()}>
          Save
        </Button95>
        <label>
          Seed
          <input
            className="creative-seed-input"
            disabled={busy}
            value={doc.inputs.seed}
            maxLength={200}
            onChange={(e) => {
              setSeedLocked(true);
              update({
                ...doc,
                inputs: { ...doc.inputs, seed: e.target.value },
              });
            }}
          />
        </label>
        <label className="creative-check">
          <input
            type="checkbox"
            disabled={busy}
            checked={seedLocked}
            onChange={(e) => setSeedLocked(e.target.checked)}
          />
          Lock seed
        </label>
      </div>
      <div className="color-workspace">
        <fieldset>
          <legend>Palette</legend>
          <div className="color-parameters">
            <div className="color-choice">
              <ComboBox95
                id={`${prefix}-harmony`}
                label="Harmony"
                value={doc.inputs.harmony}
                disabled={busy}
                options={HARMONIES.map((value) => ({ value, label: value }))}
                onValueChange={(value) =>
                  update({
                    ...doc,
                    inputs: {
                      ...doc.inputs,
                      harmony: value as PaletteInputs["harmony"],
                    },
                  })
                }
              />
            </div>
            <label>
              Swatches
              <input
                type="number"
                min="2"
                max="12"
                value={countDraft}
                aria-invalid={!countValid}
                disabled={busy}
                onChange={(e) => {
                  setCountDraft(e.target.value);
                  onDirty(true);
                  const n = e.target.valueAsNumber;
                  if (Number.isInteger(n) && n >= 2 && n <= 12)
                    update({ ...doc, inputs: { ...doc.inputs, count: n } });
                }}
              />
            </label>
            <div className="color-choice">
              <Button95
                disabled={busy || !draftsValid}
                onClick={() => imageInput.current?.click()}
              >
                Extract image
              </Button95>
              <input
                type="file"
                aria-label="Extract image"
                ref={imageInput}
                hidden
                accept="image/png,image/jpeg,image/webp"
                disabled={busy || !draftsValid}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void extract(file);
                }}
              />
            </div>
          </div>
          {!countValid && <span role="alert">Use 2–12 swatches.</span>}
          <div className="color-swatches">
            {doc.colors.map((hex, i) => {
              const rgb = requireHex(hex),
                hsl = rgbToHsl(rgb),
                ok = rgbToOklch(rgb);
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: Slots have fixed positional identity; colors change, slots do not reorder.
                <div className="color-swatch" key={`slot-${i}`}>
                  <div
                    role="img"
                    className="color-chip"
                    style={{ background: hex }}
                    aria-label={`Swatch ${i + 1} ${hex}`}
                  />
                  <HexEditor
                    disabled={busy}
                    value={hex}
                    index={i}
                    onCommit={(value) => edit(i, value)}
                    onDraft={(value) => {
                      onDirty(true);
                      setHexDrafts((previous) => {
                        const next = { ...previous };
                        if (value === null) delete next[i];
                        else next[i] = value;
                        return next;
                      });
                    }}
                  />
                  <label>
                    <input
                      type="checkbox"
                      disabled={busy}
                      aria-label={`Lock swatch ${i + 1}`}
                      checked={Object.hasOwn(doc.locks, i)}
                      onChange={(e) => {
                        const locks = { ...doc.locks };
                        if (e.target.checked) locks[i] = hex;
                        else delete locks[i];
                        update({ ...doc, locks });
                      }}
                    />
                    Lock
                  </label>
                  <small>
                    RGB {rgb.r}, {rgb.g}, {rgb.b}
                    <br />
                    HSL {hsl.h.toFixed(1)}°, {hsl.s.toFixed(1)}%,{" "}
                    {hsl.l.toFixed(1)}%<br />
                    OKLCH {ok.l.toFixed(3)}, {ok.c.toFixed(3)},{" "}
                    {ok.h.toFixed(1)}°
                  </small>
                </div>
              );
            })}
          </div>
          <div
            className="color-gradient"
            role="img"
            aria-label="Palette gradient in sRGB"
            style={{
              background: `linear-gradient(90deg in srgb,${doc.colors.join(",")})`,
            }}
          />
          {onSendToBrief && (
            <Button95
              disabled={busy || !draftsValid}
              onClick={() => onSendToBrief([...doc.colors])}
            >
              Send to BRIEF
            </Button95>
          )}
        </fieldset>
        <fieldset>
          <legend>WCAG contrast</legend>
          <div className="color-parameters">
            {(["Foreground", "Background"] as const).map((label, i) => (
              <div className="color-choice" key={label}>
                <ComboBox95
                  id={`${prefix}-contrast-${i}`}
                  label={label}
                  disabled={busy}
                  value={String(
                    Math.min(
                      i === 0 ? foreground : background,
                      doc.colors.length - 1,
                    ),
                  )}
                  options={doc.colors.map((c, n) => ({
                    value: String(n),
                    label: `${n + 1}: ${c}`,
                  }))}
                  onValueChange={(value) =>
                    (i === 0 ? setForeground : setBackground)(Number(value))
                  }
                />
              </div>
            ))}
          </div>
          <div
            className="color-contrast-preview"
            role="img"
            aria-label={`Text contrast sample: The quick brown fox. ${ratio.toFixed(2)} to 1. Normal AA ${grades.aaNormal ? "pass" : "fail"}.`}
            style={{ color: fg, backgroundColor: bg }}
          >
            <span aria-hidden="true">
              The quick brown fox
              <br />
              <strong>Large text preview</strong>
            </span>
          </div>
          <p>
            {ratio.toFixed(2)}:1 · Normal: AA{" "}
            {grades.aaNormal ? "pass" : "fail"}, AAA{" "}
            {grades.aaaNormal ? "pass" : "fail"} · Large: AA{" "}
            {grades.aaLarge ? "pass" : "fail"}, AAA{" "}
            {grades.aaaLarge ? "pass" : "fail"}
          </p>
          <small>
            WCAG 2.2 opaque sRGB. Large text: at least 18 pt, or 14 pt bold.
            Ratios are classified before rounding.
          </small>
        </fieldset>
        <fieldset>
          <legend>History ({doc.history.length})</legend>
          <div className="color-history">
            {doc.history.slice(-20).map((s, i) => (
              <Button95
                disabled={busy}
                // biome-ignore lint/suspicious/noArrayIndexKey: History snapshots are append-only and not reordered.
                key={`${doc.history.length - Math.min(20, doc.history.length) + i}-${s.inputs.seed}`}
                onClick={() => {
                  update({
                    ...doc,
                    ...structuredClone(s),
                    engineVersion: s.engineVersion ?? "color-hsl-v1",
                    datasetVersion:
                      s.datasetVersion ??
                      colorDataset(s.engineVersion ?? "color-hsl-v1"),
                  });
                  setHexDrafts({});
                  setStatus("Restored history snapshot.");
                }}
              >
                {doc.history.length - Math.min(20, doc.history.length) + i + 1}.{" "}
                {s.inputs.seed}
              </Button95>
            ))}
          </div>
          <small>
            Latest 20 shown. Save and JSON retain up to 1000 snapshots. HSL
            harmony; displayed OKLCH is converted from sRGB. Extraction samples
            a 256 px histogram; no upload. ASE export is not yet available.
          </small>
        </fieldset>
      </div>
      <div className="creative-status" role="status">
        {status}
      </div>
    </div>
  );
}
