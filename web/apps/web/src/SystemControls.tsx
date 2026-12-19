import {
  FileDialog95,
  ProgressBar95,
  Taskbar95,
  Toolbar95,
  type ToolbarItem95,
} from "@rndm/rndm95";
import { useEffect, useRef, useState } from "react";
import "./system-controls.css";

function FileIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      <path d="M1 4h5l2 2h7v8H1z" fill="#ffff80" stroke="#000" />
      <path d="M1 6h14" stroke="#808000" />
    </svg>
  );
}
function GridIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      <path
        d="M1 1h14v14H1zM1 6h14M1 11h14M6 1v14M11 1v14"
        fill="none"
        stroke="#000"
      />
    </svg>
  );
}
function StopIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      <path d="M3 3h10v10H3z" fill="#800000" stroke="#000" />
    </svg>
  );
}

export function SystemControls({
  grid,
  onGridChange,
  onPanelChange,
}: {
  grid: boolean;
  onGridChange: (value: boolean) => void;
  onPanelChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const reader = useRef<FileReader | null>(null);
  useEffect(
    () => () => {
      const current = reader.current;
      reader.current = null;
      current?.abort();
    },
    [],
  );
  const openFile = (next: File) => {
    const previous = reader.current;
    reader.current = null;
    previous?.abort();
    setFile({ name: next.name, size: next.size });
    setLoaded(0);
    setReading(false);
    setMessage("");
    if (next.size > 32 * 1024 * 1024) {
      setMessage("Choose a file up to 32 MiB.");
      return;
    }
    const current = new FileReader();
    reader.current = current;
    setReading(true);
    current.onprogress = (event) => {
      if (reader.current === current) setLoaded(event.loaded);
    };
    current.onload = () => {
      if (reader.current !== current) return;
      setLoaded(next.size || 1);
      setReading(false);
      setMessage("Read complete.");
      reader.current = null;
    };
    current.onerror = () => {
      if (reader.current !== current) return;
      setReading(false);
      setMessage("Could not read this file.");
      reader.current = null;
    };
    current.readAsArrayBuffer(next);
  };
  const cancel = () => {
    const current = reader.current;
    reader.current = null;
    current?.abort();
    setReading(false);
    setMessage("Read cancelled.");
  };
  const items: readonly ToolbarItem95[] = [
    {
      id: "open",
      label: "Open file",
      icon: <FileIcon />,
      onSelect: () => setOpen(true),
    },
    { id: "separator", separator: true },
    {
      id: "grid",
      label: "Show grid",
      icon: <GridIcon />,
      pressed: grid,
      onSelect: () => onGridChange(!grid),
    },
    {
      id: "cancel",
      label: "Cancel read",
      icon: <StopIcon />,
      disabled: !reading,
      onSelect: cancel,
    },
  ];
  const panels = [
    { id: "general", label: "General" },
    { id: "display", label: "Display" },
    { id: "views", label: "Views" },
    { id: "system", label: "System" },
  ];
  return (
    <div className="system-controls">
      <Toolbar95 label="File commands" items={items} />
      <fieldset>
        <legend>File</legend>
        <label className="field-label" htmlFor="specimen-file-name">
          File name:
        </label>
        <input id="specimen-file-name" readOnly value={file?.name ?? ""} />
        <label className="field-label" htmlFor="specimen-file-size">
          Size:
        </label>
        <input
          id="specimen-file-size"
          readOnly
          value={file ? `${file.size} bytes` : ""}
        />
        <ProgressBar95
          label="File read progress"
          value={loaded}
          max={file?.size || 1}
        />
        {message && (
          <p className="file-read-status" aria-live="polite">
            {message}
          </p>
        )}
      </fieldset>
      <fieldset>
        <legend>Taskbar</legend>
        <Taskbar95
          label="Gallery panels"
          tasks={panels.map((panel) => ({
            ...panel,
            active: panel.id === "system",
            onSelect: () => onPanelChange(panel.id),
          }))}
          startItems={panels.map((panel) => ({
            id: panel.id,
            label: panel.label,
            onSelect: () => onPanelChange(panel.id),
          }))}
        />
      </fieldset>
      <FileDialog95
        title="Open file"
        open={open}
        onClose={() => setOpen(false)}
        onOpen={openFile}
      />
    </div>
  );
}
