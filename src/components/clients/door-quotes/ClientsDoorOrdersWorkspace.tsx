"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doorCalculatorQuoteOpenHref } from "@/lib/door-calculator/quote-open-href";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchOrganizationDoorQuotes,
  postOrganizationDoorQuoteStatus,
} from "@/lib/organization-door-quotes/api";
import { DOOR_QUOTES_LIST_LOAD_ERROR } from "@/lib/organization-door-quotes/copy";
import { doorQuoteDeskOrderItems } from "@/lib/organization-door-quotes/desk-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { DealActionButton, DoorQuoteDealRow } from "./DoorQuoteDealRow";
import styles from "./door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Заказ появляется из просчёта: когда клиент согласился, нажмите «В заказ» во вкладке «Просчёты».";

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

  const rows = useMemo(() => doorQuoteDeskOrderItems(items), [items]);

  const openCalc = useCallback(
    (id: string) => {
      const from = pathname === "/doors-calculator" ? ("orders" as const) : undefined;
      router.push(doorCalculatorQuoteOpenHref(id, { from }));
    },
    [router, pathname],
  );

  const runAction = useCallback(
    async (id: string, action: "done" | "reopen") => {
      setBusyId(id);
      try {
        const res = await postOrganizationDoorQuoteStatus(id, action);
        const next = res.item;
        setItems((prev) => prev.map((x) => (x.id === id ? next : x)));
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

  if (listState === "loading") {
    return <p className="muted">Загрузка…</p>;
  }

  if (listState === "error") {
    return (
      <div className={styles.embed} data-testid="calc-orders-embed">
        <section className={styles.emptyPanel} data-testid="ch-o-load-error">
          <p>{DOOR_QUOTES_LIST_LOAD_ERROR}</p>
          <Button type="button" variant="secondary" data-testid="ch-o-retry" onClick={() => void load()}>
            Повторить
          </Button>
        </section>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className={styles.embed} data-testid="calc-orders-embed">
        <section className={styles.emptyPanel} data-testid="ch-o-empty">
          <p>{EMPTY_COPY}</p>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.embed} data-testid="calc-orders-embed">
      <section className={styles.listPanel} data-testid="ch-orders">
        {rows.map((j) => (
          <DoorQuoteDealRow
            key={j.id}
            item={j}
            dateLabel={formatIsoDateRu(j.createdAt.slice(0, 10)) ?? j.createdAt.slice(0, 10)}
            onOpen={openCalc}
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
  );
}