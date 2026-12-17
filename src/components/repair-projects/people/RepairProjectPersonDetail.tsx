"use client";

import Link from "next/link";
import {
  RtIconByName,
  RtIconChevronRight,
} from "@/components/repair-projects/RepairProjectIcons";
import { RtLoadBar } from "@/components/repair-projects/RtLoadBar";
import { RtPill } from "@/components/repair-projects/RtPill";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import {
  groupPersonItemsByProject,
  personLoadBarQuantities,
  personPageSubtitle,
  personStageMetaLine,
  stagesRu,
} from "@/lib/repair-projects/people-logic";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import {
  REPAIR_PROJECTS_PEOPLE_HREF,
  repairProjectPath,
  repairProjectStagePath,
} from "@/lib/repair-projects/routes";
import { STAGE_STATUS_LABELS } from "@/lib/repair-projects/project-route-logic";
import { formatIsoDateRu, pluralRu } from "@/lib/repair-projects/format";
import { navigatorStageIcon } from "@/lib/repair-projects/project-route-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { stageLoadBusy } from "@/lib/repair-projects/load-logic";

type Props = {
  person: RepairProjectPersonRow;
  navigator: RepairNavigatorRef;
  stageTitle: (stageL1Id: string) => string;
};

export function RepairProjectPersonDetail({ person, navigator, stageTitle }: Props) {
  const load = personLoadBarQuantities(person.load);
  const groups = groupPersonItemsByProject(person.items);
  const projectsLabel = `${person.load.projects} ${pluralRu(
    person.load.projects,
    "проект",
    "проекта",
    "проектов",
  )}`;

  return (
    <>
      <nav className="rt-page-nav">
        <Link href={REPAIR_PROJECTS_PEOPLE_HREF} className="rt-back">
          ← Команда
        </Link>
      </nav>
      <section className="panel rt-head rt-pp-head" data-testid="rt-person-page">
        <div className="rt-stage-title">
          <span className="rt-ava">{memberInitials(person.name)}</span>
          <div>
            <h2>{person.name}</h2>
            <small>{personPageSubtitle(person)}</small>
          </div>
        </div>
        <div className="rt-head-meta">
          <span>
            <RtIconByName name="route" />
            {projectsLabel}
          </span>
          <span>
            <RtIconByName name="layers" />
            {stagesRu(person.load.stages)}
          </span>
          <span>
            <RtIconByName name="list-checks" />
            задачи: {person.load.tasks - person.load.left} из {person.load.tasks}
          </span>
        </div>
        <RtLoadBar load={load} />
      </section>
      {groups.map((group) => {
        const activeInProject = group.stages.filter((st) => stageLoadBusy(st.status)).length;
        const finish =
          group.projectFinishDate != null
            ? formatIsoDateRu(group.projectFinishDate)
            : null;
        return (
          <section
            key={group.projectId}
            className="rt-tg rt-pp-route"
            data-testid="rt-person-route"
          >
            <div className="rt-tg-head">
              <span className="rt-ico">
                <RtIconByName name="route" />
              </span>
              <div className="rt-tg-title">
                <strong>{group.projectName}</strong>
                <small>
                  {stagesRu(group.stages.length)} из {group.projectStagesTotal}
                  {activeInProject ? ` · в работе ${activeInProject}` : ""}
                  {finish ? ` · проект до ${finish}` : ""}
                </small>
              </div>
              <Link
                href={repairProjectPath(group.projectId)}
                className="btn ghost rt-btn-sm"
                aria-label={`Открыть проект: ${group.projectName}`}
              >
                <span>Открыть проект</span>
                <RtIconByName name="arrow-right" />
              </Link>
            </div>
            {group.stages.map((item) => {
              const pill = STAGE_STATUS_LABELS[item.status];
              const name = stageTitle(item.stageL1Id);
              return (
                <Link
                  key={item.stageId}
                  href={repairProjectStagePath(item.projectId, item.stageL1Id)}
                  className="rt-pp-stage"
                  data-testid="rt-person-stage"
                >
                  <span className="rt-ico">
                    <RtIconByName name={navigatorStageIcon(navigator, item.stageL1Id)} />
                  </span>
                  <span className="rt-pp-main">
                    <strong>{name}</strong>
                    <small>{personStageMetaLine(item)}</small>
                  </span>
                  <RtPill tone={pill.tone}>{pill.label}</RtPill>
                  <RtIconChevronRight />
                </Link>
              );
            })}
          </section>
        );
      })}
    </>
  );
}