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
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { DoorNoCalcOrderCardDialog } from "./DoorNoCalcOrderCardDialog";
import { DoorOrderFormDialog } from "./DoorOrderFormDialog";
import { DoorQuotesNewOrderButton } from "./DoorQuotesDeskActions";
import { DoorDeskListTools } from "./DoorDeskListTools";
import { DealActionButton, DoorQuoteDealRow } from "./DoorQuoteDealRow";
import styles from "./door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_FORM: DoorOrderFormFields = {
  client: "",
  phone: "",
  title: "",
  total: "",
};

type Props = {
  reloadToken: number;
  onSay?: (message: string) => void;
};

export function ClientsDoorOrdersWorkspace({ reloadToken, onSay }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorQuoteListItem[]>([]);
  const [canManageOrders, setCanManageOrders] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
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

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const data = await fetchOrganizationDoorQuotes();
      setItems(data.items);
      setCanManageOrders(data.canManageOrders);
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const allOrderItems = useMemo(() => doorQuoteDeskOrderItems(items), [items]);
  const rows = useMemo(
    () => doorQuoteDeskListApplyToolsFilters(allOrderItems, { query: searchQuery, period }),
    [allOrderItems, searchQuery, period],
  );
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

  if (!allOrderItems.length) {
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

  return (
    <>
      <div className={styles.embed} data-testid="calc-orders-embed">
        {newOrderButton ? <div className={styles.ohead}>{newOrderButton}</div> : null}
        <DoorDeskListTools
          variant="orders"
          query={searchQuery}
          period={period}
          onQueryChange={setSearchQuery}
          onPeriodChange={setPeriod}
        />
        <section className={styles.listPanel} data-testid="ch-orders">
          {rows.length === 0 ? (
            <p className="muted" style={{ padding: "16px 0" }}>
              Здесь пусто.
            </p>
          ) : null}
          {rows.map((j) => (
            <DoorQuoteDealRow
              key={j.id}
              item={j}
              dateLabel={formatIsoDateRu(j.createdAt.slice(0, 10)) ?? j.createdAt.slice(0, 10)}
              onOpen={(id) => {
                const item = rows.find((x) => x.id === id);
                if (item) openRow(item);
              }}
              actions={
                canManageOrders ? (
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
          ))}
        </section>
      </div>
      {formDialog}
      {cardDialog}
    </>
  );
}