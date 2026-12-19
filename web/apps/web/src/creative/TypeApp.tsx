import { useEffect, useId, useRef, useState } from "react";
import { promptToSeed } from "../../../../packages/engines/randomness/src/index";
import { createNamedSeed } from "../../../../packages/engines/randomness/src/named-seed";
import { downloadExportBlob } from "../../../../packages/export/src/document-image";
import { encodeRasterPdf } from "../../../../packages/export/src/raster-pdf";
import {
  inspectFont,
  MAX_FONT_BYTES,
} from "../../../../packages/modules/type/src/font";
import {
  createTypeDocument,
  cssString,
  fontSettings,
  PAIR_MODES,
  pairType,
  parseTypeDocument,
  SYSTEM_FONTS,
  systemFont,
  type TypeDocument,
  type TypeFont,
  typeCss,
  typeSnapshot,
  typeSvg,
  typeTokens,
} from "../../../../packages/modules/type/src/index";
import { Button95 } from "../../../../packages/rndm95/src/index";
import { ProjectRepository } from "../../../../packages/storage/src/projects";
import "./type-app.css";
export interface TypeAppProps {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
}
export function TypeApp({ onDirty, initialData }: TypeAppProps) {
  const [doc, setDoc] = useState(
    () => parseTypeDocument(initialData) ?? createTypeDocument(),
  );
  const [fonts, setFonts] = useState<TypeFont[]>([]);
  const [status, setStatus] = useState("Ready.");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState<Record<string, string>>({});
  const [seedPrompt, setSeedPrompt] = useState("");
  const [repository] = useState(() => new ProjectRepository());
  const dirty = useRef(onDirty);
  dirty.current = onDirty;
  const instance = useId();
  const aliases = useRef(new Map<string, string>());
  function runtimeFamily(f: TypeFont) {
    return f.source === "import"
      ? (aliases.current.get(f.family) ?? f.family)
      : f.family;
  }
  const faces = useRef<FontFace[]>([]),
    alive = useRef(true),
    revision = useRef(0),
    current = useRef(doc),
    operation = useRef(0),
    bytesUsed = useRef(0);
  current.current = doc;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      operation.current++;
      for (const f of faces.current) document.fonts.delete(f);
      repository.close();
    };
  }, [repository]);
  useEffect(() => {
    if (initialData === undefined) return;
    const d = parseTypeDocument(initialData);
    if (d) {
      setDoc(d);
      setInvalid({});
      revision.current++;
      dirty.current(false);
      setStatus("Opened TYPE metadata. Reimport any missing local fonts.");
    } else setStatus("Cannot open invalid TYPE data; original retained.");
  }, [initialData]);
  function edit(change: Partial<TypeDocument>) {
    revision.current++;
    setDoc({ ...doc, ...change });
    onDirty(true);
  }
  function generateFromPrompt() {
    const prompt = seedPrompt.trim();
    if (!prompt || busy) return;
    edit({ seed: String(promptToSeed(prompt)), seedLocked: true });
    setSeedPrompt("");
    setStatus("Seed generated from prompt and locked.");
  }
  function generate() {
    if (doc.history.length >= 50) {
      setStatus(
        "History is full. Save or export; existing snapshots were kept.",
      );
      return;
    }
    const seed = doc.seedLocked
      ? doc.seed
      : createNamedSeed([doc.seed, ...doc.history.map((h) => h.seed)]);
    edit({
      ...pairType({ ...doc, seed }),
      history: [...doc.history, typeSnapshot(doc)],
    });
    setStatus(
      "Generated using system-family heuristics, not verified font genealogy.",
    );
  }
  async function importFont(file: File | undefined) {
    if (!file) return;
    const token = ++operation.current;
    setBusy(true);
    let face: FontFace | undefined;
    try {
      if (
        file.size > MAX_FONT_BYTES ||
        bytesUsed.current + file.size > 32 * 1024 * 1024 ||
        faces.current.length >= 16
      )
        throw Error("Font limit: 8 MiB each, 16 files, 32 MiB per window.");
      const bytes = await file.arrayBuffer();
      const meta = inspectFont(bytes, file.name);
      const family = meta.family;
      const alias = `RNDMType${instance.replace(/[^a-zA-Z0-9]/g, "")}_${faces.current.length}`;
      face = new FontFace(alias, bytes);
      await Promise.race([
        face.load(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(Error("Font load timed out.")), 10000),
        ),
      ]);
      if (!alive.current || token !== operation.current) return;
      document.fonts.add(face);
      aliases.current.set(family, alias);
      faces.current.push(face);
      bytesUsed.current += file.size;
      const f: TypeFont = {
        family,
        source: "import",
        fileName: file.name,
        axes: meta.axes,
        values: Object.fromEntries(meta.axes.map((a) => [a.tag, a.default])),
        notice: meta.notice,
      };
      setFonts((fs) => [...fs.filter((x) => x.family !== family), f]);
      edit({
        heading:
          doc.heading.source === "import" && doc.heading.family === family
            ? {
                ...f,
                values: Object.fromEntries(
                  f.axes.map((a) => [
                    a.tag,
                    Math.max(
                      a.min,
                      Math.min(a.max, doc.heading.values[a.tag] ?? a.default),
                    ),
                  ]),
                ),
              }
            : f,
      });
      setStatus(
        `${family}: ${meta.notice} Memory only; bytes are not saved or exported.`,
      );
    } catch (e) {
      if (alive.current) setStatus(String(e));
    } finally {
      if (alive.current && token === operation.current) setBusy(false);
    }
  }
  async function save() {
    const saved = structuredClone(doc),
      r = revision.current;
    setBusy(true);
    try {
      const bundle = await repository.save({
        title: `Type ${saved.text.slice(0, 40)}`,
        kind: "type",
        payload: JSON.parse(JSON.stringify(saved)),
        experiment: {
          module: "type",
          engineVersion: saved.engineVersion,
          datasetVersion: saved.datasetVersion,
          seed: saved.seed,
          inputs: JSON.parse(JSON.stringify(typeSnapshot(saved))),
          locks: JSON.parse(JSON.stringify(saved.locks)),
          output: JSON.parse(JSON.stringify(typeTokens(saved))),
          parentId: null,
        },
      });
      const read = await repository.load(bundle.project.id);
      if (JSON.stringify(read?.assets[0]?.payload) !== JSON.stringify(saved))
        throw Error("Saved readback differs.");
      if (alive.current) {
        const unchanged = current.current === doc && r === revision.current;
        if (unchanged) onDirty(false);
        setStatus(
          unchanged
            ? "Saved locally and verified. Font bytes were not saved."
            : "Snapshot saved; newer edits remain unsaved.",
        );
      }
    } catch (e) {
      if (alive.current) setStatus(`Save failed: ${String(e)}`);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function exportFile(format: string) {
    const saved = structuredClone(doc),
      token = ++operation.current;
    setBusy(true);
    let canvas: HTMLCanvasElement | undefined;
    try {
      let blob: Blob;
      if (format === "JSON" || format === "tokens")
        blob = new Blob(
          [
            JSON.stringify(
              format === "tokens" ? typeTokens(saved) : saved,
              null,
              2,
            ),
          ],
          { type: "application/json" },
        );
      else if (format === "CSS")
        blob = new Blob([typeCss(saved)], { type: "text/css" });
      else if (format === "SVG")
        blob = new Blob([typeSvg(saved)], { type: "image/svg+xml" });
      else {
        await Promise.race([
          document.fonts.ready,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(Error("Font readiness timed out.")), 10000),
          ),
        ]);
        if (!alive.current || token !== operation.current) return;
        canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 900;
        const c = canvas.getContext("2d");
        if (!c) throw Error("Canvas unavailable.");
        c.fillStyle = "white";
        c.fillRect(0, 0, 1200, 900);
        c.fillStyle = "black";
        c.textAlign = "center";
        c.translate(600, 450);
        c.rotate((saved.rotation * Math.PI) / 180);
        c.scale(saved.width / 100, 1);
        for (let i = 0; i < 4; i++) {
          const f = i === 0 ? saved.heading : saved.body;
          c.font = `${Math.min(144, saved.size * saved.ratio ** (2 - i - ["display", "heading", "body", "technical"].indexOf(saved.role)))}px ${cssString(runtimeFamily(f))}`;
          c.letterSpacing = `${saved.tracking}px`;
          c.fillText(saved.text, 0, (i - 1.5) * 150);
        }
        if (format === "PNG")
          blob = await new Promise<Blob>((resolve, reject) =>
            canvas!.toBlob(
              (b) => (b ? resolve(b) : reject(Error("PNG encoding failed."))),
              "image/png",
            ),
          );
        else {
          const jpeg = Uint8Array.from(
            atob(canvas.toDataURL("image/jpeg", 0.94).split(",")[1]!),
            (c) => c.charCodeAt(0),
          );
          blob = new Blob(
            [
              encodeRasterPdf(
                [{ jpeg, width: 1200, height: 900 }],
                "TYPE specimen",
              ).slice().buffer as ArrayBuffer,
            ],
            { type: "application/pdf" },
          );
        }
      }
      if (alive.current && token === operation.current) {
        downloadExportBlob(
          `type.${format === "tokens" ? "tokens.json" : format.toLowerCase()}`,
          blob,
        );
        setStatus(
          format === "PDF"
            ? "Exported raster PDF; no selectable text or embedded fonts."
            : format === "PNG"
              ? "Exported PNG. Canvas uses font defaults; variable-axis fidelity is not guaranteed."
              : "Exported. SVG/CSS reference families only; no font bytes or outlines.",
        );
      }
    } catch (e) {
      if (alive.current) setStatus(`Export failed: ${String(e)}`);
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (alive.current && token === operation.current) setBusy(false);
    }
  }
  const missing = [doc.heading, doc.body].filter(
    (f) => f.source === "import" && !fonts.some((x) => x.family === f.family),
  );
  const options = [
    ...SYSTEM_FONTS.map(systemFont),
    ...fonts,
    ...missing.filter(
      (f, i, a) => a.findIndex((x) => x.family === f.family) === i,
    ),
  ];
  const blocked =
    busy || Object.keys(invalid).length > 0 || doc.text.trim() === "";
  return (
    <div className="type-app">
      <div className="type-toolbar">
        <Button95 onClick={generate} disabled={blocked}>
          Generate
        </Button95>
        <Button95 onClick={() => void save()} disabled={blocked}>
          Save
        </Button95>
        {["SVG", "PNG", "PDF", "CSS", "tokens", "JSON"].map((f) => (
          <Button95
            key={f}
            onClick={() => void exportFile(f)}
            disabled={blocked}
          >
            Export {f}
          </Button95>
        ))}
        {busy && (
          <Button95
            onClick={() => {
              operation.current++;
              setBusy(false);
              setStatus("Operation cancelled.");
            }}
          >
            Cancel
          </Button95>
        )}
      </div>
      <div className="type-workspace">
        <aside className="type-inspector">
          <label>
            Font import
            <input
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              disabled={busy}
              onChange={(e) => {
                void importFont(e.currentTarget.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </label>
          {(["heading", "body"] as const).map((role) => (
            <fieldset key={role}>
              <legend>
                {role === "heading" ? "Heading font" : "Body font"}
              </legend>
              <label>
                Family {role}
                <select
                  value={doc[role].family}
                  onChange={(e) =>
                    edit({
                      [role]: options.find((f) => f.family === e.target.value)!,
                    })
                  }
                >
                  {options.map((f) => (
                    <option key={`${f.source}:${f.family}`} value={f.family}>
                      {f.family}
                      {f.source === "import" ? " (local)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={doc.locks[role]}
                  onChange={(e) =>
                    edit({ locks: { ...doc.locks, [role]: e.target.checked } })
                  }
                />
                Lock {role}
              </label>
              {doc[role].axes.map((a) => (
                <label key={a.tag}>
                  {role} axis {a.tag}
                  <input
                    type="range"
                    min={a.min}
                    max={a.max}
                    step={(a.max - a.min) / 1000 || 1}
                    value={doc[role].values[a.tag]}
                    onChange={(e) =>
                      edit({
                        [role]: {
                          ...doc[role],
                          values: {
                            ...doc[role].values,
                            [a.tag]: Number(e.target.value),
                          },
                        },
                      })
                    }
                  />
                  <output>{doc[role].values[a.tag]}</output>
                </label>
              ))}
              {doc[role].notice && <small>{doc[role].notice}</small>}
            </fieldset>
          ))}
          <label>
            Pairing mode
            <select
              value={doc.mode}
              onChange={(e) =>
                edit({ mode: e.target.value as TypeDocument["mode"] })
              }
            >
              {PAIR_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Seed
            <input
              value={doc.seed}
              maxLength={200}
              onChange={(e) => edit({ seed: e.target.value, seedLocked: true })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={doc.seedLocked}
              onChange={(e) => edit({ seedLocked: e.target.checked })}
            />
            Lock seed
          </label>
          <label className="seed-generation-panel">
            Seed Generation
            <input
              type="text"
              placeholder="Enter prompt (e.g. 'vibrant autumn landscape')"
              value={seedPrompt}
              onChange={(e) => setSeedPrompt(e.target.value)}
              maxLength={200}
            />
            <Button95 onClick={generateFromPrompt} disabled={busy || !seedPrompt}>
              Generate Seed
            </Button95>
          </label>
          <label>
            Specimen text
            <textarea
              maxLength={400}
              value={doc.text}
              onChange={(e) => edit({ text: e.target.value })}
            />
          </label>
          <label>
            Role
            <select
              value={doc.role}
              onChange={(e) =>
                edit({ role: e.target.value as TypeDocument["role"] })
              }
            >
              {["display", "heading", "body", "technical"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          {(
            [
              ["size", "Size", 8, 144],
              ["ratio", "Type scale", 1, 2],
              ["tracking", "Tracking", -5, 20],
              ["rotation", "Rotation", -45, 45],
              ["width", "Geometric width %", 50, 150],
            ] as const
          ).map(([k, label, min, max]) => (
            <label key={k}>
              {label}
              <input
                type="number"
                min={min}
                max={max}
                step="any"
                value={invalid[k] ?? doc[k]}
                onChange={(e) => {
                  const s = e.target.value,
                    v = s.trim() === "" ? NaN : Number(s);
                  revision.current++;
                  onDirty(true);
                  if (!Number.isFinite(v) || v < min || v > max)
                    setInvalid({ ...invalid, [k]: s });
                  else {
                    const next = { ...invalid };
                    delete next[k];
                    setInvalid(next);
                    edit({ [k]: v });
                  }
                }}
              />
            </label>
          ))}
          {doc.history.map((h, i) => (
            <Button95
              // biome-ignore lint/suspicious/noArrayIndexKey: history is strictly append-only.
              key={i}
              onClick={() => {
                edit({ ...h });
                setInvalid({});
              }}
            >
              Restore {i + 1}
            </Button95>
          ))}
        </aside>
        <section className="type-canvas" aria-label="Type specimen">
          <div className="type-sheet">
            {[0, 1, 2, 3].map((i) => {
              const f = i === 0 ? doc.heading : doc.body;
              const roleIndex = [
                "display",
                "heading",
                "body",
                "technical",
              ].indexOf(doc.role);
              return (
                <p
                  key={i}
                  style={{
                    fontFamily: cssString(runtimeFamily(f)),
                    fontVariationSettings: fontSettings(f),
                    fontSize: Math.min(
                      144,
                      doc.size * doc.ratio ** (1 - i + (1 - roleIndex)),
                    ),
                    letterSpacing: doc.tracking,
                    transform: `rotate(${doc.rotation}deg) scaleX(${doc.width / 100})`,
                  }}
                >
                  {doc.text}
                </p>
              );
            })}
          </div>
        </section>
      </div>
      {missing.length > 0 && (
        <div role="alert">
          Missing local font: {missing.map((f) => f.family).join(", ")}.
          Reimport it; fallback is currently shown.
        </div>
      )}
      {Object.keys(invalid).length > 0 && (
        <div role="alert">
          Enter numbers within the indicated limits before saving or exporting.
        </div>
      )}
      <details>
        <summary>Font and export information</summary>Imports stay in this
        window only. Saves and exports contain metadata, not font files.
        Reimport after reopening. Pairing is seeded system-family heuristics;
        historical and superfamily labels are suggestions, not verified
        genealogy. Width is geometric scaling, not a variable axis. Browser
        shaping is used; SVG preserves text and family references, not outlines,
        embedding or portable shaping guarantees. PNG/PDF use Canvas default
        axes and may differ for variable fonts. Specimens are a bounded fixed
        artboard; long text can extend beyond it. Respect font licensing.
      </details>
      <div role="status" className="type-status">
        {status}
      </div>
    </div>
  );
}
