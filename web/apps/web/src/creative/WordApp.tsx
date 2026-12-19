import { useEffect, useId, useRef, useState } from "react";
import { createNamedSeed } from "../../../../packages/engines/randomness/src/named-seed";
import {
  DATASET_VERSION,
  downloadCreative,
  generateWords,
  LANGUAGE_VERSION,
  type LanguageVersion,
  languageDataset,
  parseWordDocument,
  TONES,
  WORD_MODES,
  type WordDocument,
  type WordInputs,
  type WordMode,
  wordCsv,
} from "../../../../packages/modules/word/src/index";
import {
  Button95,
  ComboBox95,
  MenuBar95,
  ScrollArea95,
} from "../../../../packages/rndm95/src/index";
import { ProjectRepository } from "../../../../packages/storage/src/projects";
import "./creative.css";
export interface WordAppProps {
  onDirty: (dirty: boolean) => void;
  initialData?: unknown;
  onSendToBrief?: (name: string) => void;
}
const defaultInputs: WordInputs = {
  seed: "word-1",
  mode: "names",
  count: 8,
  language: "en",
  minLength: 1,
  maxLength: 80,
  tone: "any",
  include: "",
  exclude: "",
};
function initial(value: unknown): WordDocument {
  const parsed = parseWordDocument(value);
  if (parsed) return parsed;
  const inputs = { ...defaultInputs, seed: createNamedSeed() };
  const result = generateWords(inputs);
  return {
    kind: "word",
    engineVersion: LANGUAGE_VERSION,
    datasetVersion: DATASET_VERSION,
    inputs,
    words: result.ok ? result.words : [],
    locks: {},
    history: [],
  };
}
export function WordApp({ onDirty, initialData, onSendToBrief }: WordAppProps) {
  const dirtyRef = useRef(onDirty);
  dirtyRef.current = onDirty;
  const id = useId();
  const [doc, setDoc] = useState(() => initial(initialData));
  const latestDoc = useRef(doc);
  latestDoc.current = doc;
  const [repository] = useState(() => new ProjectRepository());
  useEffect(() => () => repository.close(), [repository]);
  const [status, setStatus] = useState(
    initialData !== undefined && !parseWordDocument(initialData)
      ? "Saved WORD document could not be opened; the original is unchanged."
      : "English dataset. Syllables are estimated; names are not availability checked.",
  );
  const [busy, setBusy] = useState(false);
  const [seedLocked, setSeedLocked] = useState(false);
  useEffect(() => {
    if (initialData !== undefined) {
      const parsed = parseWordDocument(initialData);
      if (parsed) {
        setDoc(parsed);
        setStatus("Opened saved WORD document.");
        dirtyRef.current(false);
      } else
        setStatus(
          "Saved WORD document could not be opened; the original is unchanged.",
        );
    }
  }, [initialData]);
  function inputs(patch: Partial<WordInputs>) {
    setDoc((d) => ({ ...d, inputs: { ...d.inputs, ...patch } }));
    onDirty(true);
  }
  function generate(upgrade?: LanguageVersion) {
    const engineVersion = upgrade ?? doc.engineVersion ?? "language-v1";
    const datasetVersion = languageDataset(engineVersion);
    const runInputs = {
      ...doc.inputs,
      seed: seedLocked
        ? doc.inputs.seed
        : createNamedSeed([
            doc.inputs.seed,
            ...doc.history.map((item) => item.inputs.seed),
          ]),
    };
    const result = generateWords(runInputs, doc.locks, engineVersion);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    setDoc((d) => ({
      ...d,
      inputs: runInputs,
      engineVersion,
      datasetVersion,
      words: result.words,
      history: [
        ...d.history,
        {
          inputs: { ...runInputs },
          engineVersion,
          datasetVersion,
          words: [...result.words],
          locks: { ...d.locks },
        },
      ],
    }));
    onDirty(true);
    setStatus(`Generated ${result.words.length} unique results.`);
  }
  function edit(index: number, value: string) {
    setDoc((d) => ({
      ...d,
      words: d.words.map((w, i) => (i === index ? value : w)),
      locks: { ...d.locks, [index]: value },
    }));
    onDirty(true);
  }
  async function save() {
    if (!parseWordDocument(doc)) {
      setStatus(
        "Save failed: invalid document inputs. Generate a valid result first.",
      );
      return;
    }
    setBusy(true);
    try {
      const bundle = await repository.save({
        title: doc.words[0] || "Word collection",
        kind: "word",
        payload: JSON.parse(JSON.stringify(doc)),
        experiment: {
          module: "word",
          engineVersion: doc.engineVersion ?? "language-v1",
          datasetVersion: languageDataset(doc.engineVersion ?? "language-v1"),
          seed: doc.inputs.seed,
          inputs: JSON.parse(JSON.stringify(doc.inputs)),
          locks: JSON.parse(JSON.stringify(doc.locks)),
          output: [...doc.words],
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
  function exportFile(format: "txt" | "csv" | "json") {
    try {
      downloadCreative(
        `words.${format}`,
        format === "json"
          ? JSON.stringify(doc, null, 2)
          : format === "csv"
            ? wordCsv(doc.words)
            : doc.words.join("\n"),
        format === "json"
          ? "application/json"
          : format === "csv"
            ? "text/csv;charset=utf-8"
            : "text/plain;charset=utf-8",
      );
      setStatus(`Exported ${format.toUpperCase()}.`);
    } catch (e) {
      setStatus(`Export failed: ${String(e)}`);
    }
  }
  async function copy() {
    try {
      if (!navigator.clipboard)
        throw new Error("Clipboard unavailable; export TXT instead.");
      await navigator.clipboard.writeText(doc.words.join("\n"));
      setStatus("Copied results.");
    } catch (e) {
      setStatus(`Copy failed: ${String(e)}`);
    }
  }
  return (
    <div className="creative-app">
      <MenuBar95
        label="Word menu"
        menus={[
          {
            id: "file",
            label: "File",
            items: [
              ...((doc.engineVersion ?? "language-v1") === "language-v1"
                ? [
                    {
                      id: "upgrade",
                      label: "Use latest generator",
                      onSelect: () => generate(LANGUAGE_VERSION),
                    },
                  ]
                : []),
              {
                id: "save",
                label: "Save",
                disabled: busy,
                onSelect: () => void save(),
              },
              ...(["txt", "csv", "json"] as const).map((f) => ({
                id: f,
                label: `Export ${f.toUpperCase()}`,
                onSelect: () => exportFile(f),
              })),
            ],
          },
          {
            id: "edit",
            label: "Edit",
            items: [
              {
                id: "copy",
                label: "Copy results",
                onSelect: () => void copy(),
              },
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
          options={WORD_MODES.map((value) => ({ value, label: value }))}
          onValueChange={(value) => inputs({ mode: value as WordMode })}
        />
        <label>
          Count
          <input
            type="number"
            min="1"
            max="50"
            value={Number.isNaN(doc.inputs.count) ? "" : doc.inputs.count}
            onChange={(e) =>
              inputs({
                count:
                  e.target.value === "" ? Number.NaN : Number(e.target.value),
              })
            }
          />
        </label>
      </div>
      <div className="creative-workspace">
        <aside className="creative-properties">
          <fieldset>
            <legend>English filters</legend>
            <label>
              Minimum length
              <input
                type="number"
                value={
                  Number.isNaN(doc.inputs.minLength)
                    ? ""
                    : (doc.inputs.minLength ?? 1)
                }
                onChange={(e) =>
                  inputs({
                    minLength:
                      e.target.value === ""
                        ? Number.NaN
                        : Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              Maximum length
              <input
                type="number"
                value={
                  Number.isNaN(doc.inputs.maxLength)
                    ? ""
                    : (doc.inputs.maxLength ?? 80)
                }
                onChange={(e) =>
                  inputs({
                    maxLength:
                      e.target.value === ""
                        ? Number.NaN
                        : Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              Estimated syllables
              <input
                type="number"
                min="1"
                value={doc.inputs.syllables ?? ""}
                onChange={(e) => {
                  const next = { ...doc.inputs };
                  if (e.target.value === "") delete next.syllables;
                  else next.syllables = Number(e.target.value);
                  setDoc((d) => ({ ...d, inputs: next }));
                  onDirty(true);
                }}
              />
            </label>
            <label>
              Include text
              <input
                value={doc.inputs.include ?? ""}
                onChange={(e) => inputs({ include: e.target.value })}
              />
            </label>
            <label>
              Exclude (comma separated)
              <input
                value={doc.inputs.exclude ?? ""}
                onChange={(e) => inputs({ exclude: e.target.value })}
              />
            </label>
            <ComboBox95
              id={`${id}tone`}
              label="Tone"
              value={doc.inputs.tone ?? "any"}
              options={TONES.map((value) => ({ value, label: value }))}
              onValueChange={(value) =>
                inputs({ tone: value as (typeof TONES)[number] })
              }
            />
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
                      engineVersion: snapshot.engineVersion ?? "language-v1",
                      datasetVersion: languageDataset(
                        snapshot.engineVersion ?? "language-v1",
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
        <ScrollArea95 label="Word results" className="creative-document">
          <div className="creative-fields">
            {doc.words.map((word, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Result slots and locks are indexed, not keyed by editable text.
              <div className="creative-word-row" key={index}>
                <label>
                  Word {index + 1}
                  <input
                    type="text"
                    value={word}
                    onChange={(e) => edit(index, e.target.value)}
                  />
                </label>
                <label className="creative-check">
                  <input
                    type="checkbox"
                    checked={Object.hasOwn(doc.locks, index)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setDoc((d) => {
                        const locks = { ...d.locks };
                        if (checked) locks[index] = d.words[index] ?? "";
                        else delete locks[index];
                        return { ...d, locks };
                      });
                      onDirty(true);
                    }}
                  />
                  Lock
                </label>
                {onSendToBrief && (
                  <Button95 onClick={() => onSendToBrief(word)}>
                    Send to Brief
                  </Button95>
                )}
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
