import Link from "next/link";
import { RtIconByName, RtIconChevronRight } from "@/components/repair-projects/RepairProjectIcons";
import { RtLoadBar } from "@/components/repair-projects/RtLoadBar";
import { RtPill } from "@/components/repair-projects/RtPill";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import {
  personActiveNowItems,
  personListSubtitle,
  personLoadBarQuantities,
  personNowStageLine,
  personStatePill,
  stagesRu,
} from "@/lib/repair-projects/people-logic";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import { repairProjectPersonPath } from "@/lib/repair-projects/routes";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { navigatorStageIcon } from "@/lib/repair-projects/project-route-logic";

type Props = {
  person: RepairProjectPersonRow;
  navigator: RepairNavigatorRef | null;
  stageTitle?: (item: RepairProjectPersonRow["items"][number]) => string;
};

export function RepairProjectPersonRowCard({ person, navigator, stageTitle }: Props) {
  const free = !person.load.stages;
  const load = personLoadBarQuantities(person.load);
  const now = personActiveNowItems(person.items);
  const state = personStatePill(person.load);
  const shownName = person.name;

  return (
    <article
      className={`rt-card rt-pp${free ? " is-free" : ""}${person.isMe ? " is-me" : ""}`}
      data-testid="rt-person"
    >
      {free ? null : (
        <Link
          href={repairProjectPersonPath(person.key)}
          className="rt-card-open"
          aria-label={`Открыть: ${shownName}`}
        />
      )}
      <span className="rt-ava">{memberInitials(shownName)}</span>
      <div className="rt-pp-main">
        <strong>{shownName}</strong>
        <small>{personListSubtitle(person)}</small>
      </div>
      <div className="rt-pp-nums">
        {free ? (
          <small>Поручений нет</small>
        ) : (
          <strong>
            {person.load.projects}{" "}
            {pluralProjects(person.load.projects)}
            {" · "}
            {stagesRu(person.load.stages)}
          </strong>
        )}
      </div>
      {free ? null : (
        <>
          <div className="rt-pp-state">
            <RtPill tone={state.tone}>{state.label}</RtPill>
          </div>
          <RtIconChevronRight />
          <div className="rt-pp-load">
            <RtLoadBar load={load} />
            {now.length ? (
              <ul className="rt-pp-now" data-testid="rt-person-now">
                {now.slice(0, 3).map((item) => {
                  const title =
                    stageTitle?.(item) ??
                    item.stageName ??
                    item.stageL1Id;
                  const icon = navigator
                    ? navigatorStageIcon(navigator, item.stageL1Id)
                    : "layers";
                  return (
                    <li key={`${item.projectId}-${item.stageId}`}>
                      <RtIconByName name={icon} />
                      <span>
                        <b>{title}</b>
                        {" · "}
                        {personNowStageLine(item)}
                      </span>
                    </li>
                  );
                })}
                {now.length > 3 ? (
                  <li className="is-more">и ещё {now.length - 3}</li>
                ) : null}
              </ul>
            ) : null}
          </div>
        </>
      )}
    </article>
  );
}

function pluralProjects(n: number): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return "проектов";
  if (b === 1) return "проект";
  if (b > 1 && b < 5) return "проекта";
  return "проектов";
}