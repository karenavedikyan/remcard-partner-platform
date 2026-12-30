"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doorCalculatorQuoteOpenHref } from "@/lib/door-calculator/quote-open-href";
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
  doorPurchaseDeskPrimaryAction,
  doorPurchaseDeskRowActions,
  doorPurchaseDeskShowCopyLink,
  doorPurchaseDeskStatusHint,
} from "@/lib/organization-door-purchases/desk-actions";
import { fetchOrganizationDoorQuotes } from "@/lib/organization-door-quotes/api";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  doorPurchaseDeskListApplyToolsFilters,
  type DoorDeskListPeriod,
} from "@/lib/organization-door-purchases/desk-list-filters";
import {
  DOOR_PURCHASE_SELLER_FILTER_ALL,
  doorPurchaseDeskCardHeadMeta,
  doorPurchaseDeskCardHeadTitle,
  doorPurchaseDeskLinePartsLabel,
  doorPurchaseDeskShowLineParts,
  doorPurchaseLineUnitSum,
  doorPurchaseUnavailableCount,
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
import {
  organizationDoorPurchaseAvailabilityLabel,
  organizationDoorPurchaseStatusLabel,
  organizationDoorPurchaseStatusTone,
} from "@/lib/organization-door-purchases/status";
import type {
  OrganizationDoorPurchaseListItem,
  OrganizationDoorPurchaseStatusAction,
} from "@/lib/organization-door-purchases/types";
import { doorPurchaseDeskSellerOfferHref } from "@/lib/organization-door-purchases/desk-offer";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import {
  assignDocumentTabUrl,
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";
import { downloadDoorDeskPurchaseListExcel } from "@/lib/organization-door-desk-lifecycle/list-excel";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { useReportClientsSubview } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { DoorDeskBucketChips } from "./DoorDeskBucketChips";
import { DoorDeskBulkBar } from "./DoorDeskBulkBar";
import { DoorDeskBulkBarPurchasesMerge } from "./DoorDeskBulkBarPurchasesMerge";
import { DoorDeskBulkConfirmDialog } from "./DoorDeskBulkConfirmDialog";
import { DoorDeskBulkDownloadSelect } from "./DoorDeskBulkDownloadSelect";
import { DoorDeskBulkStateSelect } from "./DoorDeskBulkStateSelect";
import { useDoorDeskBulkPurchaseStatusApply } from "./useDoorDeskBulkStatusApply";
import { DoorDeskListTools } from "./DoorDeskListTools";
import { DoorDeskSelectableRow } from "./DoorDeskSelectableRow";
import { DoorDeskTrashHint } from "./DoorDeskTrashHint";
import { DealActionButton } from "./DoorQuoteDealRow";
import { DoorPurchaseDeskRow } from "./DoorPurchaseDeskRow";
import { useDoorDeskBulkSelection } from "./useDoorDeskBulkSelection";
import { useDoorDeskBulkPdf } from "./useDoorDeskBulkPdf";
import { DoorPurchaseNewRequestDialog } from "./DoorPurchaseNewRequestDialog";
import { DoorPurchasesNewRequestButton } from "./DoorQuotesDeskActions";
import styles from "./door-quotes-desk.module.css";
import detailStyles from "@/components/clients/material-requests/store-material-requests.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Здесь будут заявки поставщикам по расчётам дверей. Откройте вид «Закупка» в калькуляторе и отправьте продавцу ссылку на позиции.";

type Props = {
  reloadToken?: number;
  onSay?: (message: string) => void;
  onListChange?: (items: OrganizationDoorPurchaseListItem[]) => void;
};

function invoiceShortLabel(at: string): string | null {
  const full = formatIsoDateRu(at);
  if (!full) return null;
  const parts = full.split(".");
  if (parts.length < 2) return null;
  return `${parts[0]}.${parts[1]}`;
}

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

  const rows = useMemo(
    () => doorPurchaseDeskListApplyToolsFilters(rowsByChips, { query: searchQuery, period, quotesById }),
    [rowsByChips, searchQuery, period, quotesById],
  );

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

  if (selected) {
    const item = selected;
    const tone = organizationDoorPurchaseStatusTone(item.status);
    const pillClass =
      tone === "accent"
        ? `${styles.statusPill} ${styles.statusPillAccent}`
        : tone === "good"
          ? `${styles.statusPill} ${styles.statusPillGood}`
          : styles.statusPill;
    const missing = doorPurchaseUnavailableCount(item);
    const primary = doorPurchaseDeskPrimaryAction(item.status);
    const hint = doorPurchaseDeskStatusHint(item.status);
    const dateLabel = formatIsoDateRu(item.date) ?? item.date;
    const withAnswer = Boolean(item.answer);
    const termLabel =
      item.answer?.term.trim() ? item.answer.term.trim() : "не указан";

    return (
      <div className={detailStyles.detail} data-testid="ch-b-detail">
        <Button
          type="button"
          variant="text"
          className={detailStyles.backBtn}
          data-testid="ch-b-detail-back"
          onClick={() => setSelectedId(null)}
        >
          ← К закупкам
        </Button>
        <section className="panel stack" data-testid="ch-b-detail-head">
          <div className={detailStyles.cardMeta}>
            <h2 data-testid="ch-b-detail-title">{doorPurchaseDeskCardHeadTitle(item)}</h2>
            <span className={pillClass} data-testid="ch-b-detail-status">
              {organizationDoorPurchaseStatusLabel(item.status)}
            </span>
            <small data-testid="ch-b-detail-meta">
              {doorPurchaseDeskCardHeadMeta(item, dateLabel, quotesById)}
            </small>
          </div>
        </section>

        {hint ? (
          <p className={styles.buyHint} data-testid="ch-b-status-hint">
            {hint}
          </p>
        ) : null}

        <section className="panel stack" data-testid="ch-b-detail-lines">
          <h3 className={styles.buyPosSectionTitle}>Позиции</h3>
          <div
            className={`${styles.buyPosGrid} ${withAnswer ? styles.buyPosGridAnswered : styles.buyPosGridPlain}`}
            data-testid="ch-b-pos-table"
          >
            <div className={styles.buyPosHead} aria-hidden="true">
              <span>Позиция</span>
              <span>Кол-во</span>
              {withAnswer ? (
                <>
                  <span>Цена</span>
                  <span>Наличие</span>
                  <span>Сумма</span>
                </>
              ) : null}
            </div>
            {item.lines.map((line) => {
              const av = item.answer?.availability[line.k];
              const price = item.answer?.prices[line.k];
              const lineSum = doorPurchaseLineUnitSum(item, line);
              const qtyLabel = `${line.qty} ${line.unit}`;
              return (
                <div
                  key={`${line.k}-${line.name}`}
                  className={styles.buyPosLine}
                  data-testid={`ch-b-line-${line.k}`}
                >
                  <div className={styles.buyPosName}>
                    {line.name}
                    {doorPurchaseDeskShowLineParts(item) && line.parts?.length ? (
                      <small className={styles.cdParts}>
                        {doorPurchaseDeskLinePartsLabel(line, quotesById)}
                      </small>
                    ) : null}
                  </div>
                  <div className={styles.buyPosMetrics}>
                    <span className={styles.buyPosMetric}>
                      <span className={styles.buyPosMetricLabel}>Кол-во</span>
                      {qtyLabel}
                    </span>
                    {withAnswer ? (
                      <>
                        <span className={styles.buyPosMetric}>
                          <span className={styles.buyPosMetricLabel}>Цена</span>
                          {av === "no" || price == null ? "—" : formatRub(price)}
                        </span>
                        <span className={styles.buyPosMetric}>
                          <span className={styles.buyPosMetricLabel}>Наличие</span>
                          {av ? organizationDoorPurchaseAvailabilityLabel(av) : "—"}
                        </span>
                        <span className={styles.buyPosMetric}>
                          <span className={styles.buyPosMetricLabel}>Сумма</span>
                          {lineSum == null ? "—" : formatRub(lineSum)}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {withAnswer ? (
              <div className={styles.buyPosTotalRow} data-testid="ch-b-pos-total">
                <span>Итого</span>
                <span>{item.total == null ? "—" : formatRub(item.total)}</span>
              </div>
            ) : null}
          </div>
          {withAnswer ? (
            <p className={styles.buyMeta} data-testid="ch-b-term">
              Срок поставки: {termLabel}
            </p>
          ) : null}
          {withAnswer && missing > 0 ? (
            <p className={styles.buyMeta} data-testid="ch-b-unavailable-count">
              Нет в наличии: {missing}
            </p>
          ) : null}
          {item.invoice ? (
            <p className={styles.buyMeta}>
              <a
                href={item.invoice.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="ch-b-invoice"
              >
                {(() => {
                  const short = invoiceShortLabel(item.invoice.at);
                  return short ? `Счёт от ${short}` : item.invoice.name;
                })()}
              </a>
            </p>
          ) : null}
        </section>

        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {primary ? (
            <DealActionButton
              testId="ch-b-action-primary"
              label={primary.label}
              variant="primary"
              busy={busyId === item.id}
              onClick={() => void runAction(item.id, primary.action)}
            />
          ) : null}
          {doorPurchaseDeskRowActions(item.status)
            .filter((a) => a.action === "cancel")
            .map((def) => (
              <DealActionButton
                key={def.action}
                testId="ch-b-action-cancel"
                label={def.label}
                busy={busyId === item.id}
                onClick={() => void runAction(item.id, def.action)}
              />
            ))}
          {item.token && doorPurchaseDeskShowCopyLink(item.status) ? (
            <CopyButton
              value={doorPurchasePublicUrl(item.token)}
              label="Скопировать ссылку"
              variant="secondary"
              data-testid="ch-b-copy-link"
            />
          ) : null}
          {item.quoteId ? (
            <Button
              type="button"
              variant="secondary"
              data-testid="ch-b-open-calc"
              onClick={() => openCalcBuy(item)}
            >
              Открыть расчёт
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              data-testid="ch-b-open-doc"
              onClick={() => openPurchaseDoc(item)}
            >
              Открыть заявку
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (listState === "loading") {
    return <p className="muted">Загрузка…</p>;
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
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className={styles.embed} data-testid="calc-buys-embed">
        <section className={styles.emptyPanel} data-testid="ch-b-empty">
          <p>{EMPTY_COPY}</p>
          {newRequestUi}
        </section>
      </div>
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
        busy={bulk.busy || bulkStatus.busy || mergeBusy}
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
                  disabled={bulk.busy || bulkStatus.busy}
                  onPick={(action) => void bulkStatus.apply(action)}
                />
              ) : null}
              {bucket !== "trash" ? (
                <DoorDeskBulkDownloadSelect
                  pdfLabel="Заявки в PDF"
                  disabled={bulk.busy || bulkStatus.busy || bulkPdf.busy}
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
            busy={bulk.busy || bulkStatus.busy || mergeBusy}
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
    </div>
  );
}