"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  doorCalculatorOrderCalcOpenHref,
  doorCalculatorQuoteOpenHref,
} from "@/lib/door-calculator/quote-open-href";
import { clearDoorWizardSession } from "@/lib/doorCalculator/wizardSession";
import { clearDoorQuoteSessionKeys } from "@/lib/organization-door-quotes/quote-id-session";
import { RemcardApiError } from "@/lib/api-client";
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
  patchOrganizationDoorQuoteOrder,
  postOrganizationDoorQuoteOrder,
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
import { doorQuoteDeskOrderItems } from "@/lib/organization-door-quotes/desk-logic";
import {
  DOOR_ORDERS_EMPTY_COPY,
  doorOrderClientNameSuggestions,
  doorOrderCreatedFlash,
  doorOrderFormFieldsFromItem,
  doorOrderUpdatedFlash,
  type DoorOrderFormFields,
} from "@/lib/organization-door-quotes/order-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { downloadDoorDeskDealListExcel } from "@/lib/organization-door-desk-lifecycle/list-excel";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { Button } from "@/components/ui/Button";
import { DoorNoCalcOrderCardDialog } from "./DoorNoCalcOrderCardDialog";
import { DoorOrderFormDialog } from "./DoorOrderFormDialog";
import { DoorQuotesNewOrderButton } from "./DoorQuotesDeskActions";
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
import { DealActionButton, DoorQuoteDealRow } from "./DoorQuoteDealRow";
import { useDoorDeskBulkSelection } from "./useDoorDeskBulkSelection";
import { useDoorDeskBulkPdf } from "./useDoorDeskBulkPdf";
import styles from "./door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  reloadToken: number;
  doorPurchasesBulkBuyEnabled?: boolean;
  onSay?: (message: string) => void;
  onPurchasesChanged?: () => void;
  onListChange?: (items: OrganizationDoorQuoteListItem[]) => void;
};

const EMPTY_FORM: DoorOrderFormFields = {
  client: "",
  phone: "",
  title: "",
  total: "",
};

