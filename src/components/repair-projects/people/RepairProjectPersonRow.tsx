import Link from "next/link";
import { RtIconByName, RtIconChevronRight } from "@/components/repair-projects/RepairProjectIcons";
import { RtLoadBar } from "@/components/repair-projects/RtLoadBar";
import { RtPill } from "@/components/repair-projects/RtPill";
import { pluralRu } from "@/lib/repair-projects/format";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import {
  personActiveNowItems,
  personListSubtitle,
  personLoadBarQuantities,
  personNowStageLine,
  personRowIsFree,
  personStatePill,
  stagesRu,
} from "@/lib/repair-projects/people-logic";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import { repairProjectPersonPath } from "@/lib/repair-projects/routes";

type Props = {
  person: RepairProjectPersonRow;
};

export function RepairProjectPersonRowCard({ person }: Props) {
  const free = personRowIsFree(person);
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
            {pluralRu(person.load.projects, "проект", "проекта", "проектов")}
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
                {now.slice(0, 3).map((item) => (
                  <li key={`${item.projectId}-${item.stageId}`}>
                    <RtIconByName name={item.stageIcon} />
                    <span>
                      <b>{item.stageName}</b>
                      {" · "}
                      {personNowStageLine(item)}
                    </span>
                  </li>
                ))}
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