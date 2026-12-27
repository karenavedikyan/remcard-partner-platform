"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchOrganizationDoorQuotesMine } from "@/lib/organization-door-quotes/api";
import { DOOR_QUOTES_LIST_LOAD_ERROR } from "@/lib/organization-door-quotes/copy";
import { formatDoorQuoteMineJournalDate } from "@/lib/organization-door-quotes/mine-journal-date";
import {
  doorMineJournalFilterItems,
  type DoorMineJournalFilter,
} from "@/lib/organization-door-quotes/mine-journal-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { Button } from "@/components/ui/Button";
import { DoorCalculatorMineJournalRow } from "./DoorCalculatorMineJournalRow";
import styles from "@/components/clients/door-quotes/door-quotes-desk.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Здесь появятся расчёты: черновики и всё, что вы отправили клиенту или в работу.";

type Props = {
  active: boolean;
  reloadToken: number;
  onJournalCount?: (count: number) => void;
  onOpenQuote: (id: string) => void;
};

export function DoorCalculatorMineJournal({
  active,
  reloadToken,
  onJournalCount,
  onOpenQuote,
}: Props) {
  const [filter, setFilter] = useState<DoorMineJournalFilter>("all");
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorQuoteListItem[]>([]);

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const data = await fetchOrganizationDoorQuotesMine();
      setItems(data.items);
      onJournalCount?.(data.items.length);
      setListState("ready");
    } catch (caught) {
      if (caught instanceof RemcardApiError && (caught.status === 403 || caught.status === 404)) {
        setItems([]);
        onJournalCount?.(0);
        setListState("ready");
        return;
      }
      setListState("error");
    }
  }, [onJournalCount]);

  useEffect(() => {
    if (!active) return;
    void load();
  }, [active, load, reloadToken]);

  const rows = useMemo(() => doorMineJournalFilterItems(items, filter), [items, filter]);

  const chip = (id: DoorMineJournalFilter, label: string) => (
    <button
      key={id}
      type="button"
      className={`${styles.chip}${filter === id ? ` ${styles.chipOn}` : ""}`}
      data-testid={`ch-j-filter-${id}`}
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
    >
      {label}
    </button>
  );

  if (listState === "loading") {
    return <p className="muted">Загрузка…</p>;
  }

  if (listState === "error") {
    return (
      <section className={styles.emptyPanel} data-testid="ch-j-load-error">
        <p>{DOOR_QUOTES_LIST_LOAD_ERROR}</p>
        <Button type="button" variant="secondary" data-testid="ch-j-retry" onClick={() => void load()}>
          Повторить
        </Button>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section className={styles.emptyPanel} data-testid="ch-j-empty">
        <p className="muted">{EMPTY_COPY}</p>
      </section>
    );
  }

  return (
    <div className="door-calculator-mine-journal" data-testid="ch-journal">
      <div className={styles.filters}>
        {chip("all", "Все")}
        {chip("draft", "Черновики")}
        {chip("quote", "Просчёты")}
        {chip("client", "Клиенту")}
        {chip("project", "В работе")}
      </div>
      {rows.length ? (
        <section className={styles.listPanel}>
          {rows.map((j) => (
            <div key={j.id} className={styles.deal}>
              <DoorCalculatorMineJournalRow
                item={j}
                dateLabel={formatDoorQuoteMineJournalDate(j.updatedAt)}
                onOpen={onOpenQuote}
              />
            </div>
          ))}
        </section>
      ) : (
        <section className={styles.emptyPanel} data-testid="ch-j-filter-empty">
          <p className="muted">{EMPTY_COPY}</p>
        </section>
      )}
    </div>
  );
}