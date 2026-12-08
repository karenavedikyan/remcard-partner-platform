import Link from "next/link";
import { RtProgressBar } from "@/components/repair-projects/RtProgressBar";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RtIconChevronRight } from "@/components/repair-projects/RepairProjectIcons";
import {
  repairProjectPlanFactLine,
  repairProjectDeadlineLine,
  repairProjectRoleLine,
  repairProjectShowsYourMove,
  repairProjectStageLine,
  repairProjectStatePill,
  repairProjectSumLine,
} from "@/lib/repair-projects/card-copy";
import type { RepairProjectCard as RepairProjectCardModel } from "@/lib/repair-projects/types";

type Props = {
  project: RepairProjectCardModel;
};

export function RepairProjectCard({ project }: Props) {
  const done = project.state === "done";
  const showMove = repairProjectShowsYourMove(project);
  const statePill = repairProjectStatePill(project);
  const href = `/projects/${encodeURIComponent(project.id)}`;
  const planFactLine = repairProjectPlanFactLine(project);

  return (
    <article
      className={`rt-card rt-rr${done ? " is-done" : ""}`}
      data-testid={`rt-card-${project.id}`}
    >
      <Link
        href={href}
        className="rt-card-open"
        aria-label={`Открыть проект ${project.name}`}
      />
      <div className="rt-rr-main">
        <h3>{project.name}</h3>
        <small>{repairProjectRoleLine(project)}</small>
      </div>
      <div className="rt-card-progress">
        <div>
          <strong>{repairProjectStageLine(project)}</strong>
          <span>{project.progress}%</span>
        </div>
        <RtProgressBar percent={project.progress} />
      </div>
      <div className="rt-rr-sum">
        <strong>{repairProjectSumLine(project)}</strong>
        <small>
          {planFactLine ?? repairProjectDeadlineLine(project)}
        </small>
        {planFactLine ? <small>{repairProjectDeadlineLine(project)}</small> : null}
      </div>
      <div className="rt-rr-state">
        {showMove ? (
          <RtPill tone="accent" testId="rt-card-act">
            Ваш ход · {project.myMoves}
          </RtPill>
        ) : (
          <RtPill tone={statePill.tone}>{statePill.label}</RtPill>
        )}
      </div>
      <RtIconChevronRight />
    </article>
  );
}