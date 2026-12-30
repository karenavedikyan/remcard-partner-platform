"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doorCalculatorQuoteOpenHref } from "@/lib/door-calculator/quote-open-href";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchOrganizationCalcCrewTasks,
  postOrganizationCalcCrewTaskStatus,
} from "@/lib/organization-calc-crew-tasks/api";
import { downloadDoorDeskTaskListExcel } from "@/lib/organization-door-desk-lifecycle/list-excel";
import {
  CALC_CREW_TASKS_EMPTY_COPY,
  CALC_CREW_TASKS_LIST_LOAD_ERROR,
} from "@/lib/organization-calc-crew-tasks/copy";
import {
  calcCrewTaskDeskPrimaryAction,
  calcCrewTaskDeskRowActions,
  calcCrewTaskStatusActionSay,
} from "@/lib/organization-calc-crew-tasks/desk-actions";
import {
  calcCrewTaskDeskListApplyToolsFilters,
  type DoorDeskListPeriod,
} from "@/lib/organization-calc-crew-tasks/desk-list-filters";
import {
  calcCrewTaskExecutorDisplayName,
  calcCrewTasksDeskFilterItems,
  calcCrewTasksDeskPresentStatuses,
  calcCrewTasksDeskStatusFilterCount,
  calcCrewTaskDeskUniqueExecutors,
  type CalcCrewTasksDeskStatusFilter,
} from "@/lib/organization-calc-crew-tasks/desk-logic";
import { calcCrewTaskDeskOfferHref } from "@/lib/organization-calc-crew-tasks/desk-offer";
import {
  organizationCalcCrewTaskStatusLabel,
  organizationCalcCrewTaskStatusTone,
} from "@/lib/organization-calc-crew-tasks/status";
import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskStatusAction,
} from "@/lib/organization-calc-crew-tasks/types";
import { fetchOrganizationDoorQuotes } from "@/lib/organization-door-quotes/api";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  assignDocumentTabUrl,
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { calcCrewTaskPublicUrl } from "@/lib/organization-calc-crew-tasks/public-url";
import { useReportClientsSubview } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { DoorDeskBulkBar } from "./DoorDeskBulkBar";
import { DoorDeskBulkCrewAssignSelect } from "./DoorDeskBulkCrewAssignSelect";
import { DoorDeskBulkDownloadSelect } from "./DoorDeskBulkDownloadSelect";
import { DoorDeskBulkTaskStateSelect } from "./DoorDeskBulkTaskStateSelect";
import { DoorDeskListTools } from "./DoorDeskListTools";
import { DoorDeskSelectableRow } from "./DoorDeskSelectableRow";
import { DealActionButton } from "./DoorQuoteDealRow";
import { useDoorDeskBulkPdf } from "./useDoorDeskBulkPdf";
import { useDoorDeskBulkTaskStatusApply } from "./useDoorDeskBulkTaskStatusApply";
import { useDoorDeskRowSelection } from "./useDoorDeskRowSelection";
import { DoorCrewTaskAssignDialog } from "./DoorCrewTaskAssignDialog";
import { DoorCrewTaskDeskRow } from "./DoorCrewTaskDeskRow";
import { DoorCrewTaskNewDialog } from "./DoorCrewTaskNewDialog";
import { DoorCrewTasksNewButton } from "./DoorQuotesDeskActions";
import styles from "./door-quotes-desk.module.css";
import detailStyles from "@/components/clients/material-requests/store-material-requests.module.css";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  reloadToken?: number;
  onSay?: (message: string) => void;
  onListChange?: (items: OrganizationCalcCrewTaskListItem[]) => void;
};

