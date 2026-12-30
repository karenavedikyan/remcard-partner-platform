"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doorCalculatorQuoteOpenHref } from "@/lib/door-calculator/quote-open-href";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { RemcardApiError } from "@/lib/api-client";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";
import { postOrganizationDoorQuotesBulk } from "@/lib/organization-door-desk-lifecycle/api";
import type { DoorDeskBucket } from "@/lib/organization-door-desk-lifecycle/types";
import {
  doorDeskBucketCount,
  doorDeskBucketEmptyMessage,
  doorDeskFilterByBucket,
  doorDeskOpenAllowed,
  doorDeskTrashRowHint,
} from "@/lib/organization-door-desk-lifecycle/logic";
import {
  fetchOrganizationDoorQuotes,
  fetchOrganizationDoorQuotesMine,
  postOrganizationDoorQuoteStatus,
} from "@/lib/organization-door-quotes/api";
import { DOOR_QUOTES_LIST_LOAD_ERROR } from "@/lib/organization-door-quotes/copy";
import {
  doorQuoteDeskListApplyToolsFilters,
  type DoorDeskListPeriod,
} from "@/lib/organization-door-quotes/desk-list-filters";
import {
  doorDeskListMatchesStaffFilter,
  doorDeskResponsibleOwnerFilterLabel,
  doorDeskStaffFilterOptionsFromItems,
  type DoorDeskStaffFilterValue,
} from "@/lib/organization-door-quotes/desk-responsible";
import {
  doorDeskListMatchesDocFilter,
  type DoorDeskDocFilterValue,
} from "@/lib/organization-door-quotes/desk-doc-filter";
import {
  doorQuotesDeskFilterCount,
  doorQuotesDeskFilterItems,
  type DoorQuotesDeskFilter,
} from "@/lib/organization-door-quotes/desk-logic";
import { doorMineJournalDraftCount } from "@/lib/organization-door-quotes/mine-journal-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { downloadDoorDeskDealListExcel } from "@/lib/organization-door-desk-lifecycle/list-excel";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { DoorDeskBucketChips } from "./DoorDeskBucketChips";
import { DoorDeskBulkBar } from "./DoorDeskBulkBar";
import { DoorDeskBulkBarDealsSellerRequest } from "./DoorDeskBulkBarDealsSellerRequest";
import {
  DOOR_PURCHASE_BULK_SELLER_DIALOG_TITLE,
  type DoorPurchaseNewRequestEntry,
} from "./door-purchase-new-request-entry";
import { DoorPurchaseNewRequestDialog } from "./DoorPurchaseNewRequestDialog";
import { DoorDeskBulkConfirmDialog } from "./DoorDeskBulkConfirmDialog";
import { DoorDeskBulkDownloadSelect } from "./DoorDeskBulkDownloadSelect";
import { DoorDeskBulkStateSelect } from "./DoorDeskBulkStateSelect";
import { useDoorDeskBulkQuoteStatusApply } from "./useDoorDeskBulkStatusApply";
import { DoorDeskListTools } from "./DoorDeskListTools";
import { organizationDoorQuotesResponsibleBulkApi } from "@/lib/organization-door-quotes/desk-responsible-api";
import { DoorDeskResponsibleBulkSelect } from "./DoorDeskResponsibleBulkSelect";
import { DoorDeskDocFilterSelect } from "./DoorDeskDocFilterSelect";
import { DoorDeskStaffFilterSelect } from "./DoorDeskStaffFilterSelect";
import { DoorDeskSelectableRow } from "./DoorDeskSelectableRow";
import { DoorDeskTrashHint } from "./DoorDeskTrashHint";
import { DoorQuotesDraftsRow, DoorQuotesNewCalcButton } from "./DoorQuotesDeskActions";
import { DealActionButton, DoorQuoteDealRow } from "./DoorQuoteDealRow";
import { useDoorDeskBulkSelection } from "./useDoorDeskBulkSelection";
import { useDoorDeskBulkPdf } from "./useDoorDeskBulkPdf";
import styles from "./door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Здесь будут расчёты для клиентов, которые ещё думают. Посчитайте в калькуляторе и нажмите «В просчёты». Когда клиент согласится, просчёт станет заказом одной кнопкой.";

type Props = {
  reloadToken: number;
  doorPurchasesBulkBuyEnabled?: boolean;
  onCanManageOrders?: (value: boolean) => void;
  onSay?: (message: string) => void;
  onOrderCreated?: (item: OrganizationDoorQuoteListItem) => void;
  onPurchasesChanged?: () => void;
  onListChange?: (items: OrganizationDoorQuoteListItem[]) => void;
};

