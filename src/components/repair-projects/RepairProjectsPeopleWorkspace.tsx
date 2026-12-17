"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RepairProjectPersonRowCard } from "@/components/repair-projects/people/RepairProjectPersonRow";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import {
  fetchNavigatorRef,
  fetchRepairProjects,
  fetchRepairProjectsPeople,
} from "@/lib/repair-projects/api";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import type { RepairProjectPeopleResponse } from "@/lib/repair-projects/people-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { navigatorStageTitle } from "@/lib/repair-projects/project-route-logic";

const LOAD_ERROR = "Не удалось загрузить команду. Проверьте соединение и повторите.";

type LoadState = "loading" | "loaded" | "error";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsPeopleWorkspace({ pageEyebrow }: Props) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [peopleData, setPeopleData] = useState<RepairProjectPeopleResponse | null>(null);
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
      setPeopleData(people);
      setNavigator(nav);
      setLoadState("loaded");
    } catch {
      setLoadState("error");
      setSayMessage(LOAD_ERROR);
    }
  }, []);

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
            {(peopleData?.people ?? []).map((person) => (
              <RepairProjectPersonRowCard
                key={person.key}
                person={person}
                navigator={navigator}
                stageTitle={(item) =>
                  item.stageName ?? stageTitle(item.stageL1Id)
                }
              />
            ))}
          </div>
        </>
      )}
    </RepairProjectsPageChrome>
  );
}