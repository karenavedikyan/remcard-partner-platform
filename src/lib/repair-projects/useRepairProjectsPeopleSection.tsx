"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchRepairProjects, fetchRepairProjectsPeople } from "@/lib/repair-projects/api";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import type { RepairProjectPeopleResponse, RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

export const REPAIR_PROJECTS_PEOPLE_LOAD_ERROR =
  "Не удалось загрузить команду. Проверьте соединение и повторите.";

export type RepairProjectsPeopleLoadState = "loading" | "loaded" | "error";

export function useRepairProjectsPeopleSection(personKey?: string) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [peopleData, setPeopleData] = useState<RepairProjectPeopleResponse | null>(null);
  const [loadState, setLoadState] = useState<RepairProjectsPeopleLoadState>("loading");
  const [sayMessage, setSayMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const [list, people] = await Promise.all([
        fetchRepairProjects(),
        fetchRepairProjectsPeople(),
      ]);
      setListMeta(list);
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
    people: peopleData?.people ?? [],
    person,
    loadState,
    sayMessage,
    setSayMessage,
    showPeopleTab,
    reload: load,
  };
}