import Link from "next/link";
import type { ReactNode } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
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
import { pauseMetaLines } from "@/lib/repair-projects/stage-extras-logic";
import { isReadOnlyStage, stageTasksPathHint } from "@/lib/repair-projects/stage-tasks-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import type { StageOwnKind } from "@/lib/repair-projects/ownership";

type Props = {
  projectId: string;
  projectName: string;
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  onStartStage?: () => void;
  startBusy?: boolean;
  onAssign?: () => void;
  showAssign?: boolean;
  onSubmitStage?: () => void;
  showSubmitStage?: boolean;
  submitStageLabel?: string;
  customerRemarks?: string | null;
  hideHeadCta?: boolean;
  foreignBand?: ReactNode;
  ownHeadKind?: StageOwnKind | null;
  pathHint?: string | null;
  doneMeta?: string | null;
  hiddenBody?: boolean;
};

export function RepairProjectStageHead({
  projectId,
  projectName,
  stage,
  viewer,
  navigator,
  onStartStage,
  startBusy,
  onAssign,
  showAssign,
  onSubmitStage,
  showSubmitStage,
  submitStageLabel = "заказчику",
  customerRemarks,
  hideHeadCta,
  foreignBand,
  ownHeadKind,
  pathHint: pathHintOverride,
  doneMeta,
  hiddenBody,
}: Props) {
  const navStage = navigator.stages.find((s) => s.id === stage.stageL1Id);
  const icon = navStage?.icon ?? "circle";
  const status = STAGE_STATUS_LABELS[stage.status];
  const path = stagePathSteps(stage);
  const hint = pathHintOverride !== undefined ? pathHintOverride : stageTasksPathHint(stage);
  const works = workNamesForStage(navigator, stage.workIds).join(" · ");
  const readOnly = isReadOnlyStage(viewer);
  const showStart = stage.status === "todo" && !readOnly && onStartStage && !hiddenBody;
  const dateLine =
    stage.startDate && stage.finishDate
      ? `${formatDateShortRu(stage.startDate) ?? ""} — ${formatDateShortRu(stage.finishDate) ?? ""}`
      : stage.startDate
        ? (formatDateShortRu(stage.startDate) ?? "")
        : null;
  const pauses = pauseMetaLines(stage);
  const showMeta = doneMeta || stage.startDate || pauses.length > 0;
  const headCls = `panel rt-head${ownHeadKind === "team" ? " is-own-team" : ""}`;

  return (
    <>
      <Link
        href={repairProjectPath(projectId)}
        className="rt-back"
        data-testid="rt-back"
      >
        <RtIconByName name="arrow-left" />
        <span>{projectName}</span>
      </Link>
      <section className={headCls} data-testid="rt-stage-page">
        {foreignBand}
        <div className="rt-head-top">
          <div className="rt-stage-title">
            <span className="rt-ico">
              <RtIconByName name={icon} />
            </span>
            <div>
              <h2>{stage.name}</h2>
              {works ? <small>{works}</small> : null}
            </div>
          </div>
          <div className="rt-head-pills">
            <RtPill tone={status.tone}>{status.label}</RtPill>
          </div>
        </div>
        {showMeta ? (
          <div className="rt-head-meta">
            {doneMeta ? (
              <span data-testid="rt-stage-done">
                <RtIconByName name="list-checks" />
                {doneMeta.charAt(0).toUpperCase()}
                {doneMeta.slice(1)}
              </span>
            ) : null}
            {dateLine ? (
              <span>
                <RtIconByName name="calendar" />
                {dateLine}
              </span>
            ) : null}
            {pauses.map((line) => (
              <span key={line} data-testid="rt-stage-pause">
                <RtIconByName name="hourglass" />
                {line}
              </span>
            ))}
          </div>
        ) : null}
        {!hiddenBody ? (
          <>
            <RepairProjectStagePath
              at={path.at}
              fillPercent={path.fillPercent}
              steps={path.steps}
            />
            {hint ? (
              <p className="rt-now-next" data-testid="rt-path-hint">
                <RtIconByName name="corner-down-right" />
                <span>
                  <b>Сейчас:</b> {hint}
                </span>
              </p>
            ) : null}
          </>
        ) : null}
        {customerRemarks?.trim() && stage.status === "active" && !hiddenBody ? (
          <p className="notice" data-testid="rt-customer-remarks">
            <strong>Замечания заказчика:</strong> {customerRemarks}
          </p>
        ) : null}
        {!hideHeadCta && !hiddenBody && (showStart || showAssign || showSubmitStage) ? (
          <div className="row rt-head-cta">
            {showStart ? (
              <RtButton
                variant="primary"
                data-testid="rt-stage-start"
                disabled={startBusy}
                onClick={onStartStage}
              >
                <RtIconByName name="play" />
                Начать этап
              </RtButton>
            ) : null}
            {showSubmitStage && onSubmitStage ? (
              <RtButton variant="primary" data-testid="rt-stage-submit" onClick={onSubmitStage}>
                <RtIconByName name="flag" />
                Сдать {submitStageLabel}
              </RtButton>
            ) : null}
            {showAssign && onAssign ? (
              <RtButton data-testid="rt-stage-assign" onClick={onAssign}>
                <RtIconByName name="user-plus" />
                Поручить
              </RtButton>
            ) : null}
          </div>
        ) : null}
      </section>
    </>
  );
}