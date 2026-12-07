"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import { filterRepairProjects } from "@/lib/repair-projects/card-copy";
import {
  REPAIR_PROJECTS_PAGE_DESCRIPTION,
  REPAIR_PROJECTS_PAGE_TITLE,
} from "@/lib/repair-projects/copy";
import type {
  RepairProjectListFilter,
  RepairProjectListResponse,
} from "@/lib/repair-projects/types";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { RepairProjectsListSkeleton } from "@/components/repair-projects/RepairProjectsListSkeleton";
import { RepairProjectsOnboarding } from "@/components/repair-projects/RepairProjectsOnboarding";
import { RtIconPlus } from "@/components/repair-projects/RepairProjectIcons";
import { RtTopTabs } from "@/components/repair-projects/RtTopTabs";
import { Button } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { Panel } from "@/components/ui/Panel";

const FILTER_LABELS: Array<{ key: RepairProjectListFilter; label: string }> = [
  { key: "all", label: "Все" },
  { key: "action", label: "Ваш ход" },
  { key: "active", label: "В работе" },
  { key: "done", label: "Сданы" },
];

const LOAD_ERROR_MESSAGE =
  "Не удалось загрузить проекты. Проверьте соединение и повторите.";

function CreatedProjectBanner({ name }: { name: string }) {
  return (
    <div className="rt-created-banner" data-testid="rt-created-banner" role="status">
      <Panel>
        <p>
          Проект «<strong>{name}</strong>» создан. Карточка появится в списке, когда сервер вернёт
          её в разделе «Проекты».
        </p>
      </Panel>
    </div>
  );
}

type LoadState = "loading" | "loaded" | "error";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsListWorkspace({ pageEyebrow }: Props) {
  const searchParams = useSearchParams();
  const createdName = searchParams.get("created");
  const [filter, setFilter] = useState<RepairProjectListFilter>("all");
  const [data, setData] = useState<RepairProjectListResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");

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

  const projects = data?.projects ?? [];
  const counts = data?.counts ?? { all: 0, action: 0, active: 0, done: 0 };
  const filtered = filterRepairProjects(projects, filter);
  const emptyAll = loadState === "loaded" && projects.length === 0;

  return (
    <>
      <PageHeading
        eyebrow={pageEyebrow}
        title={REPAIR_PROJECTS_PAGE_TITLE}
        description={REPAIR_PROJECTS_PAGE_DESCRIPTION}
      />
      <div className="stack rt-section" data-testid="routes-section" data-rt-view="list">
        <RtTopTabs active="routes" />

        {createdName ? (
          <CreatedProjectBanner name={createdName} />
        ) : null}

        {loadState === "loading" ? <RepairProjectsListSkeleton /> : null}

        {loadState === "error" ? (
          <Panel className="rt-error-panel">
            <p role="alert">{LOAD_ERROR_MESSAGE}</p>
            <Button variant="secondary" type="button" onClick={() => void load()}>
              Повторить
            </Button>
          </Panel>
        ) : null}

        {loadState === "loaded" && emptyAll ? <RepairProjectsOnboarding /> : null}

        {loadState === "loaded" && !emptyAll ? (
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
      </div>
    </>
  );
}