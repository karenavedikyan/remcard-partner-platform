"use client";

import Link from "next/link";
import { RepairProjectPersonDetail } from "@/components/repair-projects/people/RepairProjectPersonDetail";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { REPAIR_PROJECTS_PEOPLE_HREF } from "@/lib/repair-projects/routes";
import { useRepairProjectsStaffGate } from "@/components/repair-projects/RepairProjectsStaffRedirect";
import { useRepairProjectsPeopleSection } from "@/lib/repair-projects/useRepairProjectsPeopleSection";

type Props = {
  pageEyebrow: string;
  personKey: string;
};

export function RepairProjectsPersonWorkspace({ pageEyebrow, personKey }: Props) {
  const { listMeta, listMetaPending, person, loadState, sayMessage, showPeopleTab } =
    useRepairProjectsPeopleSection(personKey);
  const staffGate = useRepairProjectsStaffGate({
    listMeta,
    listMetaLoading: listMetaPending,
  });

  if (staffGate === "redirecting") return null;

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="people"
      showPeopleTab={showPeopleTab}
      listMeta={listMeta}
      listMetaLoading={listMetaPending}
      purchasesTodoCount={listMeta?.purchasesTodoCount}
      tasksTodoCount={listMeta?.myTasksTodoCount}
      view="person"
    >
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      {loadState === "loading" ? (
        <p className="muted">Загрузка…</p>
      ) : loadState === "error" ? null : person ? (
        <RepairProjectPersonDetail person={person} />
      ) : (
        <>
          <nav className="rt-page-nav">
            <Link href={REPAIR_PROJECTS_PEOPLE_HREF} className="rt-back">
              ← Команда
            </Link>
          </nav>
          <p className="muted">Человек не найден.</p>
        </>
      )}
    </RepairProjectsPageChrome>
  );
}