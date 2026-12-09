"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import { filterRepairProjects } from "@/lib/repair-projects/card-copy";
import type {
  RepairProjectListFilter,
  RepairProjectListResponse,
} from "@/lib/repair-projects/types";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { RepairProjectsListSkeleton } from "@/components/repair-projects/RepairProjectsListSkeleton";
import { RepairProjectsOnboarding } from "@/components/repair-projects/RepairProjectsOnboarding";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RtIconPlus } from "@/components/repair-projects/RepairProjectIcons";
import { RtButton } from "@/components/repair-projects/RtButton";
import { Panel } from "@/components/ui/Panel";
import { REPAIR_PROJECTS_ONBOARDING_DEMO_LIST } from "@/lib/repair-projects/fixtures/onboarding-demo-list";

const FILTER_LABELS: Array<{ key: RepairProjectListFilter; label: string }> = [
  { key: "all", label: "Все" },
  { key: "action", label: "Ваш ход" },
  { key: "active", label: "В работе" },
  { key: "done", label: "Сданы" },
];

const LOAD_ERROR_MESSAGE =
  "Не удалось загрузить проекты. Проверьте соединение и повторите.";

type LoadState = "loading" | "loaded" | "error";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsListWorkspace({ pageEyebrow }: Props) {
  const [filter, setFilter] = useState<RepairProjectListFilter>("all");
  const [data, setData] = useState<RepairProjectListResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [demoPreview, setDemoPreview] = useState(false);

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const response = await fetchRepairProjects();
      setData(response);
      setLoadState("loaded");
    } catch (caught) {
      void caught;
      setLoadState("error");
      setData(null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const showDemoList = demoPreview && loadState === "loaded";
  const listData = showDemoList ? REPAIR_PROJECTS_ONBOARDING_DEMO_LIST : data;
  const projects = listData?.projects ?? [];
  const counts = listData?.counts ?? { all: 0, action: 0, active: 0, done: 0 };
  const filtered = filterRepairProjects(projects, filter);
  const emptyAll = loadState === "loaded" && !demoPreview && projects.length === 0;

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="routes"
      purchasesTodoCount={data?.purchasesTodoCount}
      tasksTodoCount={data?.myTasksTodoCount}
      view="list"
    >
        {loadState === "loading" ? <RepairProjectsListSkeleton /> : null}

        {loadState === "error" ? (
          <Panel className="rt-error-panel">
            <p role="alert">{LOAD_ERROR_MESSAGE}</p>
            <RtButton type="button" onClick={() => void load()}>
              Повторить
            </RtButton>
          </Panel>
        ) : null}

        {loadState === "loaded" && emptyAll ? (
          <RepairProjectsOnboarding onDemo={() => setDemoPreview(true)} />
        ) : null}

        {loadState === "loaded" && (showDemoList || !emptyAll) ? (
          <>
            <div className="rt-toolbar rt-listbar">
              <div className="rt-chips" role="group" aria-label="Фильтр проектов">
                {FILTER_LABELS.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    className="rt-chip"
                    aria-pressed={filter === key}
                    onClick={() => setFilter(key)}
                  >
                    {label} <b>{counts[key]}</b>
                  </button>
                ))}
              </div>
              <Link href="/projects/new" className="btn primary" data-testid="rt-new">
                <RtIconPlus />
                Создать проект
              </Link>
            </div>
            <div className="rt-list rt-list--rows" data-testid="rt-list">
              {filtered.length > 0 ? (
                filtered.map((project) => (
                  <RepairProjectCard key={project.id} project={project} />
                ))
              ) : (
                <p className="muted">В этом фильтре проектов нет.</p>
              )}
            </div>
            <p className="rt-listnote">В чужом проекте вы видите только свою часть.</p>
          </>
        ) : null}
    </RepairProjectsPageChrome>
  );
}