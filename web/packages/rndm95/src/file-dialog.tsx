import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button95 } from "./button";
import { Dialog95 } from "./dialog";
import "./file-dialog.css";

export type FileDialog95Props = {
  open: boolean;
  onClose: () => void;
  onOpen: (file: File) => void;
  accept?: string;
  title?: string;
};

export function FileDialog95({
  open,
  onClose,
  onOpen,
  accept,
  title = "Open local file",
}: FileDialog95Props) {
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const noteId = useId();
  useLayoutEffect(() => {
    if (!open) return;
    setFile(null);
    if (input.current) input.current.value = "";
  }, [open]);
  return (
    <Dialog95
      open={open}
      title={title}
      onClose={onClose}
      actions={
        <>
          <Button95
            isDefault
            disabled={!file}
            onClick={() => {
              if (!file) return;
              onOpen(file);
              onClose();
            }}
          >
            Open
          </Button95>
          <Button95 onClick={onClose}>Cancel</Button95>
        </>
      }
    >
      <div className="r95-file-dialog">
        <label htmlFor={inputId}>Local file</label>
        <input
          ref={input}
          id={inputId}
          type="file"
          accept={accept}
          aria-describedby={noteId}
          data-initial-focus
          onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
        />
        <dl className="r95-file-metadata" aria-live="polite">
          <div>
            <dt>File name:</dt>
            <dd>{file?.name ?? "No file selected"}</dd>
          </div>
          <div>
            <dt>Size:</dt>
            <dd>{file ? `${file.size} bytes` : "—"}</dd>
          </div>
        </dl>
        <p id={noteId} className="r95-file-note">
          Choose a file from this device. No file is uploaded.
        </p>
      </div>
    </Dialog95>
  );
}
