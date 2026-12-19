"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchRepairProjects, fetchRepairProjectsPeople } from "@/lib/repair-projects/api";
import { publishRepairProjectsListMeta } from "@/lib/repair-projects/repair-projects-viewer-mode";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import type { RepairProjectPeopleResponse, RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

export const REPAIR_PROJECTS_PEOPLE_LOAD_ERROR =
  "Не удалось загрузить команду. Проверьте соединение и повторите.";

export type RepairProjectsPeopleLoadState = "loading" | "loaded" | "error";

export function useRepairProjectsPeopleSection(personKey?: string) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [listMetaPending, setListMetaPending] = useState(true);
  const [peopleData, setPeopleData] = useState<RepairProjectPeopleResponse | null>(null);
  const [loadState, setLoadState] = useState<RepairProjectsPeopleLoadState>("loading");
  const [sayMessage, setSayMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadState("loading");
    setSayMessage(null);
    setListMetaPending(true);
    try {
      const list = await fetchRepairProjects();
      publishRepairProjectsListMeta(list);
      setListMeta(list);
    } catch {
      setListMetaPending(false);
      setLoadState("error");
      setSayMessage(REPAIR_PROJECTS_PEOPLE_LOAD_ERROR);
      return;
    }
    setListMetaPending(false);

    try {
      const people = await fetchRepairProjectsPeople();
      setPeopleData(people);
      setLoadState("loaded");
    } catch {
      setLoadState("error");
      setSayMessage(REPAIR_PROJECTS_PEOPLE_LOAD_ERROR);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const showPeopleTab = useMemo(
    () => repairProjectsShowPeopleTab(listMeta?.projects ?? []),
    [listMeta?.projects],
  );

  const person = useMemo((): RepairProjectPersonRow | null => {
    if (!personKey || !peopleData) return null;
    return peopleData.people.find((p) => p.key === personKey) ?? null;
  }, [personKey, peopleData]);

  return {
    listMeta,
    listMetaPending,
    people: peopleData?.people ?? [],
    person,
    loadState,
    sayMessage,
    setSayMessage,
    showPeopleTab,
    reload: load,
  };
}