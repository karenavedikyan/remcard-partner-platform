import Link from "next/link";
import { Fragment } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtOwnTag } from "@/components/repair-projects/RtOwnTag";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RtProgressBar } from "@/components/repair-projects/RtProgressBar";
import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import {
  activeTasks,
  formatDateShortRu,
  navigatorStageIcon,
  stageResponsibleLabels,
  STAGE_STATUS_LABELS,
  workNamesForStage,
} from "@/lib/repair-projects/project-route-logic";
import {
  OWN_RU,
  projectShared,
  stageForeign,
  stageOwn,
  stageOwnExecutorNames,
  stageOwnOthersLabel,
  type StageOwnKind,
} from "@/lib/repair-projects/ownership";
import { repairProjectStageProgressPercent } from "@/lib/repair-projects/repair-project-progress-logic";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";
import { pluralRu } from "@/lib/repair-projects/format";
import {
  projectTeamMode,
  resolvedTeamRights,
  stageTeamMode,
  teamOwnTagIcon,
  teamStagesListSub,
} from "@/lib/repair-projects/team-rights-logic";
import type { TeamRights } from "@/lib/repair-projects/detail-types";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  onEditMyStages?: () => void;
};

export function RepairProjectStagesTab({ r, viewer, navigator, onEditMyStages }: Props) {
  const leadId = r.members.find((m) => m.role === "lead")?.id ?? viewer.memberId;
  const shared = projectShared(r, viewer.memberId, leadId ?? null);

  const other = r.stages.filter((st) => stageForeign(viewer, st, leadId ?? null));
  const mix = r.stages.filter(
    (st) => !stageForeign(viewer, st, leadId ?? null) && stageOwn(st, viewer.memberId, leadId ?? null) === "mix",
  );
  const mine = r.stages.filter(
    (st) =>
      !stageForeign(viewer, st, leadId ?? null) &&
      stageOwn(st, viewer.memberId, leadId ?? null) !== "mix",
  );
  const grouped = shared && (other.length > 0 || mix.length > 0);
  const teamRights = resolvedTeamRights(r, viewer.isLead);
  const projectMode = projectTeamMode(teamRights, viewer.isLead);
  const teamListSub = teamRights ? teamStagesListSub(teamRights) : null;

  const groups: { kind: StageOwnKind; stages: RepairProjectRouteStage[]; testId: string }[] =
    grouped
      ? [
          ...(mine.length
            ? [{ kind: "me" as const, stages: mine, testId: "rt-stages-mine" }]
            : []),
          ...(mix.length
            ? [{ kind: "mix" as const, stages: mix, testId: "rt-stages-mix" }]
            : []),
          ...(other.length
            ? [{ kind: "team" as const, stages: other, testId: "rt-stages-team" }]
            : []),
        ]
      : [{ kind: "me" as const, stages: r.stages, testId: "" }];

  return (
  <>
    <div className="rt-toolbar">
      <p className="muted">
        Мои этапы — часть проекта, за которую отвечаете вы. Внутри этапа видно, кто делает каждую
        работу.
      </p>
      {r.state !== "done" && viewer.isLead && onEditMyStages ? (
        <RtButton
          type="button"
          className="rt-btn-sm"
          data-testid="rt-stages-edit-mine"
          onClick={onEditMyStages}
        >
          <RtIconByName name="pencil" />
          Изменить мои этапы
        </RtButton>
      ) : null}
    </div>
    {groups.map((group) => (
      <Fragment key={group.testId || "flat"}>
        {group.testId ? (
          <>
            <h3 className="rt-list-h" data-testid={group.testId}>
              <RtOwnTag
                kind={group.kind}
                swatch
                teamIcon={
                  group.kind === "team"
                    ? teamOwnTagIcon(null, projectMode)
                    : "eye"
                }
              />
              {OWN_RU[group.kind]} · {group.stages.length}
            </h3>
            {group.testId === "rt-stages-team" && teamListSub ? (
              <p className="rt-list-sub">{teamListSub}</p>
            ) : null}
          </>
        ) : null}
        <div className="rt-stagelist">
          {group.stages.map((st) => (
            <StageCard
              key={st.id}
              st={st}
              r={r}
              viewer={viewer}
              navigator={navigator}
              leadId={leadId ?? null}
              shared={shared}
              teamRights={teamRights}
              projectMode={projectMode}
            />
          ))}
        </div>
      </Fragment>
    ))}
  </>
  );
}

function StageCard({
  st,
  r,
  viewer,
  navigator,
  leadId,
  shared,
  teamRights,
  projectMode,
}: {
  st: RepairProjectRouteStage;
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  leadId: string | null;
  shared: boolean;
  teamRights: TeamRights | null;
  projectMode: ReturnType<typeof projectTeamMode>;
}) {
  const icon = navigatorStageIcon(navigator, st.stageL1Id);
  const status = STAGE_STATUS_LABELS[st.status];
  const tasks = activeTasks(st);
  const done = tasks.filter((t) => t.done).length;
  const works = workNamesForStage(navigator, st.workIds).join(" · ");
  const resp = stageResponsibleLabels(st, r.members, viewer, leadId).join(", ");
  const ownKind = stageOwn(st, viewer.memberId, leadId);
  const foreign = stageForeign(viewer, st, leadId);
  const dates =
    st.startDate && st.finishDate
      ? `${formatDateShortRu(st.startDate)} — ${formatDateShortRu(st.finishDate)}`
      : null;
  const cls = [
    "rt-stage",
    foreign ? "is-team" : "",
    shared ? `is-own-${ownKind}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article key={st.id} className={cls} data-testid={`rt-stage-${st.stageL1Id}`}>
      <Link
        href={repairProjectStagePath(r.id, st.stageL1Id)}
        className="rt-card-open"
        aria-label={`Открыть этап ${st.name}`}
      />
      <div className="rt-stage-head">
        <span className="rt-ico">
          <RtIconByName name={icon} />
        </span>
        <div>
          <h3>{st.name}</h3>
          <small>{works}</small>
        </div>
        <RtPill tone={status.tone}>{status.label}</RtPill>
      </div>
      <div className="rt-stage-meta">
        <span>
          <RtIconByName name="list-checks" />
          {done} из {tasks.length} {pluralRu(tasks.length, "задачи", "задач", "задач")}
        </span>
        {shared ? (
          <RtOwnTag
            kind={ownKind}
            testId="rt-stage-own"
            teamIcon={
              ownKind === "team"
                ? teamOwnTagIcon(stageTeamMode(viewer, st, leadId, teamRights), projectMode)
                : "eye"
            }
            othersLabel={
              ownKind === "me"
                ? ""
                : stageOwnOthersLabel(st, r.members, viewer.memberId, leadId)
            }
            title={stageOwnExecutorNames(st, r.members, viewer.memberId, leadId)}
          />
        ) : (
          <span>
            <RtIconByName name="users-round" />
            {resp}
          </span>
        )}
        {dates ? (
          <span>
            <RtIconByName name="calendar" />
            {dates}
          </span>
        ) : null}
      </div>
      {st.status !== "todo" ? <RtProgressBar percent={repairProjectStageProgressPercent(st)} /> : null}
    </article>
  );
}