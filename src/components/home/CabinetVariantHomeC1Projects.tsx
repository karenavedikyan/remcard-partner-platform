"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchRepairProjects, fetchRepairProjectsTasksBoard } from "@/lib/repair-projects/api";
import {
  repairProjectsHomeLatest,
  repairProjectsHomeTodayTasks,
} from "@/lib/repair-projects/home-snapshot";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";
import { flattenBoardGroups, todayIsoLocal } from "@/lib/repair-projects/team-logic";
import type { RepairProjectCard } from "@/lib/repair-projects/types";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { CabinetVariantHomeProjectRouteCard } from "./CabinetVariantHomeProjectRouteCard";
import { RepairProjectsHomeTodayTaskList } from "./RepairProjectsHomeTodayTaskList";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  variant: CabinetVariant;
};

export function CabinetVariantHomeC1Projects({ variant }: Props) {
  const [projects, setProjects] = useState<RepairProjectCard[] | null>(null);
  const [todayTasks, setTodayTasks] = useState<RepairProjectTaskBoardRow[] | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "loaded">("idle");

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const [list, board] = await Promise.all([
        fetchRepairProjects("active"),
        fetchRepairProjectsTasksBoard({ scope: "mine" }),
      ]);
      const todayIso = todayIsoLocal();
      const rows = flattenBoardGroups(board.groups);
      setProjects(repairProjectsHomeLatest(list.projects));
      setTodayTasks(repairProjectsHomeTodayTasks(rows, todayIso));
      setLoadState("loaded");
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 404) {
        setProjects([]);
        setTodayTasks([]);
        setLoadState("loaded");
        return;
      }
      setProjects(null);
      setTodayTasks(null);
      setLoadState("loaded");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadState !== "loaded") {
    return null;
  }

  const showToday = todayTasks != null && todayTasks.length > 0;
  const showProjects = projects != null;

  if (!showToday && !showProjects) {
    return null;
  }

  const listTitle = variant.list;

  return (
    <div className="rt-section rt-home" data-testid="cabinet-variant-home-c1">
      {showToday ? (
        <RepairProjectsHomeTodayTaskList
          tasks={todayTasks!}
          heading="Сегодня"
          headingId="cabinet-variant-home-today"
          sectionTestId="cabinet-variant-home-today"
        />
      ) : null}

      {showProjects ? (
        <section
          className="panel stack"
          aria-labelledby="cabinet-variant-home-projects"
          data-testid="cabinet-variant-home-projects"
        >
          <div className="row between" style={{ alignItems: "baseline", gap: "1rem" }}>
            <h2 id="cabinet-variant-home-projects">{listTitle}</h2>
            <Link
              href={REPAIR_PROJECTS_HREF}
              className="linkbtn"
              data-testid="cabinet-variant-home-all-projects"
            >
              Все проекты
            </Link>
          </div>
          {projects!.length > 0 ? (
            <div className="rt-home-routes">
              {projects!.map((project) => (
                <CabinetVariantHomeProjectRouteCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Проектов пока нет — нажмите «Создать проект».
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}