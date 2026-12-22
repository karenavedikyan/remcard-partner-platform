import Link from "next/link";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";
import {
  taskBoardDueSuffix,
  taskBoardRowMetaParts,
} from "@/lib/repair-projects/team-logic";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

export type RepairProjectsHomeTodayTaskListProps = {
  tasks: RepairProjectTaskBoardRow[];
  heading: string;
  headingId: string;
  sectionTestId: string;
  allProjectsHref?: string;
  allProjectsLinkTestId?: string;
};

export function RepairProjectsHomeTodayTaskList({
  tasks,
  heading,
  headingId,
  sectionTestId,
  allProjectsHref,
  allProjectsLinkTestId,
}: RepairProjectsHomeTodayTaskListProps) {
  return (
    <section
      className="panel stack rt-today"
      aria-labelledby={headingId}
      data-testid={sectionTestId}
    >
      {allProjectsHref ? (
        <div className="row between" style={{ alignItems: "baseline", gap: "1rem" }}>
          <h2 id={headingId}>{heading}</h2>
          <Link
            href={allProjectsHref}
            className="linkbtn"
            data-testid={allProjectsLinkTestId}
          >
            Все проекты
          </Link>
        </div>
      ) : (
        <h2 id={headingId}>{heading}</h2>
      )}
      {tasks.map((task) => {
        const stageKey = task.stageL1Id ?? task.stageId;
        const href = repairProjectStagePath(task.projectId, stageKey);
        const meta = taskBoardRowMetaParts({
          scope: "mine",
          groupMode: "route",
          showProjectName: true,
          projectName: task.projectName,
          stageName: task.stageName,
          stepLabel: task.stepLabel,
          who: task.who,
        }).join(" · ");
        const due = taskBoardDueSuffix(task.due);
        return (
          <Link key={task.taskId} href={href} className="rt-action">
            <RtIconByName name="circle-dot" />
            <span>
              <strong>{task.title}</strong>
              <small>
                {task.overdue ? (
                  <>
                    <b className="rt-over">просрочено</b>
                    {" · "}
                  </>
                ) : null}
                {meta}
                {due ? ` · ${due}` : ""}
              </small>
            </span>
          </Link>
        );
      })}
    </section>
  );
}