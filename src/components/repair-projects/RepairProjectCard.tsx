import Link from "next/link";
import { RtProgressBar } from "@/components/repair-projects/RtProgressBar";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RtIconByName, RtIconChevronRight } from "@/components/repair-projects/RepairProjectIcons";
import {
  repairProjectCardGivenParts,
  stagesRu,
} from "@/lib/repair-projects/people-logic";
import {
  repairProjectCardLifecyclePill,
  repairProjectPlanFactLine,
  repairProjectDeadlineLine,
  repairProjectRoleLine,
  repairProjectShowsYourMove,
  repairProjectStageLine,
  repairProjectStatePill,
  repairProjectCardShowsSumColumn,
  repairProjectSumLine,
} from "@/lib/repair-projects/card-copy";
import type { RepairProjectCard as RepairProjectCardModel } from "@/lib/repair-projects/types";

type Props = {
  project: RepairProjectCardModel;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
};

export function RepairProjectCard({
  project,
  selectionMode = false,
  selected = false,
  onToggleSelect,
}: Props) {
  const done = project.state === "done";
  const lifecyclePill = repairProjectCardLifecyclePill(project);
  const showMove = !lifecyclePill && repairProjectShowsYourMove(project);
  const statePill = lifecyclePill ?? repairProjectStatePill(project);
  const href = `/projects/${encodeURIComponent(project.id)}`;
  const showSumCol = repairProjectCardShowsSumColumn(project);
  const sumLine = repairProjectSumLine(project);
  const planFactLine = repairProjectPlanFactLine(project);
  const given = repairProjectCardGivenParts(project.ownStages);

  return (
    <article
      className={`rt-card rt-rr${done ? " is-done" : ""}${selectionMode ? " is-selecting" : ""}`}
      data-testid={`rt-card-${project.id}`}
    >
      {selectionMode ? (
        <label className="rt-selbox" data-testid={`rt-sel-${project.id}`}>
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect?.(project.id)}
            aria-label={`Выбрать проект ${project.name}`}
          />
        </label>
      ) : (
        <Link href={href} className="rt-card-open" aria-label={`Открыть проект ${project.name}`} />
      )}
      <div className="rt-rr-main">
        <h3>{project.name}</h3>
        <small>{repairProjectRoleLine(project)}</small>
        {given ? (
          <span className="rt-split" data-testid="rt-card-given">
            {given.mineN ? (
              <i className="is-me">
                <RtIconByName name="user-round" />
                Я · {stagesRu(given.mineN)}
              </i>
            ) : null}
            <i className="is-team">
              <RtIconByName name="users-round" />
              {given.mineN ? "Другие" : "Всё делают другие"} · {stagesRu(given.team)}
            </i>
          </span>
        ) : null}
      </div>
      <div className="rt-card-progress">
        <div>
          <strong>{repairProjectStageLine(project)}</strong>
          <span>{project.progress}%</span>
        </div>
        <RtProgressBar percent={project.progress} />
      </div>
      {showSumCol && sumLine ? (
        <div className="rt-rr-sum">
          <strong>{sumLine}</strong>
          <small>{planFactLine ?? repairProjectDeadlineLine(project)}</small>
          {planFactLine ? <small>{repairProjectDeadlineLine(project)}</small> : null}
        </div>
      ) : null}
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