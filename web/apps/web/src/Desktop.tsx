import {
  Button95,
  ContextMenu95,
  Dialog95,
  type MenuItem95,
  ScrollArea95,
  StatusBar95,
  Taskbar95,
} from "@rndm/rndm95";
import {
  createShellStore95,
  deserializeShell95,
  type ShellAction95,
  serializeShell95,
} from "@rndm/shell";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import briefIcon from "./assets/icon-brief.svg";
import colorIcon from "./assets/icon-color.svg";
import formIcon from "./assets/icon-form.svg";
import gridIcon from "./assets/icon-grid.svg";
import projectsIcon from "./assets/icon-projects.svg";
import typeIcon from "./assets/icon-type.svg";
import wordIcon from "./assets/icon-word.svg";
import markUrl from "./assets/rndm95-mark.svg";
import { BriefApp } from "./creative/BriefApp";
import { ColorApp } from "./creative/ColorApp";
import { FormApp } from "./creative/FormApp";
import { GridApp } from "./creative/GridApp";
import { TypeApp } from "./creative/TypeApp";
import { WordApp } from "./creative/WordApp";
import { Gallery } from "./Gallery";
import { ProjectsApp } from "./ProjectsApp";
import { SavedScratchpad as Scratchpad } from "./shell/SavedScratchpad";
import { WindowFrame } from "./shell/WindowFrame";
import "@rndm/rndm95/styles.css";
import "./desktop.css";

const SESSION_KEY = "rndm.shell.session.v1";
const APPS = [
  "controls",
  "notes",
  "projects",
  "brief",
  "word",
  "color",
  "grid",
  "type",
  "form",
] as const;
const EXTRA_SHORTCUTS = [
  { appId: "projects", label: "Projects", icon: projectsIcon },
  { appId: "brief", label: "BRIEF", icon: briefIcon },
  { appId: "word", label: "WORD", icon: wordIcon },
  { appId: "color", label: "COLOR", icon: colorIcon },
  { appId: "grid", label: "GRID", icon: gridIcon },
  { appId: "type", label: "TYPE", icon: typeIcon },
  { appId: "form", label: "FORM", icon: formIcon },
] as const;
function bootstrap() {
  const viewport = {
    width: window.innerWidth,
    height: Math.max(1, window.innerHeight - 34),
  };
  let raw: string | null = null;
  let failed = false;
  try {
    raw = localStorage.getItem(SESSION_KEY);
  } catch {
    failed = true;
  }
  const restored = deserializeShell95(raw, viewport, APPS);
  let controlsSeen = false;
  const windows = restored.windows.filter((win) => {
    if (win.appId !== "controls") return true;
    if (controlsSeen) return false;
    controlsSeen = true;
    return true;
  });
  const initial = {
    ...restored,
    windows,
    activeId:
      [...windows].reverse().find((win) => win.mode !== "minimized")?.id ??
      null,
  };
  const store = createShellStore95(initial);
  if (raw === null)
    store.getState().dispatch({
      type: "open",
      appId: "controls",
      title: "Controls",
      rect: { x: 104, y: 36, width: 860, height: 660 },
    });
  return { store, failed };
}
function NoteMark() {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
    >
      <path d="M6 3h20v26H6z" fill="#fff" stroke="#000" />
      <path d="M6 3h20v5H6z" fill="#000080" />
      <path d="M10 12h12M10 16h12M10 20h12M10 24h8" stroke="#808080" />
    </svg>
  );
}