export function ClientsDoorOrdersWorkspace({
  reloadToken,
  doorPurchasesBulkBuyEnabled = false,
  onSay,
  onPurchasesChanged,
  onListChange,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const presentation = useCabinetPresentation();
  const ownerFilterLabel = doorDeskResponsibleOwnerFilterLabel(presentation?.proContext);
  const [bucket, setBucket] = useState<DoorDeskBucket>("active");
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorQuoteListItem[]>([]);
  const [canManageOrders, setCanManageOrders] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sellerRequestOpen, setSellerRequestOpen] = useState(false);
  const [sellerRequestEntry, setSellerRequestEntry] = useState<DoorPurchaseNewRequestEntry>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formInitial, setFormInitial] = useState<DoorOrderFormFields>(EMPTY_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [editOrderNo, setEditOrderNo] = useState<number | null>(null);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cardItem, setCardItem] = useState<OrganizationDoorQuoteListItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [period, setPeriod] = useState<DoorDeskListPeriod>("all");
  const [staffFilter, setStaffFilter] = useState<DoorDeskStaffFilterValue>("*");
  const [docFilter, setDocFilter] = useState<DoorDeskDocFilterValue>("");
  const [responsibleBusy, setResponsibleBusy] = useState(false);

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const data = await fetchOrganizationDoorQuotes();
      setItems(data.items);
      setCanManageOrders(data.canManageOrders);
      setCanDelete(data.canDelete);
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  useEffect(() => {
    if (listState === "ready") onListChange?.(items);
  }, [items, listState, onListChange]);

  const [statusFilter, setStatusFilter] = useState<"all" | "order" | "done">("all");
  const deskAll = useMemo(() => doorQuoteDeskOrderItems(items), [items]);
  const staffFilterOptions = useMemo(
    () => doorDeskStaffFilterOptionsFromItems(deskAll, ownerFilterLabel),
    [deskAll, ownerFilterLabel],
  );
  const rows = useMemo(() => {
    const inBucket = doorDeskFilterByBucket(deskAll, bucket);
    let list = doorQuoteDeskListApplyToolsFilters(inBucket, { query: searchQuery, period });
    if (staffFilter !== "*") {
      list = list.filter((j) => doorDeskListMatchesStaffFilter(j, staffFilter));
    }
    if (docFilter) {
      list = list.filter((j) => doorDeskListMatchesDocFilter(j, docFilter));
    }
    if (bucket === "active" && statusFilter !== "all") {
      list = list.filter((j) => j.status === statusFilter);
    }
    return list;
  }, [deskAll, bucket, searchQuery, period, staffFilter, docFilter, statusFilter]);
  const rowIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const bulk = useDoorDeskBulkSelection({
    tab: "orders",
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
    setCardItem((cur) => (cur?.id === next.id ? next : cur));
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

  const selectedOrderRows = useMemo(
    () => rows.filter((r) => bulk.selectedInView.includes(r.id)),
    [rows, bulk.selectedInView],
  );

  const bulkPdf = useDoorDeskBulkPdf(onSay);

  const orderDateLabel = useCallback(
    (item: OrganizationDoorQuoteListItem) =>
      formatIsoDateRu(item.createdAt.slice(0, 10)) ?? item.createdAt.slice(0, 10),
    [],
  );

  const openBulkSellerRequest = useCallback(() => {
    setSellerRequestEntry({
      kind: "fromQuotes",
      quoteIds: [...bulk.selectedInView],
      dialogTitle: DOOR_PURCHASE_BULK_SELLER_DIALOG_TITLE,
    });
    setSellerRequestOpen(true);
  }, [bulk.selectedInView]);
  const clientSuggestions = useMemo(() => doorOrderClientNameSuggestions(items), [items]);

  const openRow = useCallback(
    (item: OrganizationDoorQuoteListItem) => {
      if (item.noCalc) {
        setCardItem(item);
        return;
      }
      const from = pathname === "/doors-calculator" ? ("orders" as const) : undefined;
      router.push(doorCalculatorQuoteOpenHref(item.id, { from }));
    },
    [router, pathname],
  );

  const openCreate = useCallback(() => {
    setFormMode("create");
    setEditId(null);
    setEditOrderNo(null);
    setFormInitial(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((item: OrganizationDoorQuoteListItem) => {
    setFormMode("edit");
    setEditId(item.id);
    setEditOrderNo(item.orderNo);
    setFormInitial(doorOrderFormFieldsFromItem(item));
    setFormError(null);
    setFormOpen(true);
    setCardItem(null);
  }, []);

  const closeForm = useCallback(() => {
    if (formSaving) return;
    setFormOpen(false);
    setFormError(null);
  }, [formSaving]);

  const submitForm = useCallback(
    async (body: { client: string; phone: string; title: string; total: number }) => {
      setFormSaving(true);
      setFormError(null);
      try {
        if (formMode === "create") {
          const res = await postOrganizationDoorQuoteOrder(body);
          const next = res.item;
          setItems((prev) => [next, ...prev.filter((x) => x.id !== next.id)]);
          setFormOpen(false);
          if (next.orderNo != null) {
            onSay?.(doorOrderCreatedFlash(next.orderNo));
          }
        } else if (editId) {
          const res = await patchOrganizationDoorQuoteOrder(editId, body);
          const next = res.item;
          setItems((prev) => prev.map((x) => (x.id === editId ? next : x)));
          setFormOpen(false);
          setCardItem(next.noCalc ? next : null);
          if (next.orderNo != null) {
            onSay?.(doorOrderUpdatedFlash(next.orderNo));
          }
        }
      } catch (caught) {
        const message =
          caught instanceof RemcardApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : "Не удалось сохранить заказ";
        setFormError(message);
      } finally {
        setFormSaving(false);
      }
    },
    [editId, formMode, onSay],
  );

  const runAction = useCallback(
    async (id: string, action: "done" | "reopen") => {
      setBusyId(id);
      try {
        const res = await postOrganizationDoorQuoteStatus(id, action);
        const next = res.item;
        setItems((prev) => prev.map((x) => (x.id === id ? next : x)));
        setCardItem((cur) => (cur?.id === id ? next : cur));
        if (action === "done" && next.orderNo != null) {
          onSay?.(`Заказ № ${next.orderNo} выполнен`);
        } else if (action === "reopen" && next.orderNo != null) {
          onSay?.(`Заказ № ${next.orderNo} снова в работе`);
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
    [onSay],
  );

  const newOrderButton =
    canManageOrders && listState === "ready" ? (
      <DoorQuotesNewOrderButton onClick={openCreate} />
    ) : null;

  const formDialog = (
    <DoorOrderFormDialog
      open={formOpen}
      mode={formMode}
      orderNo={editOrderNo}
      initial={formInitial}
      clientSuggestions={clientSuggestions}
      saving={formSaving}
      serverError={formError}
      onClose={closeForm}
      onSubmit={(body) => void submitForm(body)}
    />
  );

  const cardDialog =
    cardItem && cardItem.noCalc ? (
      <DoorNoCalcOrderCardDialog
        open
        item={cardItem}
        dateLabel={
          formatIsoDateRu(cardItem.createdAt.slice(0, 10)) ?? cardItem.createdAt.slice(0, 10)
        }
        canManageOrders={canManageOrders}
        busy={busyId === cardItem.id}
        onClose={() => setCardItem(null)}
        onEdit={() => openEdit(cardItem)}
        onDone={() => void runAction(cardItem.id, "done")}
        onReopen={() => void runAction(cardItem.id, "reopen")}
        onAddCalc={() => {
          setCardItem(null);
          clearDoorWizardSession();
          clearDoorQuoteSessionKeys();
          router.push(doorCalculatorOrderCalcOpenHref(cardItem.id));
        }}
      />
    ) : null;

  if (listState === "loading") {
    return (
      <>
        <p className="muted">Загрузка…</p>
        {formDialog}
      </>
    );
  }

  if (listState === "error") {
    return (
      <>
        <div className={styles.embed} data-testid="calc-orders-embed">
          <section className={styles.emptyPanel} data-testid="ch-o-load-error">
            <p>{DOOR_QUOTES_LIST_LOAD_ERROR}</p>
            <Button type="button" variant="secondary" data-testid="ch-o-retry" onClick={() => void load()}>
              Повторить
            </Button>
          </section>
        </div>
        {formDialog}
      </>
    );
  }

  if (!deskAll.length) {
    return (
      <>
        <div className={styles.embed} data-testid="calc-orders-embed">
          <section className={styles.emptyPanel} data-testid="ch-o-empty">
            <p>{DOOR_ORDERS_EMPTY_COPY}</p>
            {newOrderButton}
          </section>
        </div>
        {formDialog}
        {cardDialog}
      </>
    );
  }

  const openAllowed = doorDeskOpenAllowed(bucket);
  const showRowActions = bucket === "active";

  return (
    <>
      <div className={styles.embed} data-testid="calc-orders-embed">
        <div className={styles.ohead}>
          <div className={`${styles.filters} ${styles.filtersWithBuckets}`} data-testid="cd-states">
            {(
              [
                ["all", "Все"],
                ["order", "В работе"],
                ["done", "Выполнены"],
              ] as const
            ).map(([id, label]) => {
              const on = bucket === "active" && statusFilter === id;
              const active = doorDeskFilterByBucket(deskAll, "active");
              return (
                <button
                  key={id}
                  type="button"
                  className={`${styles.chip}${on ? ` ${styles.chipOn}` : ""}`}
                  data-testid={`ch-o-filter-${id}`}
                  aria-pressed={on}
                  onClick={() => {
                    setStatusFilter(id);
                    setBucket("active");
                    bulk.clearSelection();
                  }}
                >
                  {label} · {id === "all" ? active.length : active.filter((j) => j.status === id).length}
                </button>
              );
            })}
            <DoorDeskBucketChips
              bucket={bucket}
              archiveCount={doorDeskBucketCount(deskAll, "arch")}
              trashCount={doorDeskBucketCount(deskAll, "trash")}
              onBucketChange={(next) => {
                setBucket(next);
                bulk.clearSelection();
              }}
            />
          </div>
          {newOrderButton}
        </div>
        <DoorDeskListTools
          variant="orders"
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
          onPurge={() => void bulk.setConfirm("purge")}
          leadingActs={
            bulk.selectedCount ? (
              <>
                {bucket === "active" && canManageOrders ? (
                  <DoorDeskBulkStateSelect
                    tab="orders"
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
                      downloadDoorDeskDealListExcel("orders", selectedOrderRows, orderDateLabel)
                    }
                    onPdf={() => void bulkPdf.runQuotes(selectedOrderRows)}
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
        <section className={styles.listPanel} data-testid="ch-orders">
          {rows.length === 0 ? (
            <p className="muted" style={{ padding: "16px 0" }} data-testid="cd-empty">
              {doorDeskBucketEmptyMessage(bucket)}
            </p>
          ) : null}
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
                  onOpen={(id) => {
                    const item = rows.find((x) => x.id === id);
                    if (item) openRow(item);
                  }}
                  openDisabled={!openAllowed}
                  subtitleExtra={bucket === "trash" ? doorDeskTrashRowHint(j) : null}
                  actions={
                    showRowActions && canManageOrders ? (
                      j.status === "order" ? (
                        <DealActionButton
                          testId={`ch-o-done-${j.id}`}
                          label="Выполнен"
                          onClick={() => void runAction(j.id, "done")}
                          busy={busyId === j.id}
                        />
                      ) : (
                        <DealActionButton
                          testId={`ch-o-back-${j.id}`}
                          label="Вернуть в работу"
                          onClick={() => void runAction(j.id, "reopen")}
                          busy={busyId === j.id}
                        />
                      )
                    ) : null
                  }
                />
              </DoorDeskSelectableRow>
            );
          })}
        </section>
      </div>
      <DoorDeskBulkConfirmDialog
        open={bulk.confirm != null}
        kind={bulk.confirm ?? "trash"}
        tab="orders"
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
      {formDialog}
      {cardDialog}
    </>
  );
}