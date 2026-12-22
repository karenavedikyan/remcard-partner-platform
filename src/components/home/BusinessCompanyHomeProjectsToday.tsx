"use client";

import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchRepairProjectsTasksBoard } from "@/lib/repair-projects/api";
import { repairProjectsHomeTodayTasks } from "@/lib/repair-projects/home-snapshot";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";
import { flattenBoardGroups, todayIsoLocal } from "@/lib/repair-projects/team-logic";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import { RepairProjectsHomeTodayTaskList } from "./RepairProjectsHomeTodayTaskList";
import "@/components/repair-projects/repair-projects.global.css";

export function BusinessCompanyHomeProjectsToday() {
  const [todayTasks, setTodayTasks] = useState<RepairProjectTaskBoardRow[] | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "loaded">("idle");

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const board = await fetchRepairProjectsTasksBoard({ scope: "mine" });
      const todayIso = todayIsoLocal();
      const rows = flattenBoardGroups(board.groups);
      setTodayTasks(repairProjectsHomeTodayTasks(rows, todayIso));
      setLoadState("loaded");
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 404) {
        setTodayTasks([]);
        setLoadState("loaded");
        return;
      }
      setTodayTasks(null);
      setLoadState("loaded");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadState !== "loaded" || !todayTasks?.length) {
    return null;
  }

  return (
    <div className="rt-section rt-home" data-testid="business-company-home-projects-today">
      <RepairProjectsHomeTodayTaskList
        tasks={todayTasks}
        heading="Сегодня по проектам"
        headingId="business-company-home-today"
        sectionTestId="rt-today"
        allProjectsHref={REPAIR_PROJECTS_HREF}
        allProjectsLinkTestId="rt-today-all-projects"
      />
    </div>
  );
}