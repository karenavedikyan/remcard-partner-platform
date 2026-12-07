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
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (task: RepairProjectRouteTask) => void;
  onToggleDone?: (task: RepairProjectRouteTask, done: boolean) => void;
  onOpen?: (task: RepairProjectRouteTask) => void;
  onSkip?: (task: RepairProjectRouteTask) => void;
};

export function RepairProjectTaskRow({
  task,
  members,
  viewer,
  readOnly,
  selectMode = false,
  selected = false,
  onToggleSelect,
  onToggleDone,
  onOpen,
  onSkip,
}: Props) {
  const meta = taskMetaLine(task, members, viewer);
  const cls = [
    "rt-task",
    task.done ? "is-done" : "",
    selectMode && selected ? "is-sel" : "",
    selectMode ? "is-pick" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (selectMode) {
    return (
      <div className={cls} data-testid="rt-task-row">
        <input
          type="checkbox"
          checked={selected}
          data-testid="rt-sel-box"
          aria-label={`Выбрать: ${task.title}`}
          onChange={() => onToggleSelect?.(task)}
        />
        <button
          type="button"
          className="rt-task-main"
          onClick={() => onToggleSelect?.(task)}
        >
          <strong>{task.title}</strong>
          {meta ? <small>{meta}</small> : null}
        </button>
      </div>
    );
  }

  return (
    <div className={cls} data-testid="rt-task-row">
      <input
        type="checkbox"
        checked={task.done}
        disabled={readOnly}
        data-rt-task={task.id}
        aria-label={`Выполнено: ${task.title}`}
        onChange={(e) => onToggleDone?.(task, e.target.checked)}
      />
      <button
        type="button"
        className="rt-task-main"
        data-testid="rt-task-open"
        onClick={() => onOpen?.(task)}
      >
        <strong>{task.title}</strong>
        {meta ? <small>{meta}</small> : null}
      </button>
      {!readOnly ? (
        <span className="rt-task-acts">
          <button
            type="button"
            className="btn icon ghost rt-task-more"
            aria-label={`План по задаче: ${task.title}`}
            title="Ответственный, дата, сумма"
            onClick={() => onOpen?.(task)}
          >
            <RtIconByName name="ellipsis" />
          </button>
          {onSkip ? (
            <button
              type="button"
              className="btn icon ghost rt-task-x"
              data-testid="rt-task-skip"
              aria-label={`Убрать задачу: ${task.title}`}
              title="Убрать из проекта"
              onClick={() => onSkip(task)}
            >
              <RtIconByName name="x" />
            </button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}