"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import { filterRepairProjects } from "@/lib/repair-projects/card-copy";
import type {
  RepairProjectListFilter,
  RepairProjectListResponse,
} from "@/lib/repair-projects/types";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { RepairProjectsOnboarding } from "@/components/repair-projects/RepairProjectsOnboarding";
import { RtIconPlus } from "@/components/repair-projects/RepairProjectIcons";
import { RtTopTabs } from "@/components/repair-projects/RtTopTabs";
import { Button } from "@/components/ui/Button";

const FILTER_LABELS: Array<{ key: RepairProjectListFilter; label: string }> = [
  { key: "all", label: "Все" },
  { key: "action", label: "Ваш ход" },
  { key: "active", label: "В работе" },
  { key: "done", label: "Сданы" },
];

type LoadState = "loading" | "loaded" | "error";

export function RepairProjectsListWorkspace() {
  const [filter, setFilter] = useState<RepairProjectListFilter>("all");
  const [data, setData] = useState<RepairProjectListResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoadState("loading");
    setError("");
    try {
      const response = await fetchRepairProjects();
      setData(response);
      setLoadState("loaded");
    } catch (caught) {
      setLoadState("error");
      setData(null);
      setError(
        caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить проекты",
      );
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
    <div className="stack rt-section" data-testid="routes-section" data-rt-view="list">
      <RtTopTabs active="routes" />

      {loadState === "loading" ? (
        <p role="status">Загрузка проектов…</p>
      ) : null}

      {loadState === "error" ? (
        <div>
          <p role="alert">{error}</p>
          <Button variant="secondary" type="button" onClick={() => void load()}>
            Повторить
          </Button>
        </div>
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
  );
}