export function ClientsDoorCrewTasksWorkspace({
  reloadToken = 0,
  onSay,
  onListChange,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [statusFilter, setStatusFilter] = useState<CalcCrewTasksDeskStatusFilter>("all");
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationCalcCrewTaskListItem[]>([]);
  const [quotesById, setQuotesById] = useState<Map<string, OrganizationDoorQuoteListItem>>(
    () => new Map(),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<OrganizationCalcCrewTaskListItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [period, setPeriod] = useState<DoorDeskListPeriod>("all");

  useReportClientsSubview("incoming", Boolean(selectedId));

  const executorChips = useMemo(() => calcCrewTaskDeskUniqueExecutors(items), [items]);

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const [data, quotesRes] = await Promise.all([
        fetchOrganizationCalcCrewTasks(),
        fetchOrganizationDoorQuotes().catch(() => null),
      ]);
      setItems(data.items);
      if (quotesRes) {
        setQuotesById(new Map(quotesRes.items.map((q) => [q.id, q])));
      }
      setListState("ready");
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 403) {
        setListState("error");
        return;
      }
      setListState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  useEffect(() => {
    onListChange?.(items);
  }, [items, onListChange]);

  const statusOptions = useMemo(
    () => calcCrewTasksDeskPresentStatuses(items),
    [items],
  );

  useEffect(() => {
    if (statusFilter !== "all" && !statusOptions.includes(statusFilter)) {
      setStatusFilter("all");
    }
  }, [statusFilter, statusOptions]);

  const rowsByChips = useMemo(
    () => calcCrewTasksDeskFilterItems(items, statusFilter),
    [items, statusFilter],
  );

  const rows = useMemo(
    () => calcCrewTaskDeskListApplyToolsFilters(rowsByChips, { query: searchQuery, period }),
    [rowsByChips, searchQuery, period],
  );

  const rowIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const selection = useDoorDeskRowSelection(rowIds);
  const bulkPdf = useDoorDeskBulkPdf(onSay);

  const taskDateLabel = useCallback(
    (item: OrganizationCalcCrewTaskListItem) =>
      formatIsoDateRu(item.createdAt) ?? item.createdAt,
    [],
  );

  const selectedTaskRows = useMemo(
    () =>
      selection.selectedInView
        .map((id) => rows.find((r) => r.id === id))
        .filter((x): x is OrganizationCalcCrewTaskListItem => x != null),
    [rows, selection.selectedInView],
  );

  const quoteMetaByQuoteId = useMemo(() => {
    const map = new Map<string, string>();
    for (const q of quotesById.values()) {
      if (q.meta.trim()) map.set(q.id, q.meta.trim());
    }
    return map;
  }, [quotesById]);

  const patchItem = useCallback((next: OrganizationCalcCrewTaskListItem) => {
    setItems((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  }, []);

  const bulkTaskStatus = useDoorDeskBulkTaskStatusApply({
    selectedIds: selection.selectedInView,
    items,
    postStatus: postOrganizationCalcCrewTaskStatus,
    onPatch: patchItem,
    onSay,
    onClearSelection: selection.clearSelection,
    externalBusy: bulkPdf.busy,
  });

  const selected = useMemo(
    () => (selectedId ? items.find((x) => x.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const runAction = useCallback(
    async (
      id: string,
      action: OrganizationCalcCrewTaskStatusAction,
      executor?: string,
    ) => {
      if (action === "assign" && !executor?.trim()) {
        const row = items.find((x) => x.id === id);
        if (row) setAssignTarget(row);
        return;
      }
      setBusyId(id);
      try {
        const res = await postOrganizationCalcCrewTaskStatus(
          id,
          action,
          executor?.trim() || undefined,
        );
        patchItem(res.item);
        setAssignTarget(null);
        onSay?.(calcCrewTaskStatusActionSay(action));
      } catch (caught) {
        const message =
          caught instanceof RemcardApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : "Не удалось выполнить действие";
        onSay?.(message);
      } finally {
        setBusyId(null);
      }
    },
    [items, onSay, patchItem],
  );

  const openCalc = useCallback(
    (quoteId: string) => {
      const from = pathname === "/doors-calculator" ? ("tasks" as const) : undefined;
      router.push(doorCalculatorQuoteOpenHref(quoteId, { from }));
    },
    [router, pathname],
  );

  const openTaskDoc = useCallback(
    (item: OrganizationCalcCrewTaskListItem) => {
      const tab = openBlankDocumentTab();
      if (!tab) {
        onSay?.(DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE);
        return;
      }
      const quote = item.quoteId ? quotesById.get(item.quoteId) : null;
      assignDocumentTabUrl(tab, calcCrewTaskDeskOfferHref(item, quote?.meta ?? ""));
    },
    [onSay, quotesById],
  );

  const renderRowActions = (id: string, status: OrganizationCalcCrewTaskListItem["status"]) =>
    calcCrewTaskDeskRowActions(status).map((def) => (
      <DealActionButton
        key={`${id}-${def.action}`}
        testId={`ch-task-row-action-${def.action}-${id}`}
        label={def.label}
        variant={def.primary ? "primary" : undefined}
        busy={busyId === id}
        onClick={() =>
          void runAction(
            id,
            def.action,
            def.action === "assign" ? undefined : undefined,
          )
        }
      />
    ));

  if (selected) {
    const item = selected;
    const tone = organizationCalcCrewTaskStatusTone(item.status);
    const pillClass =
      tone === "accent"
        ? `${styles.statusPill} ${styles.statusPillAccent}`
        : tone === "good"
          ? `${styles.statusPill} ${styles.statusPillGood}`
          : styles.statusPill;
    const dateLabel = formatIsoDateRu(item.createdAt) ?? item.createdAt;
    const primary = calcCrewTaskDeskPrimaryAction(item.status);

    return (
      <div className={detailStyles.detail} data-testid="cd-task-card">
        <Button
          type="button"
          variant="text"
          className={detailStyles.backBtn}
          data-testid="cd-task-detail-back"
          onClick={() => setSelectedId(null)}
        >
          ← К заданиям
        </Button>
        <section className="panel stack" data-testid="cd-task-detail-head">
          <div className={detailStyles.cardMeta}>
            <h2 data-testid="cd-task-detail-title">{item.title}</h2>
            <span className={pillClass} data-testid="cd-task-detail-status">
              {organizationCalcCrewTaskStatusLabel(item.status)}
            </span>
            <small data-testid="cd-task-detail-meta">
              {[
                calcCrewTaskExecutorDisplayName(item.executor),
                item.context,
                dateLabel,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
        </section>

        <section className="panel stack" data-testid="cd-works">
          <h3 className={styles.buyPosSectionTitle}>Работы</h3>
          <div className={`${styles.buyPosGrid} ${styles.buyPosGridPlain}`}>
            <div className={`${styles.buyPosHead} ${styles.taskWorksHead}`} aria-hidden="true">
              <span>Работа</span>
              <span>Объём</span>
              <span>Оплата за ед.</span>
              <span>Сумма</span>
            </div>
            {item.works.map((w) => (
              <div key={`${w.name}-${w.qty}`} className={styles.buyPosLine}>
                <div className={styles.buyPosName}>{w.name}</div>
                <div className={styles.buyPosMetrics}>
                  <span className={styles.buyPosMetric}>
                    <span className={styles.buyPosMetricLabel}>Объём</span>
                    {`${w.qty} ${w.unit}`}
                  </span>
                  <span className={styles.buyPosMetric}>
                    <span className={styles.buyPosMetricLabel}>Оплата за ед.</span>
                    {formatRub(w.price)}
                  </span>
                  <span className={styles.buyPosMetric}>
                    <span className={styles.buyPosMetricLabel}>Сумма</span>
                    {formatRub(Math.round(w.qty * w.price))}
                  </span>
                </div>
              </div>
            ))}
            <div className={styles.buyPosTotalRow} data-testid="cd-task-total">
              <span>Монтажникам итого</span>
              <span>{formatRub(item.total)}</span>
            </div>
          </div>
        </section>

        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {item.quoteId ? (
            <Button
              type="button"
              variant="secondary"
              data-testid="cd-task-calc"
              onClick={() => openCalc(item.quoteId!)}
            >
              Открыть расчёт
            </Button>
          ) : null}
          {item.token ? (
            <CopyButton
              value={calcCrewTaskPublicUrl(item.token)}
              label="Скопировать ссылку"
              variant="secondary"
              data-testid="cd-task-link"
            />
          ) : null}
          <Button
            type="button"
            variant="secondary"
            data-testid="cd-task-doc"
            onClick={() => openTaskDoc(item)}
          >
            Открыть задание
          </Button>
          {primary ? (
            <DealActionButton
              testId="cd-task-action-primary"
              label={primary.label}
              variant="primary"
              busy={busyId === item.id}
              onClick={() => void runAction(item.id, primary.action)}
            />
          ) : null}
          {calcCrewTaskDeskRowActions(item.status)
            .filter((a) => a.action !== primary?.action)
            .map((def) => (
              <DealActionButton
                key={def.action}
                testId={`cd-task-action-${def.action}`}
                label={def.label}
                busy={busyId === item.id}
                onClick={() => void runAction(item.id, def.action)}
              />
            ))}
        </div>

        <DoorCrewTaskAssignDialog
          open={assignTarget?.id === item.id}
          task={assignTarget}
          executorChips={executorChips}
          busy={busyId === item.id}
          onClose={() => setAssignTarget(null)}
          onSubmit={(who) => void runAction(item.id, "assign", who)}
        />
      </div>
    );
  }

  const newTaskUi = (
    <>
      <DoorCrewTasksNewButton onClick={() => setNewOpen(true)} />
      <DoorCrewTaskNewDialog
        open={newOpen}
        executorChips={executorChips}
        onClose={() => setNewOpen(false)}
        onCreated={() => void load()}
        onSay={onSay}
      />
      <DoorCrewTaskAssignDialog
        open={Boolean(assignTarget && !selectedId)}
        task={assignTarget}
        executorChips={executorChips}
        busy={assignTarget ? busyId === assignTarget.id : false}
        onClose={() => setAssignTarget(null)}
        onSubmit={(who) =>
          assignTarget ? void runAction(assignTarget.id, "assign", who) : undefined
        }
      />
    </>
  );

  if (listState === "loading") {
    return <p className="muted">Загрузка…</p>;
  }

  if (listState === "error") {
    return (
      <div className={styles.embed} data-testid="calc-tasks-embed">
        <div className={styles.bhead}>{newTaskUi}</div>
        <section className={styles.emptyPanel} data-testid="ch-t-load-error">
          <p>{CALC_CREW_TASKS_LIST_LOAD_ERROR}</p>
          <Button type="button" variant="secondary" data-testid="ch-t-retry" onClick={() => void load()}>
            Повторить
          </Button>
        </section>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className={styles.embed} data-testid="calc-tasks-embed">
        <section className={styles.emptyPanel} data-testid="ch-t-empty">
          <p>{CALC_CREW_TASKS_EMPTY_COPY}</p>
          {newTaskUi}
        </section>
      </div>
    );
  }

  return (
    <div className={styles.embed} data-testid="calc-tasks-embed">
      <div className={styles.bhead}>{newTaskUi}</div>
      <div className={styles.filters} data-testid="ch-t-filters-status">
        <button
          type="button"
          className={`${styles.chip}${statusFilter === "all" ? ` ${styles.chipOn}` : ""}`}
          data-testid="ch-t-filter-status-all"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
        >
          Все · {calcCrewTasksDeskStatusFilterCount(items, "all")}
        </button>
        {statusOptions.map((status) => (
          <button
            key={status}
            type="button"
            className={`${styles.chip}${statusFilter === status ? ` ${styles.chipOn}` : ""}`}
            data-testid={`ch-t-filter-status-${status}`}
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {organizationCalcCrewTaskStatusLabel(status)} ·{" "}
            {calcCrewTasksDeskStatusFilterCount(items, status)}
          </button>
        ))}
      </div>
      <DoorDeskListTools
        variant="tasks"
        query={searchQuery}
        period={period}
        onQueryChange={setSearchQuery}
        onPeriodChange={setPeriod}
      />
      <DoorDeskBulkBar
        bucket="active"
        selectedCount={selection.selectedCount}
        rowCount={rows.length}
        allSelected={selection.allSelected}
        canManageArchive={false}
        canDelete={false}
        busy={bulkPdf.busy || bulkTaskStatus.busy}
        onToggleAll={selection.toggleAll}
        onClear={selection.clearSelection}
        leadingActs={
          selection.selectedCount ? (
            <>
              <DoorDeskBulkTaskStateSelect
                disabled={bulkPdf.busy || bulkTaskStatus.busy}
                onPick={(action) => void bulkTaskStatus.applyState(action)}
              />
              <DoorDeskBulkCrewAssignSelect
                executors={executorChips}
                disabled={bulkPdf.busy || bulkTaskStatus.busy}
                onPick={(who) => void bulkTaskStatus.applyCrew(who)}
              />
              <DoorDeskBulkDownloadSelect
                pdfLabel="Задания в PDF"
                disabled={bulkPdf.busy || bulkTaskStatus.busy}
                onExcel={() => downloadDoorDeskTaskListExcel(selectedTaskRows, taskDateLabel)}
                onPdf={() => bulkPdf.runTasks(selectedTaskRows, quoteMetaByQuoteId)}
              />
            </>
          ) : null
        }
      />
      <section className={styles.listPanel} data-testid="ch-tasks">
        {rows.length === 0 ? (
          <p className="muted" style={{ padding: "16px 0" }}>
            Нет заданий с такими отборами.
          </p>
        ) : (
          rows.map((j) => {
            const dateLabel = taskDateLabel(j);
            const pickLabel = `${calcCrewTaskExecutorDisplayName(j.executor)} · ${j.title}`;
            return (
              <DoorDeskSelectableRow
                key={j.id}
                id={j.id}
                selected={selection.selectedInView.includes(j.id)}
                onToggle={selection.toggleOne}
                ariaLabel={`Выбрать: ${pickLabel}`}
              >
                <DoorCrewTaskDeskRow
                  item={j}
                  dateLabel={dateLabel}
                  onOpen={setSelectedId}
                  actions={renderRowActions(j.id, j.status)}
                />
              </DoorDeskSelectableRow>
            );
          })
        )}
      </section>
    </div>
  );
}