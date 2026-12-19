import {
  Button95,
  ComboBox95,
  ContextMenu95,
  Dialog95,
  ListBox95,
  type Menu95,
  MenuBar95,
  type MenuItem95,
  SpinBox95,
  StatusBar95,
  Tabs95,
  TitleBar95,
} from "@rndm/rndm95";
import { useState } from "react";
import "@rndm/rndm95/styles.css";
import "./gallery.css";
import markUrl from "./assets/rndm95-mark.svg";
import { SystemControls } from "./SystemControls";
import { Views } from "./Views";

const TOKENS = [
  ["Button face", "#c0c0c0"],
  ["Highlight", "#ffffff"],
  ["Light edge", "#dfdfdf"],
  ["Shadow", "#808080"],
  ["Dark edge", "#000000"],
  ["Active title", "#000080"],
  ["Desktop", "#008080"],
  ["Tooltip", "#ffffe1"],
] as const;

const SHAPE_IDS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"] as const;

export function Gallery({ embedded = false }: { embedded?: boolean }) {
  const Container = embedded ? "div" : "main";
  const Surface = embedded ? "div" : "section";
  const [aboutOpen, setAboutOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const switchPanel = (id: string) => {
    setActiveTab(id);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        ?.focus(),
    );
  };
  const revealField = (id: "document-name" | "copies") => {
    setActiveTab("general");
    requestAnimationFrame(() => {
      document.getElementById(id)?.focus();
    });
  };
  const [name, setName] = useState("Untitled experiment");
  const [copies, setCopies] = useState<number | "">(1);
  const [grid, setGrid] = useState(true);
  const [locked, setLocked] = useState(false);
  const [orientation, setOrientation] = useState("Landscape");
  const [density, setDensity] = useState(40);
  const [shape, setShape] = useState("Blocks");
  const [scale, setScale] = useState("100");
  const [status, setStatus] = useState("Ready.");
  const [notes, setNotes] = useState("");
  const resetSettings = () => {
    setName("Untitled experiment");
    setCopies(1);
    setGrid(true);
    setLocked(false);
    setOrientation("Landscape");
    setDensity(40);
    setShape("Blocks");
    setScale("100");
    setNotes("");
    setStatus("Settings reset.");
  };
  const menus: Menu95[] = [
    {
      id: "file",
      label: "File",
      items: [
        { id: "reset", label: "Reset settings", onSelect: resetSettings },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        {
          id: "scale",
          label: "Scale",
          items: ["100", "125", "150", "200"].map((value) => ({
            id: `scale-${value}`,
            label: `${value}%`,
            kind: "radio",
            checked: scale === value,
            onSelect: () => {
              setScale(value);
              setStatus(`Interface scale: ${value}%.`);
            },
          })),
        },
        { id: "view-separator", separator: true },
        {
          id: "grid",
          label: "Show grid",
          checked: grid,
          onSelect: () => {
            setGrid(!grid);
            setStatus(grid ? "Grid hidden." : "Grid shown.");
          },
        },
      ],
    },
    {
      id: "help",
      label: "Help",
      items: [
        {
          id: "about",
          label: "About RNDM95",
          onSelect: () => setAboutOpen(true),
        },
      ],
    },
  ];
  const previewMenus: MenuItem95[] = [
    {
      id: "grid",
      label: "Show grid",
      checked: grid,
      onSelect: () => setGrid(!grid),
    },
    {
      id: "orientation",
      label: "Orientation",
      items: ["Landscape", "Portrait"].map((value) => ({
        id: value,
        label: value,
        kind: "radio",
        checked: orientation === value,
        onSelect: () => setOrientation(value),
      })),
    },
    { id: "separator", separator: true },
    {
      id: "reset-preview",
      label: "Reset preview",
      onSelect: () => {
        setGrid(true);
        setOrientation("Landscape");
        setDensity(40);
        setShape("Blocks");
      },
    },
  ];
  const general = (
    <div className="gallery-columns">
      <div className="control-column">
        <fieldset>
          <legend>Text and values</legend>
          <label className="field-label" htmlFor="document-name">
            <u>D</u>ocument name:
          </label>
          <input
            id="document-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
          <SpinBox95
            id="copies"
            label="Copies:"
            value={copies}
            min={1}
            max={99}
            onValueChange={setCopies}
          />
          <label className="field-label" htmlFor="notes">
            Notes:
          </label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
          />
        </fieldset>
        <fieldset>
          <legend>Buttons</legend>
          <div className="button-row">
            <Button95 onClick={() => setStatus("Standard button activated.")}>
              Standard
            </Button95>
            <Button95 disabled>Unavailable</Button95>
          </div>
          <div className="button-row">
            <Button95
              pressed={locked}
              onClick={() => {
                setLocked(!locked);
                setStatus(locked ? "Preview unlocked." : "Preview locked.");
              }}
            >
              Lock preview
            </Button95>
          </div>
        </fieldset>
        <fieldset>
          <legend>Options</legend>
          <label className="choice">
            <input
              type="checkbox"
              checked={grid}
              onChange={(e) => setGrid(e.target.checked)}
            />
            Show grid
          </label>
          <div
            className="orientation"
            role="radiogroup"
            aria-label="Orientation"
          >
            {["Landscape", "Portrait"].map((value) => (
              <label className="choice" key={value}>
                <input
                  type="radio"
                  name="orientation"
                  value={value}
                  checked={orientation === value}
                  onChange={() => setOrientation(value)}
                />
                {value}
              </label>
            ))}
          </div>
          <label className="field-label" htmlFor="density">
            Density: {density}%
          </label>
          <input
            id="density"
            type="range"
            min="10"
            max="100"
            step="10"
            value={density}
            disabled={locked}
            onChange={(e) => setDensity(Number(e.target.value))}
          />
          <div className="range-labels">
            <span>Less</span>
            <span>More</span>
          </div>
        </fieldset>
      </div>
      <div className="preview-column">
        <fieldset className="document-field">
          <legend>Preview</legend>
          <ContextMenu95 label="Preview" items={previewMenus}>
            {(props) => (
              <div
                className={`document-preview ${grid ? "with-grid" : ""} ${orientation === "Portrait" ? "portrait" : ""}`}
                aria-label={`${orientation} ${shape.toLowerCase()} preview, density ${density} percent`}
                role="img"
                {...props}
              >
                <div className={`shape-composition ${shape.toLowerCase()}`}>
                  {SHAPE_IDS.slice(0, Math.floor(density / 10)).map(
                    (id, index) => (
                      <span
                        key={id}
                        style={{ "--i": index } as React.CSSProperties}
                      />
                    ),
                  )}
                </div>
              </div>
            )}
          </ContextMenu95>
        </fieldset>
        <fieldset>
          <legend>List selection</legend>
          <ListBox95
            id="shape-list"
            label="Primitive:"
            value={shape}
            onValueChange={setShape}
            options={["Blocks", "Stripes", "Steps"].map((value) => ({
              value,
              label: value,
            }))}
          />
        </fieldset>
        <fieldset>
          <legend>Field states</legend>
          <label className="field-label" htmlFor="engine-version">
            Read-only:
          </label>
          <input id="engine-version" readOnly value="RNDM95 0.1.0" />
          <label className="field-label" htmlFor="remote">
            Disabled:
          </label>
          <input id="remote" disabled value="Unavailable" />
        </fieldset>
      </div>
    </div>
  );
  const display = (
    <div className="display-panel">
      <fieldset>
        <legend>Interface scale</legend>
        <ComboBox95
          id="interface-scale"
          label="Interface scale:"
          value={scale}
          onValueChange={(value) => {
            setScale(value);
            setStatus(`Interface scale: ${value}%.`);
          }}
          options={["100", "125", "150", "200"].map((value) => ({
            value,
            label: `${value}%`,
          }))}
        />
      </fieldset>
      <fieldset>
        <legend>System palette</legend>
        <div className="token-list">
          {TOKENS.map(([label, value]) => (
            <div className="token" key={label}>
              <span className="token-swatch" style={{ background: value }} />
              <span>{label}</span>
              <code>{value.toUpperCase()}</code>
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Typography</legend>
        <p className="type-specimen">
          The quick brown fox jumps over the lazy dog.
        </p>
        <p>Arial 12px</p>
      </fieldset>
    </div>
  );
  return (
    <Container
      className={embedded ? "gallery-embedded" : "desktop"}
      style={{ "--ui-scale": Number(scale) / 100 } as React.CSSProperties}
    >
      <a className="skip-link" href="#workspace">
        Skip to controls
      </a>
      <Surface
        className={embedded ? "gallery-content" : "gallery-window r95-window"}
        {...(!embedded ? { "aria-labelledby": "gallery-title" } : {})}
      >
        {!embedded && (
          <TitleBar95
            title="RNDM95"
            titleId="gallery-title"
            headingLevel={1}
            icon={
              <img
                className="app-mark"
                src={markUrl}
                alt=""
                width={16}
                height={16}
              />
            }
          />
        )}
        <MenuBar95 label="Commands" menus={menus} />
        <div id="workspace">
          <Tabs95
            label="Component categories"
            value={activeTab}
            onValueChange={setActiveTab}
            tabs={[
              { id: "general", label: "General", content: general },
              { id: "display", label: "Display", content: display },

              {
                id: "views",
                label: "Views",
                content: (
                  <Views
                    shape={shape}
                    onShapeChange={setShape}
                    scale={Number(scale)}
                  />
                ),
              },
              {
                id: "system",
                label: "System",
                content: (
                  <SystemControls
                    grid={grid}
                    onGridChange={setGrid}
                    onPanelChange={switchPanel}
                  />
                ),
              },
            ]}
          />
        </div>
        <footer className="gallery-actions">
          <Button95
            isDefault
            onClick={() => {
              if (!name.trim()) {
                setStatus("Enter a document name.");
                revealField("document-name");
                return;
              }
              if (
                typeof copies !== "number" ||
                !Number.isInteger(copies) ||
                copies < 1 ||
                copies > 99
              ) {
                setStatus("Copies must be a whole number from 1 to 99.");
                revealField("copies");
                return;
              }
              setStatus(
                `Applied: ${name.trim()} · ${copies} ${copies === 1 ? "copy" : "copies"}.`,
              );
            }}
          >
            Apply settings
          </Button95>
        </footer>
        <StatusBar95 parts={[{ id: "message", text: status }]} />
      </Surface>
      <Dialog95
        open={aboutOpen}
        title="About RNDM95"
        onClose={() => setAboutOpen(false)}
      >
        <strong>RNDM95</strong>
        <p>Version 0.1.0</p>
        <p>ROGUEX</p>
      </Dialog95>
    </Container>
  );
}
