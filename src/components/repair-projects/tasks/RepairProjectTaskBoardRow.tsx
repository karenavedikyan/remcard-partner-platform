"use client";

import Link from "next/link";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import type { RepairProjectTaskBoardRow as Row } from "@/lib/repair-projects/team-types";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";

type Props = {
  task: Row;
  metaParts: string[];
  stageL1Id?: string;
  busy?: boolean;
  onToggleDone: (task: Row, nextDone: boolean) => void;
};

export function RepairProjectTaskBoardRow({
  task,
  metaParts,
  stageL1Id,
  busy,
  onToggleDone,
}: Props) {
  const href =
    stageL1Id != null
      ? repairProjectStagePath(task.projectId, stageL1Id)
      : repairProjectStagePath(task.projectId, task.stageId);

  return (
    <div
      className={`rt-task${task.done ? " is-done" : ""}`}
      data-testid="rt-task-row"
    >
      <input
        type="checkbox"
        checked={task.done}
        disabled={busy || task.done}
        aria-label={`Выполнено: ${task.title}`}
        onChange={() => onToggleDone(task, !task.done)}
      />
      <button type="button" className="rt-task-main" data-testid="rt-task-open">
        <strong>{task.title}</strong>
        <small>
          {task.overdue ? <b className="rt-over">просрочено</b> : null}
          {metaParts.map((part, i) => (
            <span key={`${part}-${i}`}>
              {i > 0 || task.overdue ? " · " : ""}
              {part}
            </span>
          ))}
          {task.due ? ` · ${formatIsoDateRu(task.due)}` : ""}
        </small>
      </button>
      <Link
        href={href}
        className="btn icon ghost"
        aria-label="Открыть этап"
        data-testid="rt-task-goto"
      >
        <RtIconByName name="chevron-right" />
      </Link>
    </div>
  );
}