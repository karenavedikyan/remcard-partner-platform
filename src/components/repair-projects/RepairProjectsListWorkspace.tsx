"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteRepairProjectPurge,
  fetchRepairProjects,
  postRepairProjectsBulk,
} from "@/lib/repair-projects/api";
import { filterRepairProjects } from "@/lib/repair-projects/card-copy";
import {
  repairProjectBulkResultSay,
  repairProjectListEmptyMessage,
  repairProjectListScope,
} from "@/lib/repair-projects/lifecycle-logic";
import type { RepairProjectListScope } from "@/lib/repair-projects/lifecycle-types";
import type {
  RepairProjectListFilter,
  RepairProjectListResponse,
} from "@/lib/repair-projects/types";
import { RepairProjectDraftRow } from "@/components/repair-projects/lifecycle/RepairProjectDraftRow";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { deleteRepairProjectWizardDraft } from "@/lib/repair-projects/draft-api";
import { repairProjectNewWizardPath } from "@/lib/repair-projects/routes";
import { RepairProjectsListSkeleton } from "@/components/repair-projects/RepairProjectsListSkeleton";
import { RepairProjectsOnboarding } from "@/components/repair-projects/RepairProjectsOnboarding";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RtIconByName, RtIconPlus } from "@/components/repair-projects/RepairProjectIcons";
import { RtButton } from "@/components/repair-projects/RtButton";
import {
  RepairProjectDeleteDialog,
  RepairProjectPurgeDialog,
} from "@/components/repair-projects/lifecycle/RepairProjectLifecycleDialogs";
import { RepairProjectDraftDeleteDialog } from "@/components/repair-projects/lifecycle/RepairProjectDraftDeleteDialog";
import { RepairProjectListSelectionBar } from "@/components/repair-projects/lifecycle/RepairProjectListSelectionBar";
import {
  RepairProjectListImportButton,
  RepairProjectsListM9Host,
} from "@/components/repair-projects/lifecycle/RepairProjectsListM9";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { Panel } from "@/components/ui/Panel";
import { REPAIR_PROJECTS_ONBOARDING_DEMO_LIST } from "@/lib/repair-projects/fixtures/onboarding-demo-list";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import { publishRepairProjectsListMeta } from "@/lib/repair-projects/repair-projects-viewer-mode";
import {
  repairProjectListStaffMode,
  repairProjectStaffCanCreateProjects,
} from "@/lib/repair-projects/staff-logic";

const LEAD_FILTER_LABELS: Array<{ key: RepairProjectListFilter; label: string }> = [
  { key: "all", label: "Все" },
  { key: "action", label: "Ваш ход" },
  { key: "active", label: "В работе" },
  { key: "done", label: "Сданы" },
  { key: "archive", label: "Архив" },
  { key: "trash", label: "Корзина" },
];

const STAFF_FILTER_LABELS: Array<{ key: RepairProjectListFilter; label: string }> = [
  { key: "all", label: "Все" },
  { key: "action", label: "Ваш ход" },
  { key: "active", label: "В работе" },
  { key: "done", label: "Сданы" },
];

const STAFF_LIST_FOOTNOTE =
  "Здесь проекты, в которых вам поручили этап или работу. Что вам открыто в проекте, решает ведущий.";

const LOAD_ERROR_MESSAGE =
  "Не удалось загрузить проекты. Проверьте соединение и повторите.";

type LoadState = "loading" | "loaded" | "error";

type Props = {
  pageEyebrow: string;
};

function normalizeCounts(
  counts: RepairProjectListResponse["counts"] | undefined,
): RepairProjectListResponse["counts"] {
  return {
    all: counts?.all ?? 0,
    action: counts?.action ?? 0,
    active: counts?.active ?? 0,
    done: counts?.done ?? 0,
    archive: counts?.archive ?? 0,
    trash: counts?.trash ?? 0,
  };
}

