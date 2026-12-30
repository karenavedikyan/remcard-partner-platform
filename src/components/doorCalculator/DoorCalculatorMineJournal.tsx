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
import { DoorCalculatorMineJournalRow } from "./DoorCalculatorMineJournalRow";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Здесь появятся расчёты: черновики и всё, что вы отправили клиенту или в работу.";

type Props = {
  active: boolean;
  reloadToken: number;
  initialFilter?: DoorMineJournalFilter;
  onJournalCount?: (count: number) => void;
  onOpenQuote: (id: string) => void;
};

export function DoorCalculatorMineJournal({
  active,
  reloadToken,
  initialFilter,
  onJournalCount,
  onOpenQuote,
}: Props) {
  const [filter, setFilter] = useState<DoorMineJournalFilter>(initialFilter ?? "all");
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
    if (initialFilter) setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    if (!active) return;
    void load();
  }, [active, load, reloadToken]);

  const rows = useMemo(() => doorMineJournalFilterItems(items, filter), [items, filter]);

  const chip = (id: DoorMineJournalFilter, label: string) => (
    <button
      key={id}
      type="button"
      className={`ch-chip${filter === id ? " is-on" : ""}`}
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
      <section className="ch-empty door-calculator-mine-journal" data-testid="ch-j-load-error">
        <p>{DOOR_QUOTES_LIST_LOAD_ERROR}</p>
        <button type="button" className="ch-retry" data-testid="ch-j-retry" onClick={() => void load()}>
          Повторить
        </button>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section className="ch-empty door-calculator-mine-journal" data-testid="ch-j-empty">
        <p className="muted">{EMPTY_COPY}</p>
      </section>
    );
  }

  return (
    <div className="door-calculator-mine-journal" data-testid="ch-journal">
      <div className="ch-filters">
        {chip("all", "Все")}
        {chip("draft", "Черновики")}
        {chip("quote", "Просчёты")}
        {chip("client", "Клиенту")}
        {chip("peer", "Коллеге")}
        {chip("project", "В работе")}
        {chip("incoming", "От коллег")}
      </div>
      {rows.length ? (
        <section className="ch-list">
          {rows.map((j) => (
            <div key={j.id} className="ch-list__deal">
              <DoorCalculatorMineJournalRow
                item={j}
                dateLabel={formatDoorQuoteMineJournalDate(j.updatedAt)}
                onOpen={onOpenQuote}
              />
            </div>
          ))}
        </section>
      ) : (
        <section className="ch-empty" data-testid="ch-j-filter-empty">
          <p className="muted">{EMPTY_COPY}</p>
        </section>
      )}
    </div>
  );
}