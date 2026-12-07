import Link from "next/link";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectStagePath } from "@/components/repair-projects/detail/RepairProjectStagePath";
import { RtPill } from "@/components/repair-projects/RtPill";
import type { RepairProjectRouteStage, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import {
  formatDateShortRu,
  stagePathSteps,
  STAGE_STATUS_LABELS,
  workNamesForStage,
} from "@/lib/repair-projects/project-route-logic";
import { repairProjectPath } from "@/lib/repair-projects/routes";
import { stageTasksPathHint } from "@/lib/repair-projects/stage-tasks-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  projectId: string;
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
};

export function RepairProjectStageHead({ projectId, stage, viewer, navigator }: Props) {
  const navStage = navigator.stages.find((s) => s.id === stage.stageL1Id);
  const icon = navStage?.icon ?? "circle";
  const status = STAGE_STATUS_LABELS[stage.status];
  const path = stagePathSteps(stage);
  const hint = stageTasksPathHint(stage, viewer);
  const works = workNamesForStage(navigator, stage.workIds).join(" · ");
  const dates =
    stage.startDate && stage.finishDate
      ? `${formatDateShortRu(stage.startDate) ?? ""} — ${formatDateShortRu(stage.finishDate) ?? ""}`
      : stage.startDate
        ? formatDateShortRu(stage.startDate)
        : null;

  return (
    <>
      <Link
        href={repairProjectPath(projectId, "stages")}
        className="rt-back"
        data-testid="rt-back-stages"
      >
        <RtIconByName name="arrow-left" />
        <span>Этапы проекта</span>
      </Link>
      <section className="panel rt-head stack" data-testid="rt-stage-head">
        <div className="rt-head-top">
          <div className="rt-stage-title">
            <span className="rt-ico">
              <RtIconByName name={icon} />
            </span>
            <div>
              <p className="rt-eyebrow">Этап навигатора</p>
              <h2>{stage.name}</h2>
              {works ? <small>{works}</small> : null}
              {dates ? (
                <small>
                  <RtIconByName name="calendar" />
                  {dates}
                </small>
              ) : null}
            </div>
          </div>
          <RtPill tone={status.tone}>{status.label}</RtPill>
        </div>
        <RepairProjectStagePath at={path.at} fillPercent={path.fillPercent} steps={path.steps} />
        {hint ? (
          <p className="rt-now-next" data-testid="rt-stage-path-hint">
            <RtIconByName name="corner-down-right" />
            <span>
              <b>Сейчас:</b> {hint}
            </span>
          </p>
        ) : null}
      </section>
    </>
  );
}