import Link from "next/link";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RtProgressBar } from "@/components/repair-projects/RtProgressBar";
import type { RepairProjectRoute, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import {
  activeTasks,
  formatDateShortRu,
  navigatorStageIcon,
  stageResponsibleLabels,
  STAGE_STATUS_LABELS,
  workNamesForStage,
} from "@/lib/repair-projects/project-route-logic";
import { repairProjectStageProgressPercent } from "@/lib/repair-projects/repair-project-progress-logic";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";
import { pluralRu } from "@/lib/repair-projects/format";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  onEditMyStages?: () => void;
};

export function RepairProjectStagesTab({ r, viewer, navigator, onEditMyStages }: Props) {
  const leadId = r.members.find((m) => m.role === "lead")?.id ?? viewer.memberId;

  return (
    <div>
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
      <div className="rt-stagelist">
        {r.stages.map((st) => {
          const icon = navigatorStageIcon(navigator, st.stageL1Id);
          const status = STAGE_STATUS_LABELS[st.status];
          const tasks = activeTasks(st);
          const done = tasks.filter((t) => t.done).length;
          const works = workNamesForStage(navigator, st.workIds).join(" · ");
          const resp = stageResponsibleLabels(st, r.members, viewer, leadId ?? null).join(", ");
          const dates =
            st.startDate && st.finishDate
              ? `${formatDateShortRu(st.startDate)} — ${formatDateShortRu(st.finishDate)}`
              : null;
          return (
            <article
              key={st.id}
              className="rt-stage"
              data-testid={`rt-stage-${st.stageL1Id}`}
            >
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
                  {done} из {tasks.length}{" "}
                  {pluralRu(tasks.length, "задачи", "задач", "задач")}
                </span>
                <span>
                  <RtIconByName name="users-round" />
                  {resp}
                </span>
                {dates ? (
                  <span>
                    <RtIconByName name="calendar" />
                    {dates}
                  </span>
                ) : null}
              </div>
              {st.status !== "todo" ? (
                <RtProgressBar percent={repairProjectStageProgressPercent(st)} />
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}