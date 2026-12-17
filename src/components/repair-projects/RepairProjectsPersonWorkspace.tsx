"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RepairProjectPersonDetail } from "@/components/repair-projects/people/RepairProjectPersonDetail";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import {
  fetchNavigatorRef,
  fetchRepairProjects,
  fetchRepairProjectsPeople,
} from "@/lib/repair-projects/api";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { REPAIR_PROJECTS_PEOPLE_HREF } from "@/lib/repair-projects/routes";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { navigatorStageTitle } from "@/lib/repair-projects/project-route-logic";

const LOAD_ERROR = "Не удалось загрузить команду. Проверьте соединение и повторите.";

type LoadState = "loading" | "loaded" | "error";

type Props = {
  pageEyebrow: string;
  personKey: string;
};

export function RepairProjectsPersonWorkspace({ pageEyebrow, personKey }: Props) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [person, setPerson] = useState<RepairProjectPersonRow | null>(null);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [sayMessage, setSayMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const [list, people, nav] = await Promise.all([
        fetchRepairProjects(),
        fetchRepairProjectsPeople(),
        fetchNavigatorRef("apartment", null),
      ]);
      setListMeta(list);
      setNavigator(nav);
      setPerson(people.people.find((p) => p.key === personKey) ?? null);
      setLoadState("loaded");
    } catch {
      setLoadState("error");
      setSayMessage(LOAD_ERROR);
    }
  }, [personKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const showPeopleTab = useMemo(
    () => repairProjectsShowPeopleTab(listMeta?.projects ?? []),
    [listMeta?.projects],
  );

  const stageTitle = useCallback(
    (stageL1Id: string) =>
      navigator ? navigatorStageTitle(navigator, stageL1Id) : stageL1Id,
    [navigator],
  );

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="people"
      showPeopleTab={showPeopleTab}
      purchasesTodoCount={listMeta?.purchasesTodoCount}
      tasksTodoCount={listMeta?.myTasksTodoCount}
      view="person"
    >
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      {loadState === "loading" ? (
        <p className="muted">Загрузка…</p>
      ) : loadState === "error" ? null : person && navigator ? (
        <RepairProjectPersonDetail
          person={person}
          navigator={navigator}
          stageTitle={stageTitle}
        />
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