export function Desktop() {
  const [{ store, failed }] = useState(bootstrap);
  const state = useStore(store);
  const workarea = useRef<HTMLElement>(null);
  const [layoutError, setLayoutError] = useState(failed);
  const [notice, setNotice] = useState("");
  const [offlineNotice, setOfflineNotice] = useState("");
  const initialData = useRef(new Map<string, unknown>());
  const [pendingClose, setPendingClose] = useState<string | null>(null);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const dispatch = (action: ShellAction95) => store.getState().dispatch(action);
  const mobile = state.viewport.width < 640;
  const dirty = state.windows.some((win) => win.dirty);
  useEffect(() => {
    const update = (event: Event) => {
      const detail = (
        event as CustomEvent<{ state?: string; message?: string }>
      ).detail;
      if (detail && typeof detail.message === "string")
        setOfflineNotice(detail.message);
    };
    window.addEventListener("rndm-offline", update);
    return () => window.removeEventListener("rndm-offline", update);
  }, []);
  const closeWindow = (id: string) => {
    initialData.current.delete(id);
    dispatch({ type: "close", id });
  };
  const markDirty = (id: string, value: boolean) => {
    const win = store.getState().windows.find((item) => item.id === id);
    if (win && win.dirty !== value)
      dispatch({ type: "dirty", id, dirty: value });
  };
  const openApplication = (
    appId:
      | "projects"
      | "brief"
      | "word"
      | "color"
      | "grid"
      | "type"
      | "form"
      | "notes"
      | "board",
    data?: unknown,
  ) => {
    const current = store.getState();
    const existing =
      appId === "projects"
        ? current.windows.find((win) => win.appId === appId)
        : undefined;

    if (existing) {
      if (existing.mode === "minimized")
        dispatch({ type: "restore", id: existing.id });
      dispatch({ type: "focus", id: existing.id });
      return;
    }
    if (current.windows.length >= 20) {
      setNotice("Close a window before opening another.");
      return;
    }
    initialData.current.set(`w${current.nextId}`, data);
    setNotice("");
    dispatch({
      type: "open",
      appId,
      title:
        appId === "projects"
          ? "Projects"
          : appId === "notes"
            ? `Scratchpad ${current.nextId}`
            : appId.toUpperCase(),
      rect: {
        x: 140 + (current.nextId % 5) * 24,
        y: 70 + (current.nextId % 5) * 20,
        width: ["brief", "color", "grid", "type", "form"].includes(appId)
          ? 960
          : appId === "word"
            ? 760
            : 680,
        height: 640,
      },
    });
  };

  useLayoutEffect(() => {
    const area = workarea.current;
    if (!area) return;
    const measure = () => {
      const width = area.clientWidth,
        height = area.clientHeight;
      if (
        width > 0 &&
        height > 0 &&
        (width !== store.getState().viewport.width ||
          height !== store.getState().viewport.height)
      )
        store.getState().dispatch({ type: "viewport", width, height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    measure();
    return () => observer.disconnect();
  }, [store]);
  useEffect(() => {
    let frame: number | undefined;
    let last: string | null = null;
    const save = () => {
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
        frame = undefined;
      }
      try {
        const next = serializeShell95(store.getState());
        if (next !== last) {
          localStorage.setItem(SESSION_KEY, next);
          last = next;
        }
        setLayoutError(false);
      } catch {
        setLayoutError(true);
      }
    };
    const schedule = () => {
      if (frame === undefined) frame = requestAnimationFrame(save);
    };
    const stop = store.subscribe(schedule);
    schedule();
    window.addEventListener("pagehide", save);
    return () => {
      stop();
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [store]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    const title = document.title;
    document.title = "RNDM";
    return () => {
      document.title = title;
    };
  }, []);

  const openControls = () => {
    const existing = store
      .getState()
      .windows.find((win) => win.appId === "controls");
    if (existing) {
      if (existing.mode === "minimized")
        dispatch({ type: "restore", id: existing.id });
      dispatch({ type: "focus", id: existing.id });
      return;
    }
    if (store.getState().windows.length >= 20) {
      setNotice("Close a window before opening another.");
      return;
    }
    dispatch({
      type: "open",
      appId: "controls",
      title: "Controls",
      rect: { x: 104, y: 36, width: 860, height: 660 },
    });
  };
  const openNotes = () => {
    const current = store.getState();
    if (current.windows.length >= 20) {
      setNotice("Close a window before opening another.");
      return;
    }
    dispatch({
      type: "open",
      appId: "notes",
      title: `Scratchpad ${current.nextId}`,
      rect: {
        x: 140 + (current.nextId % 5) * 24,
        y: 96 + (current.nextId % 5) * 20,
        width: 560,
        height: 380,
      },
    });
  };
  const requestClose = (id: string) => {
    const win = store.getState().windows.find((item) => item.id === id);
    if (win?.dirty) setPendingClose(id);
    else closeWindow(id);
  };
  const visible = state.windows.filter(
    (win) => win.mode !== "minimized",
  ).length;
  const columns = Math.ceil(Math.sqrt(visible || 1)),
    rows = Math.ceil((visible || 1) / columns);
  const canTile =
    visible > 0 &&
    state.viewport.width / columns >= 240 &&
    state.viewport.height / rows >= 160;
  const commands: MenuItem95[] = [
    { id: "controls", label: "Controls", onSelect: openControls },
    { id: "notes", label: "Scratchpad", onSelect: openNotes },
    {
      id: "projects",
      label: "Projects",
      onSelect: () => openApplication("projects"),
    },
    { id: "brief", label: "BRIEF", onSelect: () => openApplication("brief") },
    { id: "word", label: "WORD", onSelect: () => openApplication("word") },
    { id: "color", label: "COLOR", onSelect: () => openApplication("color") },
    { id: "grid", label: "GRID", onSelect: () => openApplication("grid") },
    { id: "type", label: "TYPE", onSelect: () => openApplication("type") },
    { id: "form", label: "FORM", onSelect: () => openApplication("form") },
    ...(!mobile
      ? [
          { id: "arrange-separator", separator: true } as const,
          {
            id: "arrange",
            label: "Arrange windows",
            items: [
              {
                id: "cascade",
                label: "Cascade",
                disabled: visible === 0,
                onSelect: () => dispatch({ type: "cascade" }),
              },
              {
                id: "tile",
                label: "Tile",
                disabled: !canTile,
                onSelect: () => dispatch({ type: "tile" }),
              },
            ],
          },
        ]
      : []),
  ];
  // Stable DOM order prevents focus/draft loss when the stacking order changes.
  const windows = [...state.windows].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  return (
    <div className="shell-root">
      <ContextMenu95 label="Desktop" items={commands}>
        {(props) => (
          <main
            ref={workarea}
            className="shell-workarea"
            aria-label="RNDM desktop"
            tabIndex={-1}
            onContextMenu={(event) => {
              if (event.target === event.currentTarget)
                props.onContextMenu?.(event);
            }}
          >
            <h1 className="shell-screen-reader">RNDM</h1>
            <nav className="shell-shortcuts" aria-label="Desktop shortcuts">
              <button
                type="button"
                className="shell-shortcut"
                data-selected={selectedIcon === "controls"}
                onClick={(event) => {
                  setSelectedIcon("controls");
                  if (event.detail === 0 || mobile) openControls();
                }}
                onDoubleClick={openControls}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    openControls();
                  }
                }}
              >
                <img src={markUrl} width={32} height={32} alt="" />
                <span>Controls</span>
              </button>
              <button
                type="button"
                className="shell-shortcut"
                data-selected={selectedIcon === "notes"}
                onClick={(event) => {
                  setSelectedIcon("notes");
                  if (event.detail === 0 || mobile) openNotes();
                }}
                onDoubleClick={openNotes}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    openNotes();
                  }
                }}
              >
                <NoteMark />
                <span>Scratchpad</span>
              </button>
              {EXTRA_SHORTCUTS.map((shortcut) => (
                <button
                  key={shortcut.appId}
                  type="button"
                  className="shell-shortcut"
                  data-selected={selectedIcon === shortcut.appId}
                  onClick={(event) => {
                    setSelectedIcon(shortcut.appId);
                    if (event.detail === 0 || mobile)
                      openApplication(shortcut.appId);
                  }}
                  onDoubleClick={() => openApplication(shortcut.appId)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      openApplication(shortcut.appId);
                    }
                  }}
                >
                  <img src={shortcut.icon} width={32} height={32} alt="" />
                  <span>{shortcut.label}</span>
                </button>
              ))}
            </nav>
            {windows.map((win) => (
              <WindowFrame
                key={win.id}
                window={win}
                active={state.activeId === win.id}
                zIndex={
                  10 + state.windows.findIndex((item) => item.id === win.id)
                }
                mobile={mobile}
                viewport={state.viewport}
                onFocus={() => {
                  if (store.getState().activeId !== win.id)
                    dispatch({ type: "focus", id: win.id });
                }}
                onMove={(rect) => dispatch({ type: "move", id: win.id, rect })}
                onResize={(rect) =>
                  dispatch({ type: "resize", id: win.id, rect })
                }
                onMinimize={() => dispatch({ type: "minimize", id: win.id })}
                onToggleMaximize={() =>
                  dispatch({ type: "toggleMaximize", id: win.id })
                }
                onRestore={() => dispatch({ type: "restore", id: win.id })}
                onClose={() => requestClose(win.id)}
              >
                {win.appId === "controls" ? (
                  <ScrollArea95 label="Controls workspace">
                    <Gallery embedded />
                  </ScrollArea95>
                ) : win.appId === "projects" ? (
                  <ProjectsApp
                    onOpen={openApplication}
                    onDirty={(value) => markDirty(win.id, value)}
                  />
                ) : win.appId === "brief" ? (
                  <BriefApp
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => markDirty(win.id, value)}
                  />
                ) : win.appId === "word" ? (
                  <WordApp
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => markDirty(win.id, value)}
                    onSendToBrief={(name) => openApplication("brief", { name })}
                  />
                ) : win.appId === "color" ? (
                  <ColorApp
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => markDirty(win.id, value)}
                    onSendToBrief={(palette) =>
                      openApplication("brief", { palette })
                    }
                  />
                ) : win.appId === "grid" ? (
                  <GridApp
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => markDirty(win.id, value)}
                  />
                ) : win.appId === "type" ? (
                  <TypeApp
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => markDirty(win.id, value)}
                  />
                ) : win.appId === "form" ? (
                  <FormApp
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => markDirty(win.id, value)}
                  />
                ) : (
                  <Scratchpad
                    initialData={initialData.current.get(win.id)}
                    onDirty={(value) => {
                      if (
                        store
                          .getState()
                          .windows.find((item) => item.id === win.id)?.dirty !==
                        value
                      )
                        dispatch({ type: "dirty", id: win.id, dirty: value });
                    }}
                  />
                )}
              </WindowFrame>
            ))}
          </main>
        )}
      </ContextMenu95>
      <div className="shell-taskbar">
        <Taskbar95
          label="Desktop tasks"
          startItems={commands}
          tasks={windows.map((win) => ({
            id: win.id,
            label: win.title,
            active: state.activeId === win.id && win.mode !== "minimized",
            onSelect: () => {
              const current = store
                .getState()
                .windows.find((item) => item.id === win.id);
              if (!current) return;
              if (current.mode === "minimized") {
                dispatch({ type: "restore", id: win.id });
                dispatch({ type: "focus", id: win.id });
              } else if (store.getState().activeId === win.id)
                dispatch({ type: "minimize", id: win.id });
              else dispatch({ type: "focus", id: win.id });
            },
          }))}
        />
        {(layoutError || notice || offlineNotice) && (
          <StatusBar95
            parts={[
              {
                id: "message",
                text: layoutError
                  ? "Window layout could not be saved."
                  : notice || offlineNotice,
              },
            ]}
          />
        )}
      </div>
      <Dialog95
        open={pendingClose !== null}
        title="Unsaved changes"
        onClose={() => setPendingClose(null)}
        actions={
          <>
            <Button95 onClick={() => setPendingClose(null)} data-initial-focus>
              Cancel
            </Button95>
            <Button95
              onClick={() => {
                if (pendingClose) closeWindow(pendingClose);
                setPendingClose(null);
              }}
            >
              Discard
            </Button95>
          </>
        }
      >
        <p>Close this window without saving its changes?</p>
      </Dialog95>
    </div>
  );
}
