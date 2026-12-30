"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doorCalculatorQuoteOpenHref } from "@/lib/door-calculator/quote-open-href";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { RemcardApiError } from "@/lib/api-client";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";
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
  doorQuotesDeskFilterCount,
  doorQuotesDeskFilterItems,
  type DoorQuotesDeskFilter,
} from "@/lib/organization-door-quotes/desk-logic";
import { doorMineJournalDraftCount } from "@/lib/organization-door-quotes/mine-journal-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { DoorDeskListTools } from "./DoorDeskListTools";
import { DoorQuotesDraftsRow, DoorQuotesNewCalcButton } from "./DoorQuotesDeskActions";
import { DealActionButton, DoorQuoteDealRow } from "./DoorQuoteDealRow";
import styles from "./door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Здесь будут расчёты для клиентов, которые ещё думают. Посчитайте в калькуляторе и нажмите «В просчёты». Когда клиент согласится, просчёт станет заказом одной кнопкой.";

type Props = {
  reloadToken: number;
  onCanManageOrders?: (value: boolean) => void;
  onSay?: (message: string) => void;
  onOrderCreated?: (item: OrganizationDoorQuoteListItem) => void;
};

export function ClientsDoorQuotesWorkspace({
  reloadToken,
  onCanManageOrders,
  onSay,
  onOrderCreated,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const presentation = useCabinetPresentation();
  const doorCalculatorVisible = presentation ? doorCalculatorFeatureVisible(presentation) : false;
  const [filter, setFilter] = useState<DoorQuotesDeskFilter>("open");
  const [searchQuery, setSearchQuery] = useState("");
  const [period, setPeriod] = useState<DoorDeskListPeriod>("all");
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorQuoteListItem[]>([]);
  const [draftCount, setDraftCount] = useState(0);
  const [canManageOrders, setCanManageOrders] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const data = await fetchOrganizationDoorQuotes();
      setItems(data.items);
      setCanManageOrders(data.canManageOrders);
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

  const allQuoteItems = useMemo(
    () => items.filter((j) => ["quote", "client", "lost"].includes(j.status)),
    [items],
  );

  const rows = useMemo(() => {
    const byChip = doorQuotesDeskFilterItems(items, filter);
    return doorQuoteDeskListApplyToolsFilters(byChip, { query: searchQuery, period });
  }, [items, filter, searchQuery, period]);

  const openCalc = useCallback(
    (id: string) => {
      const from = pathname === "/doors-calculator" ? ("quotes" as const) : undefined;
      router.push(doorCalculatorQuoteOpenHref(id, { from }));
    },
    [router, pathname],
  );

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

  const newCalcButton = doorCalculatorVisible ? <DoorQuotesNewCalcButton /> : null;
  const draftsRow =
    doorCalculatorVisible && draftCount > 0 ? <DoorQuotesDraftsRow count={draftCount} /> : null;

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

  if (!allQuoteItems.length) {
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
      onClick={() => setFilter(id)}
    >
      {label} · {doorQuotesDeskFilterCount(items, id)}
    </button>
  );

  return (
    <div className={styles.embed} data-testid="calc-quotes-embed">
      <div className={styles.qhead}>
        <div className={styles.filters}>
          {chip("open", "Открытые")}
          {chip("lost", "Отказ")}
          {chip("all", "Все")}
        </div>
        {newCalcButton}
      </div>
      <DoorDeskListTools
        variant="quotes"
        query={searchQuery}
        period={period}
        onQueryChange={setSearchQuery}
        onPeriodChange={setPeriod}
      />
      {draftsRow}
      {rows.length ? (
        <section className={styles.listPanel} data-testid="ch-quotes">
          {rows.map((j) => (
            <DoorQuoteDealRow
              key={j.id}
              item={j}
              dateLabel={formatIsoDateRu(j.createdAt.slice(0, 10)) ?? j.createdAt.slice(0, 10)}
              onOpen={openCalc}
              actions={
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
              }
            />
          ))}
        </section>
      ) : (
        <section className={styles.emptyPanel}>
          <p>Здесь пусто.</p>
        </section>
      )}
    </div>
  );
}