import { Button95 } from "./button";
import { ContextMenu95 } from "./context-menu";
import type { MenuItem95 } from "./menu";
import "./taskbar.css";

export type TaskbarItem95 = {
  id: string;
  label: string;
  active?: boolean;
  onSelect: () => void;
};
export type Taskbar95Props = {
  label?: string;
  tasks: readonly TaskbarItem95[];
  startItems: readonly MenuItem95[];
};

export function Taskbar95({
  label = "Taskbar",
  tasks,
  startItems,
}: Taskbar95Props) {
  return (
    <section className="r95-taskbar" aria-label={label}>
      <ContextMenu95 label="Start" items={startItems} placement="above">
        {(triggerProps, openAtAnchor, open) => (
          <Button95
            {...triggerProps}
            className="r95-taskbar-start"
            aria-haspopup="menu"
            aria-expanded={open}
            pressed={open}
            onClick={openAtAnchor}
          >
            <span className="r95-start-mark" aria-hidden="true" />
            Start
          </Button95>
        )}
      </ContextMenu95>
      <div className="r95-taskbar-tasks">
        {tasks.map((task) => (
          <Button95
            key={task.id}
            className="r95-taskbar-task"
            pressed={task.active ?? false}
            onClick={task.onSelect}
          >
            {task.label}
          </Button95>
        ))}
      </div>
    </section>
  );
}
