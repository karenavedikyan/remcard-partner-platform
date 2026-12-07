import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type {
  RepairProjectMember,
  RepairProjectRouteTask,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { taskMetaLine } from "@/lib/repair-projects/stage-tasks-logic";

type Props = {
  task: RepairProjectRouteTask;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  readOnly: boolean;
  onToggleDone?: (task: RepairProjectRouteTask, done: boolean) => void;
  onOpen?: (task: RepairProjectRouteTask) => void;
  onDelete?: (task: RepairProjectRouteTask) => void;
};

export function RepairProjectTaskRow({
  task,
  members,
  viewer,
  readOnly,
  onToggleDone,
  onOpen,
  onDelete,
}: Props) {
  const meta = taskMetaLine(task, members, viewer);
  const cls = [
    "rt-task",
    task.done ? "is-done" : "",
    task.skipped ? "is-skipped" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls} data-testid={`rt-task-${task.id}`}>
      <input
        type="checkbox"
        checked={task.done}
        disabled={readOnly || task.skipped}
        aria-label={`Отметить «${task.title}»`}
        onChange={(e) => onToggleDone?.(task, e.target.checked)}
      />
      <button
        type="button"
        className="rt-task-main"
        onClick={() => onOpen?.(task)}
        disabled={readOnly && !task.note}
      >
        <strong>{task.title}</strong>
        {meta ? <small>{meta}</small> : null}
      </button>
      {!readOnly && onDelete ? (
        <span className="rt-task-acts">
          <button
            type="button"
            className="btn icon ghost rt-task-x"
            aria-label={`Удалить «${task.title}»`}
            onClick={() => onDelete(task)}
          >
            <RtIconByName name="x" />
          </button>
        </span>
      ) : null}
    </div>
  );
}