"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doorCalculatorQuoteOpenHref } from "@/lib/door-calculator/quote-open-href";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { RemcardApiError } from "@/lib/api-client";
import { postOrganizationDoorPurchasesBulk } from "@/lib/organization-door-desk-lifecycle/api";
import type { DoorDeskBucket } from "@/lib/organization-door-desk-lifecycle/types";
import {
  doorDeskBucketCount,
  doorDeskBucketEmptyMessage,
  doorDeskFilterByBucket,
  doorDeskOpenAllowed,
  doorDeskTrashRowHint,
} from "@/lib/organization-door-desk-lifecycle/logic";
import {
  fetchOrganizationDoorPurchases,
  postOrganizationDoorPurchaseStatus,
  postOrganizationDoorPurchasesMerge,
} from "@/lib/organization-door-purchases/api";
import {
  doorPurchaseMergeSuccessSay,
  doorPurchaseMergeValidationError,
} from "@/lib/organization-door-purchases/merge";
import {
  buildDoorPurchaseBuySeedByK,
  writeDoorPurchaseBuySeed,
} from "@/lib/organization-door-purchases/buy-seed";
import { DOOR_PURCHASES_LIST_LOAD_ERROR } from "@/lib/organization-door-purchases/copy";
import {
  doorPurchaseDeskRowActions,
} from "@/lib/organization-door-purchases/desk-actions";
import { fetchOrganizationDoorQuotes } from "@/lib/organization-door-quotes/api";
import {
  doorDeskListMatchesStaffFilter,
  doorDeskResponsibleOwnerFilterLabel,
  doorDeskStaffFilterOptionsFromItems,
  type DoorDeskStaffFilterValue,
} from "@/lib/organization-door-quotes/desk-responsible";
import { organizationDoorPurchasesResponsibleBulkApi } from "@/lib/organization-door-purchases/desk-responsible-api";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  doorPurchaseDeskListApplyToolsFilters,
  type DoorDeskListPeriod,
} from "@/lib/organization-door-purchases/desk-list-filters";
import {
  DOOR_PURCHASE_SELLER_FILTER_ALL,
  doorPurchasesDeskFilterItems,
  doorPurchasesDeskPresentStatuses,
  doorPurchasesDeskSellerFilterCount,
  doorPurchasesDeskSellerFilterKeys,
  doorPurchasesDeskSellerLabel,
  doorPurchasesDeskStatusFilterCount,
  doorPurchasesDeskItemsForSeller,
  sellerFilterTestId,
  type DoorPurchasesDeskStatusFilter,
} from "@/lib/organization-door-purchases/desk-logic";
import { organizationDoorPurchaseStatusLabel } from "@/lib/organization-door-purchases/status";
import type {
  OrganizationDoorPurchaseListItem,
  OrganizationDoorPurchaseStatusAction,
} from "@/lib/organization-door-purchases/types";
import { doorPurchaseDeskSellerOfferHref } from "@/lib/organization-door-purchases/desk-offer";
import {
  assignDocumentTabUrl,
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";
import { downloadDoorDeskPurchaseListExcel } from "@/lib/organization-door-desk-lifecycle/list-excel";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { useReportClientsSubview } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { DoorDeskBucketChips } from "./DoorDeskBucketChips";
import { DoorDeskBulkBar } from "./DoorDeskBulkBar";
import { DoorDeskBulkBarPurchasesMerge } from "./DoorDeskBulkBarPurchasesMerge";
import { DoorDeskBulkConfirmDialog } from "./DoorDeskBulkConfirmDialog";
import { DoorDeskBulkDownloadSelect } from "./DoorDeskBulkDownloadSelect";
import { DoorDeskBulkStateSelect } from "./DoorDeskBulkStateSelect";
import { useDoorDeskBulkPurchaseStatusApply } from "./useDoorDeskBulkStatusApply";
import { DoorDeskListTools } from "./DoorDeskListTools";
import { DoorDeskResponsibleBulkSelect } from "./DoorDeskResponsibleBulkSelect";
import { DoorDeskStaffFilterSelect } from "./DoorDeskStaffFilterSelect";
import { DoorDeskSelectableRow } from "./DoorDeskSelectableRow";
import { DoorDeskTrashHint } from "./DoorDeskTrashHint";
import { DealActionButton } from "./DoorQuoteDealRow";
import { DoorPurchaseDeskRow } from "./DoorPurchaseDeskRow";
import { useDoorDeskBulkSelection } from "./useDoorDeskBulkSelection";
import { useDoorDeskBulkPdf } from "./useDoorDeskBulkPdf";
import { DoorPurchaseNewRequestDialog } from "./DoorPurchaseNewRequestDialog";
import { DoorPurchasesNewRequestButton } from "./DoorQuotesDeskActions";
import styles from "./door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";
import { DoorPurchaseCardDialog } from "./DoorPurchaseCardDialog";

const EMPTY_COPY =
  "Здесь будут заявки поставщикам по расчётам дверей. Откройте вид «Закупка» в калькуляторе и отправьте продавцу ссылку на позиции.";

type Props = {
  reloadToken?: number;
  onSay?: (message: string) => void;
  onListChange?: (items: OrganizationDoorPurchaseListItem[]) => void;
};

function statusActionSay(action: OrganizationDoorPurchaseStatusAction): string {
  switch (action) {
    case "send":
      return "Заявка отправлена продавцу";
    case "paid":
      return "Заявка отмечена как оплаченная";
    case "received":
      return "Заявка отмечена как полученная";
    case "cancel":
      return "Заявка отменена";
    case "restore":
      return "Заявка восстановлена";
    default:
      return "Готово";
  }
}

export function ClientsDoorPurchasesWorkspace({ reloadToken = 0, onSay, onListChange }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const presentation = useCabinetPresentation();
  const ownerFilterLabel = doorDeskResponsibleOwnerFilterLabel(presentation?.proContext);
  const [statusFilter, setStatusFilter] = useState<DoorPurchasesDeskStatusFilter>("all");
  const [sellerFilter, setSellerFilter] = useState(DOOR_PURCHASE_SELLER_FILTER_ALL);
  const [bucket, setBucket] = useState<DoorDeskBucket>("active");
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorPurchaseListItem[]>([]);
  const [canDelete, setCanDelete] = useState(false);
  const [quotesById, setQuotesById] = useState<Map<string, OrganizationDoorQuoteListItem>>(
    () => new Map(),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newRequestOpen, setNewRequestOpen] = useState(false);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [period, setPeriod] = useState<DoorDeskListPeriod>("all");
  const [staffFilter, setStaffFilter] = useState<DoorDeskStaffFilterValue>("*");
  const [responsibleBusy, setResponsibleBusy] = useState(false);
  const [canManageOrders, setCanManageOrders] = useState(false);

  useReportClientsSubview("incoming", Boolean(selectedId));

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const [data, quotesRes] = await Promise.all([
        fetchOrganizationDoorPurchases(),
        fetchOrganizationDoorQuotes().catch(() => null),
      ]);
      setItems(data.items);
      setCanDelete(data.canDelete);
      if (quotesRes) {
        setQuotesById(new Map(quotesRes.items.map((q) => [q.id, q])));
        setCanManageOrders(quotesRes.canManageOrders);
      } else {
        setCanManageOrders(false);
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
    if (listState === "ready") onListChange?.(items);
  }, [items, listState, onListChange]);

  const activeItems = useMemo(() => doorDeskFilterByBucket(items, "active"), [items]);
  const bucketItems = useMemo(() => doorDeskFilterByBucket(items, bucket), [items, bucket]);

  const staffFilterOptions = useMemo(
    () => doorDeskStaffFilterOptionsFromItems(items, ownerFilterLabel),
    [items, ownerFilterLabel],
  );

  const sellerKeys = useMemo(() => doorPurchasesDeskSellerFilterKeys(activeItems), [activeItems]);

  const itemsForSeller = useMemo(
    () => doorPurchasesDeskItemsForSeller(bucketItems, sellerFilter),
    [bucketItems, sellerFilter],
  );

  const statusOptions = useMemo(
    () => doorPurchasesDeskPresentStatuses(itemsForSeller),
    [itemsForSeller],
  );

  useEffect(() => {
    if (statusFilter !== "all" && !statusOptions.includes(statusFilter)) {
      setStatusFilter("all");
    }
  }, [statusFilter, statusOptions]);

  const rowsByChips = useMemo(
    () => doorPurchasesDeskFilterItems(bucketItems, statusFilter, sellerFilter),
    [bucketItems, statusFilter, sellerFilter],
  );

  const rows = useMemo(() => {
    let list = doorPurchaseDeskListApplyToolsFilters(rowsByChips, {
      query: searchQuery,
      period,
      quotesById,
    });
    if (staffFilter !== "*") {
      list = list.filter((j) => doorDeskListMatchesStaffFilter(j, staffFilter));
    }
    return list;
  }, [rowsByChips, searchQuery, period, quotesById, staffFilter]);

  const rowIds = useMemo(() => rows.map((r) => r.id), [rows]);

  const patchItem = useCallback((next: OrganizationDoorPurchaseListItem) => {
    setItems((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  }, []);

  const bulk = useDoorDeskBulkSelection({
    tab: "buys",
    bucket,
    rowIds,
    canManageArchive: true,
    canDelete,
    onReload: load,
    onSay,
    runBulk: (action, ids) => postOrganizationDoorPurchasesBulk({ action, ids }),
  });

  const bulkStatus = useDoorDeskBulkPurchaseStatusApply({
    selectedIds: bulk.selectedInView,
    items,
    postStatus: postOrganizationDoorPurchaseStatus,
    onPatch: patchItem,
    onSay,
    onClearSelection: bulk.clearSelection,
    externalBusy: bulk.busy,
  });

  const selectedPurchaseRows = useMemo(
    () => rows.filter((r) => bulk.selectedInView.includes(r.id)),
    [rows, bulk.selectedInView],
  );

  const bulkPdf = useDoorDeskBulkPdf(onSay);

  const purchaseDateLabel = useCallback(
    (item: OrganizationDoorPurchaseListItem) =>
      formatIsoDateRu(item.date.slice(0, 10)) ?? item.date.slice(0, 10),
    [],
  );

  const runPurchasesMerge = useCallback(async () => {
    const selected = rows.filter((row) => bulk.selectedInView.includes(row.id));
    const validationError = doorPurchaseMergeValidationError(selected);
    if (validationError) {
      onSay?.(validationError);
      return;
    }
    setMergeBusy(true);
    try {
      await postOrganizationDoorPurchasesMerge({ ids: selected.map((row) => row.id) });
      onSay?.(doorPurchaseMergeSuccessSay(selected.length));
      bulk.clearSelection();
      await load();
    } catch (caught) {
      onSay?.(
        caught instanceof RemcardApiError ? caught.message : "Не удалось объединить заявки",
      );
    } finally {
      setMergeBusy(false);
    }
  }, [rows, bulk, load, onSay]);

  const selected = useMemo(
    () => (selectedId ? items.find((x) => x.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const runAction = useCallback(
    async (id: string, action: OrganizationDoorPurchaseStatusAction) => {
      setBusyId(id);
      try {
        const res = await postOrganizationDoorPurchaseStatus(id, action);
        patchItem(res.item);
        onSay?.(statusActionSay(action));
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
    [onSay, patchItem],
  );

  const openCalcBuy = useCallback(
    (item: OrganizationDoorPurchaseListItem) => {
      if (!item.quoteId) return;
      const byK = buildDoorPurchaseBuySeedByK(item.lines, item.answer);
      writeDoorPurchaseBuySeed(item.quoteId, byK);
      const from = pathname === "/doors-calculator" ? ("buys" as const) : undefined;
      router.push(doorCalculatorQuoteOpenHref(item.quoteId, { from, view: "buy" }));
    },
    [router, pathname],
  );

  const openPurchaseDoc = useCallback(
    (item: OrganizationDoorPurchaseListItem) => {
      const tab = openBlankDocumentTab();
      if (!tab) {
        onSay?.(DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE);
        return;
      }
      assignDocumentTabUrl(tab, doorPurchaseDeskSellerOfferHref(item));
    },
    [onSay],
  );

  const renderRowActions = (id: string, status: OrganizationDoorPurchaseListItem["status"]) =>
    doorPurchaseDeskRowActions(status).map((def) => (
      <DealActionButton
        key={`${id}-${def.action}`}
        testId={`ch-b-row-action-${def.action}-${id}`}
        label={def.label}
        variant={def.primary ? "primary" : undefined}
        busy={busyId === id}
        onClick={() => void runAction(id, def.action)}
      />
    ));

  const purchaseCardDialog = (
    <DoorPurchaseCardDialog
      open={Boolean(selected)}
      item={selected}
      quotesById={quotesById}
      busyId={busyId}
      onClose={() => setSelectedId(null)}
      onAction={(id, action) => void runAction(id, action)}
      onOpenCalc={openCalcBuy}
      onOpenDoc={openPurchaseDoc}
    />
  );

  if (listState === "loading") {
    return (
      <>
        <p className="muted">Загрузка…</p>
        {purchaseCardDialog}
      </>
    );
  }

  const newRequestUi = (
    <>
      <DoorPurchasesNewRequestButton onClick={() => setNewRequestOpen(true)} />
      <DoorPurchaseNewRequestDialog
        open={newRequestOpen}
        onClose={() => setNewRequestOpen(false)}
        onCreated={() => void load()}
        onSay={onSay}
      />
    </>
  );

  if (listState === "error") {
    return (
      <div className={styles.embed} data-testid="calc-buys-embed">
        <div className={styles.bhead}>
          {newRequestUi}
        </div>
        <section className={styles.emptyPanel} data-testid="ch-b-load-error">
          <p>{DOOR_PURCHASES_LIST_LOAD_ERROR}</p>
          <Button type="button" variant="secondary" data-testid="ch-b-retry" onClick={() => void load()}>
            Повторить
          </Button>
        </section>
        {purchaseCardDialog}
      </div>
    );
  }

  if (!items.length) {
    return (
      <>
        <div className={styles.embed} data-testid="calc-buys-embed">
          <section className={styles.emptyPanel} data-testid="ch-b-empty">
            <p>{EMPTY_COPY}</p>
            {newRequestUi}
          </section>
        </div>
        {purchaseCardDialog}
      </>
    );
  }

  return (
    <div className={styles.embed} data-testid="calc-buys-embed">
      <div className={styles.bhead}>
        {newRequestUi}
      </div>
      {bucket === "active" ? (
        <>
          <div className={styles.filters} data-testid="ch-b-filters-seller">
            <button
              type="button"
              className={`${styles.chip}${sellerFilter === DOOR_PURCHASE_SELLER_FILTER_ALL ? ` ${styles.chipOn}` : ""}`}
              data-testid="ch-b-filter-seller-all"
              aria-pressed={sellerFilter === DOOR_PURCHASE_SELLER_FILTER_ALL}
              onClick={() => setSellerFilter(DOOR_PURCHASE_SELLER_FILTER_ALL)}
            >
              {doorPurchasesDeskSellerLabel(DOOR_PURCHASE_SELLER_FILTER_ALL)} ·{" "}
              {doorPurchasesDeskSellerFilterCount(activeItems, DOOR_PURCHASE_SELLER_FILTER_ALL)}
            </button>
            {sellerKeys.map((key) => (
              <button
                key={key}
                type="button"
                className={`${styles.chip}${sellerFilter === key ? ` ${styles.chipOn}` : ""}`}
                data-testid={sellerFilterTestId(key)}
                aria-pressed={sellerFilter === key}
                onClick={() => setSellerFilter(key)}
              >
                {doorPurchasesDeskSellerLabel(key)} ·{" "}
                {doorPurchasesDeskSellerFilterCount(activeItems, key)}
              </button>
            ))}
          </div>
          <div className={styles.filters} data-testid="ch-b-filters-status">
            <button
              type="button"
              className={`${styles.chip}${statusFilter === "all" ? ` ${styles.chipOn}` : ""}`}
              data-testid="ch-b-filter-status-all"
              aria-pressed={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
            >
              Все · {doorPurchasesDeskStatusFilterCount(activeItems, "all", sellerFilter)}
            </button>
            {statusOptions.map((status) => (
              <button
                key={status}
                type="button"
                className={`${styles.chip}${statusFilter === status ? ` ${styles.chipOn}` : ""}`}
                data-testid={`ch-b-filter-status-${status}`}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              >
                {organizationDoorPurchaseStatusLabel(status)} ·{" "}
                {doorPurchasesDeskStatusFilterCount(activeItems, status, sellerFilter)}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <div className={`${styles.filters} ${styles.filtersWithBuckets}`} data-testid="ch-b-statuses">
        <DoorDeskBucketChips
          bucket={bucket}
          archiveCount={doorDeskBucketCount(items, "arch")}
          trashCount={doorDeskBucketCount(items, "trash")}
          onBucketChange={(next) => {
            setBucket(next);
            bulk.clearSelection();
          }}
        />
      </div>
      <DoorDeskListTools
        variant="buys"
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
        onQueryChange={(value) => {
          setSearchQuery(value);
          bulk.clearSelection();
        }}
        onPeriodChange={(value) => {
          setPeriod(value);
          bulk.clearSelection();
        }}
      />
      {bucket === "trash" ? <DoorDeskTrashHint /> : null}
      <DoorDeskBulkBar
        bucket={bucket}
        selectedCount={bulk.selectedCount}
        rowCount={rows.length}
        allSelected={bulk.allSelected}
        canManageArchive={bulk.canManageArchive}
        canDelete={bulk.canDelete}
        busy={bulk.busy || bulkStatus.busy || mergeBusy || responsibleBusy}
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
              {bucket === "active" ? (
                <DoorDeskBulkStateSelect
                  tab="buys"
                  disabled={bulk.busy || bulkStatus.busy || responsibleBusy}
                  onPick={(action) => void bulkStatus.apply(action)}
                />
              ) : null}
              {canManageOrders && bucket === "active" ? (
                <DoorDeskResponsibleBulkSelect
                  api={organizationDoorPurchasesResponsibleBulkApi}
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
                  pdfLabel="Заявки в PDF"
                  disabled={bulk.busy || bulkStatus.busy || responsibleBusy || bulkPdf.busy}
                  onExcel={() =>
                    downloadDoorDeskPurchaseListExcel(
                      selectedPurchaseRows,
                      quotesById,
                      purchaseDateLabel,
                    )
                  }
                  onPdf={() => void bulkPdf.runPurchases(selectedPurchaseRows)}
                />
              ) : null}
            </>
          ) : null
          }
          extraActs={
          <DoorDeskBulkBarPurchasesMerge
            bucket={bucket}
            selectedCount={bulk.selectedCount}
            busy={bulk.busy || bulkStatus.busy || mergeBusy || responsibleBusy}
            onMerge={() => void runPurchasesMerge()}
          />
        }
      />
      <section className={styles.listPanel} data-testid="ch-b-list">
        {rows.length === 0 ? (
          <p className="muted" style={{ padding: "16px 0" }} data-testid="cd-empty">
            {bucket === "active" ? "Нет заявок с такими отборами." : doorDeskBucketEmptyMessage(bucket)}
          </p>
        ) : (
          rows.map((j) => {
            const sellerTitle = j.seller || "Продавец не указан";
            const openAllowed = doorDeskOpenAllowed(bucket);
            return (
              <DoorDeskSelectableRow
                key={j.id}
                id={j.id}
                selected={bulk.selectedInView.includes(j.id)}
                onToggle={bulk.toggleOne}
                ariaLabel={`Выбрать: ${sellerTitle}`}
              >
                <DoorPurchaseDeskRow
                  item={j}
                  dateLabel={formatIsoDateRu(j.date) ?? j.date}
                  quotesById={quotesById}
                  onOpen={setSelectedId}
                  openDisabled={!openAllowed}
                  subtitleExtra={bucket === "trash" ? doorDeskTrashRowHint(j) : null}
                  actions={bucket === "active" ? renderRowActions(j.id, j.status) : null}
                />
              </DoorDeskSelectableRow>
            );
          })
        )}
      </section>
      <DoorDeskBulkConfirmDialog
        open={bulk.confirm != null}
        kind={bulk.confirm ?? "trash"}
        tab="buys"
        count={bulk.selectedCount}
        busy={bulk.busy}
        onClose={() => bulk.setConfirm(null)}
        onConfirm={() => void bulk.run(bulk.confirm === "purge" ? "purge" : "trash")}
      />
      {purchaseCardDialog}
    </div>
  );
}