export function ClientsDoorQuotesWorkspace({
  reloadToken,
  doorPurchasesBulkBuyEnabled = false,
  onCanManageOrders,
  onSay,
  onOrderCreated,
  onPurchasesChanged,
  onListChange,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const presentation = useCabinetPresentation();
  const doorCalculatorVisible = presentation ? doorCalculatorFeatureVisible(presentation) : false;
  const ownerFilterLabel = doorDeskResponsibleOwnerFilterLabel(presentation?.proContext);
  const [filter, setFilter] = useState<DoorQuotesDeskFilter>("open");
  const [bucket, setBucket] = useState<DoorDeskBucket>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [period, setPeriod] = useState<DoorDeskListPeriod>("all");
  const [staffFilter, setStaffFilter] = useState<DoorDeskStaffFilterValue>("*");
  const [docFilter, setDocFilter] = useState<DoorDeskDocFilterValue>("");
  const [responsibleBusy, setResponsibleBusy] = useState(false);
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorQuoteListItem[]>([]);
  const [draftCount, setDraftCount] = useState(0);
  const [canManageOrders, setCanManageOrders] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sellerRequestOpen, setSellerRequestOpen] = useState(false);
  const [sellerRequestEntry, setSellerRequestEntry] = useState<DoorPurchaseNewRequestEntry>(null);

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const data = await fetchOrganizationDoorQuotes();
      setItems(data.items);
      setCanManageOrders(data.canManageOrders);
      setCanDelete(data.canDelete);
      onCanManageOrders?.(data.canManageOrders);
      let nextDraftCount = 0;
      if (doorCalculatorVisible) {
        try {
          const mine = await fetchOrganizationDoorQuotesMine();
          nextDraftCount = doorMineJournalDraftCount(mine.items);
        } catch {
          nextDraftCount = 0;
        }
      }
      setDraftCount(nextDraftCount);
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, [doorCalculatorVisible, onCanManageOrders]);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  useEffect(() => {
    if (listState === "ready") onListChange?.(items);
  }, [items, listState, onListChange]);

  const deskAll = useMemo(
    () => items.filter((j) => ["quote", "client", "lost"].includes(j.status)),
    [items],
  );

  const activeDeskAll = useMemo(
    () => doorDeskFilterByBucket(deskAll, "active"),
    [deskAll],
  );

  const staffFilterOptions = useMemo(
    () => doorDeskStaffFilterOptionsFromItems(deskAll, ownerFilterLabel),
    [deskAll, ownerFilterLabel],
  );

  const rows = useMemo(() => {
    const inBucket = doorDeskFilterByBucket(deskAll, bucket);
    const byChip =
      bucket === "active" ? doorQuotesDeskFilterItems(inBucket, filter) : inBucket;
    let list = doorQuoteDeskListApplyToolsFilters(byChip, { query: searchQuery, period });
    if (staffFilter !== "*") {
      list = list.filter((j) => doorDeskListMatchesStaffFilter(j, staffFilter));
    }
    if (docFilter) {
      list = list.filter((j) => doorDeskListMatchesDocFilter(j, docFilter));
    }
    return list;
  }, [deskAll, bucket, filter, searchQuery, period, staffFilter, docFilter]);

  const rowIds = useMemo(() => rows.map((r) => r.id), [rows]);

  const bulk = useDoorDeskBulkSelection({
    tab: "quotes",
    bucket,
    rowIds,
    canManageArchive: canManageOrders,
    canDelete,
    onReload: load,
    onSay,
    runBulk: (action, ids) => postOrganizationDoorQuotesBulk({ action, ids }),
  });

  const patchQuote = useCallback((next: OrganizationDoorQuoteListItem) => {
    setItems((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  }, []);

  const bulkStatus = useDoorDeskBulkQuoteStatusApply({
    selectedIds: bulk.selectedInView,
    items,
    canManageOrders,
    postStatus: postOrganizationDoorQuoteStatus,
    onPatch: patchQuote,
    onSay,
    onClearSelection: bulk.clearSelection,
    externalBusy: bulk.busy,
  });

  const selectedQuoteRows = useMemo(
    () => rows.filter((r) => bulk.selectedInView.includes(r.id)),
    [rows, bulk.selectedInView],
  );

  const bulkPdf = useDoorDeskBulkPdf(onSay);

  const quoteDateLabel = useCallback(
    (item: OrganizationDoorQuoteListItem) =>
      formatIsoDateRu(item.createdAt.slice(0, 10)) ?? item.createdAt.slice(0, 10),
    [],
  );

  const openCalc = useCallback(
    (id: string) => {
      const from = pathname === "/doors-calculator" ? ("quotes" as const) : undefined;
      router.push(doorCalculatorQuoteOpenHref(id, { from }));
    },
    [router, pathname],
  );

  const openBulkSellerRequest = useCallback(() => {
    setSellerRequestEntry({
      kind: "fromQuotes",
      quoteIds: [...bulk.selectedInView],
      dialogTitle: DOOR_PURCHASE_BULK_SELLER_DIALOG_TITLE,
    });
    setSellerRequestOpen(true);
  }, [bulk.selectedInView]);

  const runAction = useCallback(
    async (id: string, action: "order" | "lost" | "back") => {
      setBusyId(id);
      try {
        const res = await postOrganizationDoorQuoteStatus(id, action);
        const next = res.item;
        setItems((prev) => prev.map((x) => (x.id === id ? next : x)));
        if (action === "order" && next.orderNo != null) {
          onSay?.(`Заказ № ${next.orderNo} создан: ${next.client}`);
          onOrderCreated?.(next);
        } else if (action === "lost") {
          onSay?.("Просчёт отмечен как отказ");
        } else if (action === "back") {
          onSay?.("Просчёт возвращён в работу");
        }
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
    [onOrderCreated, onSay],
  );

  const setDeskFilter = useCallback((next: DoorQuotesDeskFilter) => {
    setFilter(next);
    setBucket("active");
    bulk.clearSelection();
  }, [bulk]);

  const setDeskBucket = useCallback((next: DoorDeskBucket) => {
    setBucket(next);
    bulk.clearSelection();
  }, [bulk]);

  const newCalcButton = doorCalculatorVisible ? <DoorQuotesNewCalcButton /> : null;
  const draftsRow =
    doorCalculatorVisible && draftCount > 0 && bucket === "active" ? (
      <DoorQuotesDraftsRow count={draftCount} />
    ) : null;

  if (listState === "loading") {
    return <p className="muted">Загрузка…</p>;
  }

  if (listState === "error") {
    return (
      <div className={styles.embed} data-testid="calc-quotes-embed">
        <section className={styles.emptyPanel} data-testid="ch-q-load-error">
          <p>{DOOR_QUOTES_LIST_LOAD_ERROR}</p>
          <Button type="button" variant="secondary" data-testid="ch-q-retry" onClick={() => void load()}>
            Повторить
          </Button>
        </section>
      </div>
    );
  }

  if (!deskAll.length) {
    return (
      <div className={styles.embed} data-testid="calc-quotes-embed">
        {draftsRow}
        <section className={styles.emptyPanel} data-testid="ch-q-empty">
          <p>{EMPTY_COPY}</p>
          {newCalcButton}
        </section>
      </div>
    );
  }

  const chip = (id: DoorQuotesDeskFilter, label: string) => (
    <button
      key={id}
      type="button"
      className={`${styles.chip}${filter === id ? ` ${styles.chipOn}` : ""}`}
      data-testid={`ch-q-filter-${id}`}
      aria-pressed={filter === id}
      onClick={() => setDeskFilter(id)}
    >
      {label} · {doorQuotesDeskFilterCount(activeDeskAll, id)}
    </button>
  );

  const openAllowed = doorDeskOpenAllowed(bucket);
  const showRowActions = bucket === "active";

  return (
    <div className={styles.embed} data-testid="calc-quotes-embed">
      <div className={styles.qhead}>
        <div className={`${styles.filters} ${styles.filtersWithBuckets}`} data-testid="cd-states">
          {bucket === "active" ? (
            <>
              {chip("open", "Открытые")}
              {chip("lost", "Отказ")}
              {chip("all", "Все")}
            </>
          ) : null}
          <DoorDeskBucketChips
            bucket={bucket}
            archiveCount={doorDeskBucketCount(deskAll, "arch")}
            trashCount={doorDeskBucketCount(deskAll, "trash")}
            onBucketChange={setDeskBucket}
          />
        </div>
        {newCalcButton}
      </div>
      <DoorDeskListTools
        variant="quotes"
        query={searchQuery}
        period={period}
        staffFilter={
          <DoorDeskStaffFilterSelect
            value={staffFilter}
            options={staffFilterOptions}
            onChange={(value) => {
              setStaffFilter(value);
              bulk.clearSelection();
            }}
          />
        }
        docFilter={
          <DoorDeskDocFilterSelect
            value={docFilter}
            onChange={(value) => {
              setDocFilter(value);
              bulk.clearSelection();
            }}
          />
        }
        onQueryChange={(value) => {
          setSearchQuery(value);
          bulk.clearSelection();
        }}
        onPeriodChange={(value) => {
          setPeriod(value);
          bulk.clearSelection();
        }}
      />
      {draftsRow}
      {bucket === "trash" ? <DoorDeskTrashHint /> : null}
      <DoorDeskBulkBar
        bucket={bucket}
        selectedCount={bulk.selectedCount}
        rowCount={rows.length}
        allSelected={bulk.allSelected}
        canManageArchive={bulk.canManageArchive}
        canDelete={bulk.canDelete}
        busy={bulk.busy || bulkStatus.busy || responsibleBusy || bulkPdf.busy}
        onToggleAll={bulk.toggleAll}
        onClear={bulk.clearSelection}
        onArchive={() => void bulk.run("archive")}
        onUnarchive={() => void bulk.run("unarchive")}
        onTrash={() => bulk.setConfirm("trash")}
        onRestore={() => void bulk.run("restore")}
        onPurge={() => bulk.setConfirm("purge")}
        leadingActs={
          bulk.selectedCount ? (
            <>
              {bucket === "active" && canManageOrders ? (
                <DoorDeskBulkStateSelect
                  tab="quotes"
                  disabled={bulk.busy || bulkStatus.busy || responsibleBusy}
                  onPick={(action) => void bulkStatus.apply(action)}
                />
              ) : null}
              {canManageOrders && bucket === "active" ? (
                <DoorDeskResponsibleBulkSelect
                  api={organizationDoorQuotesResponsibleBulkApi}
                  selectedIds={bulk.selectedInView}
                  ownerLabel={ownerFilterLabel}
                  busy={bulk.busy || bulkStatus.busy || responsibleBusy || bulkPdf.busy}
                  onBusyChange={setResponsibleBusy}
                  onDone={(message) => onSay?.(message)}
                  onReload={load}
                />
              ) : null}
              {bucket !== "trash" ? (
                <DoorDeskBulkDownloadSelect
                  pdfLabel="КП в PDF"
                  disabled={bulk.busy || bulkStatus.busy || responsibleBusy || bulkPdf.busy}
                  onExcel={() =>
                    downloadDoorDeskDealListExcel("quotes", selectedQuoteRows, quoteDateLabel)
                  }
                  onPdf={() => void bulkPdf.runQuotes(selectedQuoteRows)}
                />
              ) : null}
            </>
          ) : null
          }
          extraActs={
          <DoorDeskBulkBarDealsSellerRequest
            bucket={bucket}
            selectedCount={bulk.selectedCount}
            enabled={doorPurchasesBulkBuyEnabled}
            busy={bulk.busy || bulkStatus.busy || responsibleBusy || bulkPdf.busy}
            onOpen={openBulkSellerRequest}
          />
        }
      />
      {rows.length ? (
        <section className={styles.listPanel} data-testid="ch-quotes">
          {rows.map((j) => {
            const dateLabel = formatIsoDateRu(j.createdAt.slice(0, 10)) ?? j.createdAt.slice(0, 10);
            const who = j.client || j.phone || "Клиент не указан";
            return (
              <DoorDeskSelectableRow
                key={j.id}
                id={j.id}
                selected={bulk.selectedInView.includes(j.id)}
                onToggle={bulk.toggleOne}
                ariaLabel={`Выбрать: ${who}`}
              >
                <DoorQuoteDealRow
                  item={j}
                  dateLabel={dateLabel}
                  onOpen={openCalc}
                  openDisabled={!openAllowed}
                  subtitleExtra={bucket === "trash" ? doorDeskTrashRowHint(j) : null}
                  actions={
                    showRowActions ? (
                      j.status === "lost" ? (
                        <DealActionButton
                          testId={`ch-q-back-${j.id}`}
                          label="Вернуть"
                          onClick={() => void runAction(j.id, "back")}
                          busy={busyId === j.id}
                        />
                      ) : (
                        <>
                          {canManageOrders ? (
                            <DealActionButton
                              testId={`ch-q-order-${j.id}`}
                              label="В заказ"
                              variant="primary"
                              onClick={() => void runAction(j.id, "order")}
                              busy={busyId === j.id}
                            />
                          ) : null}
                          <DealActionButton
                            testId={`ch-q-lost-${j.id}`}
                            label="Отказ"
                            onClick={() => void runAction(j.id, "lost")}
                            busy={busyId === j.id}
                          />
                        </>
                      )
                    ) : null
                  }
                />
              </DoorDeskSelectableRow>
            );
          })}
        </section>
      ) : (
        <section className={styles.emptyPanel} data-testid="cd-empty">
          <p>{doorDeskBucketEmptyMessage(bucket)}</p>
        </section>
      )}
      <DoorDeskBulkConfirmDialog
        open={bulk.confirm != null}
        kind={bulk.confirm ?? "trash"}
        tab="quotes"
        count={bulk.selectedCount}
        busy={bulk.busy}
        linkedHint
        onClose={() => bulk.setConfirm(null)}
        onConfirm={() => void bulk.run(bulk.confirm === "purge" ? "purge" : "trash")}
      />
      <DoorPurchaseNewRequestDialog
        open={sellerRequestOpen}
        entry={sellerRequestEntry}
        onClose={() => {
          setSellerRequestOpen(false);
          setSellerRequestEntry(null);
        }}
        onSay={onSay}
        onCreated={() => {
          bulk.clearSelection();
          onPurchasesChanged?.();
        }}
      />
    </div>
  );
}