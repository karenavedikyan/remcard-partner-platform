"use client";

import { RepairProjectPersonRowCard } from "@/components/repair-projects/people/RepairProjectPersonRow";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { useRepairProjectsPeopleSection } from "@/lib/repair-projects/useRepairProjectsPeopleSection";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsPeopleWorkspace({ pageEyebrow }: Props) {
  const { listMeta, people, loadState, sayMessage, showPeopleTab } =
    useRepairProjectsPeopleSection();

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="people"
      showPeopleTab={showPeopleTab}
      purchasesTodoCount={listMeta?.purchasesTodoCount}
      tasksTodoCount={listMeta?.myTasksTodoCount}
      view="people"
    >
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      {loadState === "loading" ? (
        <p className="muted">Загрузка…</p>
      ) : loadState === "error" ? null : (
        <>
          <p className="rt-list-sub rt-pp-lead">
            Кто чем занят: этапы в работе, впереди и принятые. Откройте человека — увидите его
            проекты и этапы.
          </p>
          <div className="rt-pp-list" data-testid="rt-people">
            {people.map((person) => (
              <RepairProjectPersonRowCard key={person.key} person={person} />
            ))}
          </div>
        </>
      )}
    </RepairProjectsPageChrome>
  );
}