export function RepairProjectsListWorkspace({ pageEyebrow }: Props) {
  const router = useRouter();
  const [filter, setFilter] = useState<RepairProjectListFilter>("all");
  const [listScope, setListScope] = useState<RepairProjectListScope>("active");
  const [data, setData] = useState<RepairProjectListResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [demoPreview, setDemoPreview] = useState(false);
  const [selMode, setSelMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [purgeOpen, setPurgeOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [draftDelete, setDraftDelete] = useState<{ id: string; linkCount: number } | null>(null);

  const load = useCallback(async (scope: RepairProjectListScope) => {
    setLoadState("loading");
    try {
      const response = await fetchRepairProjects(scope);
      const next = {
        ...response,
        counts: normalizeCounts(response.counts),
      };
      publishRepairProjectsListMeta(next);
      setData(next);
      setLoadState("loaded");
    } catch {
      setLoadState("error");
      setData(null);
    }
  }, []);

  useEffect(() => {
    if (demoPreview) return;
    void load(listScope);
  }, [load, listScope, demoPreview]);

  const staffMode = repairProjectListStaffMode(data);
  const staffCanCreate = repairProjectStaffCanCreateProjects(data);
  const filterLabels = staffMode ? STAFF_FILTER_LABELS : LEAD_FILTER_LABELS;

  const applyFilter = (next: RepairProjectListFilter) => {
    if (staffMode && (next === "archive" || next === "trash")) return;
    setFilter(next);
    const scope = repairProjectListScope(next);
    setListScope(scope);
    setSelectedIds([]);
    if (scope !== "active") setSelMode(false);
  };

  const showDemoList = demoPreview && loadState === "loaded";
  const listData = showDemoList ? REPAIR_PROJECTS_ONBOARDING_DEMO_LIST : data;
  const projects = listData?.projects ?? [];
  const drafts = listData?.drafts ?? [];
  const counts = normalizeCounts(listData?.counts);
  const filtered = useMemo(() => {
    if (filter === "archive" || filter === "trash") return projects;
    return filterRepairProjects(projects, filter);
  }, [projects, filter]);

  const selectionActive = !staffMode && (selMode || filter === "trash");
  const showDraftRows =
    (!staffMode || staffCanCreate) &&
    !demoPreview &&
    !selectionActive &&
    filter !== "archive" &&
    drafts.length > 0;
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const shownIds = filtered.map((p) => p.id);
  const selectedShown = selectedIds.filter((id) => shownIds.includes(id));
  const allSelected = filtered.length > 0 && selectedShown.length === filtered.length;

  const emptyAll =
    loadState === "loaded" &&
    !demoPreview &&
    !staffMode &&
    projects.length === 0 &&
    listScope === "active";
  const emptyStaff =
    loadState === "loaded" &&
    !demoPreview &&
    staffMode &&
    !staffCanCreate &&
    projects.length === 0;
  const showListChrome =
    loadState === "loaded" && (showDemoList || (!emptyAll && !emptyStaff));
  const showDraftsAboveEmpty =
    loadState === "loaded" && showDraftRows && emptyAll && listScope === "active";

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !shownIds.includes(id)));
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...shownIds])]);
  };

  const refreshAfterBulk = async () => {
    setSelectedIds([]);
    setSelMode(false);
    await load(listScope);
  };

  const runBulk = async (
    action: "archive" | "unarchive" | "trash" | "restore" | "purge",
    ids: string[],
  ) => {
    if (!ids.length) return;
    setBusy(true);
    try {
      if (action === "purge") {
        await Promise.all(ids.map((id) => deleteRepairProjectPurge(id)));
        setSayMessage(`Удалено безвозвратно: ${ids.length}.`);
      } else {
        const response = await postRepairProjectsBulk({ action, ids });
        const say = (() => {
          switch (action) {
            case "archive":
              return repairProjectBulkResultSay(response, {
                doneOne: "Проект в архиве.",
                doneMany: (n) => `В архив отправлено проектов: ${n}`,
                none: "Эти проекты ведёт не вы: архивирует только ведущий проекта.",
                partialLead: `. Чужие проекты ({n}) остались: архивирует ведущий.`,
              });
            case "unarchive":
              return repairProjectBulkResultSay(response, {
                doneOne: "Проект возвращён из архива.",
                doneMany: (n) => `Возвращено из архива: ${n}`,
                none: "Не удалось вернуть проекты из архива.",
              });
            case "trash":
              return repairProjectBulkResultSay(response, {
                doneOne: "Проект в корзине. Его можно восстановить в течение 7 дней.",
                doneMany: (n) =>
                  `В корзине: ${n}. Проекты удалятся безвозвратно через 7 дней, до этого их можно восстановить.`,
                none: "Эти проекты ведёт не вы: удаляет только ведущий проекта.",
                partialLead: `. Чужие проекты ({n}) не тронуты: удаляет ведущий.`,
              });
            case "restore":
              return repairProjectBulkResultSay(response, {
                doneOne: "Проект восстановлен.",
                doneMany: (n) => `Восстановлено проектов: ${n}`,
                none: "Не удалось восстановить проекты.",
              });
            default:
              return "";
          }
        })();
        setSayMessage(say);
      }
      await refreshAfterBulk();
    } catch {
      setSayMessage("Не удалось выполнить действие. Повторите.");
    } finally {
      setBusy(false);
      setDeleteOpen(false);
      setPurgeOpen(false);
    }
  };

  const deleteNames = selectedShown
    .map((id) => projects.find((p) => p.id === id)?.name)
    .filter(Boolean) as string[];

  const showPeopleTab = staffMode ? false : repairProjectsShowPeopleTab(data?.projects ?? []);

  const deleteDraft = async (draftId: string) => {
    setBusy(true);
    try {
      await deleteRepairProjectWizardDraft(draftId);
      await load(listScope);
      setSayMessage("Черновик удалён.");
    } catch {
      setSayMessage("Не удалось удалить черновик. Повторите.");
    } finally {
      setBusy(false);
      setDraftDelete(null);
    }
  };

  const onDeleteDraftClick = (draftId: string, workerLinks?: number) => {
    if (workerLinks && workerLinks > 0) {
      setDraftDelete({ id: draftId, linkCount: workerLinks });
      return;
    }
    void deleteDraft(draftId);
  };

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="routes"
      showPeopleTab={showPeopleTab}
      listMeta={data}
      listMetaLoading={loadState === "loading"}
      purchasesTodoCount={data?.purchasesTodoCount}
      tasksTodoCount={data?.myTasksTodoCount}
      view="list"
    >
      <RepairProjectSay>{sayMessage}</RepairProjectSay>

      {loadState === "loading" ? <RepairProjectsListSkeleton /> : null}

      {loadState === "error" ? (
        <Panel className="rt-error-panel">
          <p role="alert">{LOAD_ERROR_MESSAGE}</p>
          <RtButton type="button" onClick={() => void load(listScope)}>
            Повторить
          </RtButton>
        </Panel>
      ) : null}

      {showDraftsAboveEmpty
        ? drafts.map((draft) => (
            <RepairProjectDraftRow
              key={draft.id}
              draft={draft}
              busy={busy}
              onResume={(id) => router.push(repairProjectNewWizardPath(id))}
              onDelete={(id) =>
                onDeleteDraftClick(
                  id,
                  drafts.find((d) => d.id === id)?.workerLinks,
                )
              }
            />
          ))
        : null}

      {loadState === "loaded" && emptyAll ? (
        <RepairProjectsOnboarding onDemo={() => setDemoPreview(true)} />
      ) : null}

      {emptyStaff ? (
        <section className="panel stack" data-testid="rt-emp-empty">
          <h3>Поручений пока нет</h3>
          <p className="muted">
            Когда ведущий поручит вам этап или работу, проект появится здесь.
          </p>
        </section>
      ) : null}

      {showListChrome ? (
        <>
          <div className="rt-toolbar rt-listbar">
            <div className="rt-chips" role="group" aria-label="Фильтр проектов">
              {filterLabels.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  className="rt-chip"
                  aria-pressed={filter === key}
                  onClick={() => applyFilter(key)}
                >
                  {label}{" "}
                  <b>
                    {key === "archive"
                      ? counts.archive
                      : key === "trash"
                        ? counts.trash
                        : counts[key]}
                  </b>
                </button>
              ))}
            </div>
            {!staffMode || staffCanCreate ? (
              <div className="row">
                {!staffMode && filter !== "trash" ? (
                  <>
                    <RtButton
                      type="button"
                      className={`sel-mode${selMode ? " rt-selmode is-on" : " icon"}`}
                      data-testid="rt-sel-mode"
                      aria-pressed={selMode}
                      title="Выбрать проекты"
                      aria-label="Выбрать проекты"
                      onClick={() => {
                        setSelMode((v) => !v);
                        if (selMode) setSelectedIds([]);
                      }}
                    >
                      {selMode ? (
                        <>
                          <RtIconByName name="check" />
                          Готово
                        </>
                      ) : (
                        <RtIconByName name="pencil" />
                      )}
                    </RtButton>
                    <RepairProjectListImportButton
                      hidden={false}
                      onOpenImport={() => setImportOpen(true)}
                    />
                  </>
                ) : null}
                <Link href="/projects/new" className="btn primary" data-testid="rt-new">
                  <RtIconPlus />
                  Создать проект
                </Link>
              </div>
            ) : null}
          </div>

          {!staffMode ? (
          <RepairProjectsListM9Host
            filter={filter}
            selMode={selMode}
            listReady={loadState === "loaded" && !demoPreview}
            onSay={setSayMessage}
            importOpen={importOpen}
            onImportOpenChange={setImportOpen}
          />
          ) : null}

          {selectionActive ? (
            <RepairProjectListSelectionBar
              filter={filter}
              selectedCount={selectedShown.length}
              shownCount={filtered.length}
              allSelected={allSelected}
              onToggleAll={toggleAll}
              onArchive={() => void runBulk("archive", selectedShown)}
              onUnarchive={() => void runBulk("unarchive", selectedShown)}
              onTrash={() => setDeleteOpen(true)}
              onRestore={() => void runBulk("restore", selectedShown)}
              onPurge={() => setPurgeOpen(true)}
            />
          ) : null}

          {showDraftRows
            ? drafts.map((draft) => (
                <RepairProjectDraftRow
                  key={draft.id}
                  draft={draft}
                  busy={busy}
                  onResume={(id) => router.push(repairProjectNewWizardPath(id))}
                  onDelete={(id) =>
                    onDeleteDraftClick(
                      id,
                      drafts.find((d) => d.id === id)?.workerLinks,
                    )
                  }
                />
              ))
            : null}

          <div className="rt-list rt-list--rows" data-testid="rt-list">
            {filtered.length > 0 ? (
              filtered.map((project) => (
                <RepairProjectCard
                  key={project.id}
                  project={project}
                  selectionMode={selectionActive}
                  selected={selectedSet.has(project.id)}
                  onToggleSelect={toggleSelect}
                />
              ))
            ) : (
              <p className="muted">{repairProjectListEmptyMessage(filter)}</p>
            )}
          </div>
          <p className="rt-listnote" data-testid="rt-listnote">
            {staffMode
              ? STAFF_LIST_FOOTNOTE
              : "В чужом проекте вы видите только свою часть."}
          </p>
        </>
      ) : null}

      <RepairProjectDeleteDialog
        open={deleteOpen}
        names={deleteNames}
        busy={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void runBulk("trash", selectedShown)}
      />
      <RepairProjectPurgeDialog
        open={purgeOpen}
        count={selectedShown.length}
        busy={busy}
        onClose={() => setPurgeOpen(false)}
        onConfirm={() => void runBulk("purge", selectedShown)}
      />
      <RepairProjectDraftDeleteDialog
        open={draftDelete !== null}
        linkCount={draftDelete?.linkCount ?? 0}
        busy={busy}
        onClose={() => setDraftDelete(null)}
        onConfirm={() => draftDelete && void deleteDraft(draftDelete.id)}
      />
    </RepairProjectsPageChrome>
  );
}