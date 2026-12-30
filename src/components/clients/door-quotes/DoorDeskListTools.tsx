"use client";

import type { ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  DOOR_DESK_LIST_PERIODS,
  type DoorDeskListPeriod,
  type DoorDeskListToolsVariant,
} from "@/lib/organization-door-quotes/desk-list-filters";
import styles from "./door-quotes-desk.module.css";

const SEARCH_PLACEHOLDER: Record<DoorDeskListToolsVariant, string> = {
  quotes: "Клиент или номер",
  orders: "Клиент или номер",
  buys: "Продавец или заказ",
  tasks: "Исполнитель или заказ",
};

type Props = {
  variant: DoorDeskListToolsVariant;
  query: string;
  period: DoorDeskListPeriod;
  onQueryChange: (value: string) => void;
  onPeriodChange: (value: DoorDeskListPeriod) => void;
  /** Отбор «Все сотрудники» между поиском и периодом (просчёты, заказы, закупки и задания). */
  staffFilter?: ReactNode;
  /** Отбор «Все документы» после периода (просчёты и заказы). */
  docFilter?: ReactNode;
};

export function DoorDeskListTools({
  variant,
  query,
  period,
  onQueryChange,
  onPeriodChange,
  staffFilter,
  docFilter,
}: Props) {
  return (
    <div className={styles.listTools} data-testid="cd-tools">
      <label className={styles.listSearch}>
        <RtIconByName name="search" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={SEARCH_PLACEHOLDER[variant]}
          aria-label="Поиск"
          data-testid="cd-q"
        />
      </label>
      {staffFilter}
      <select
        value={period}
        onChange={(e) => onPeriodChange(e.target.value as DoorDeskListPeriod)}
        aria-label="Период"
        data-testid="cd-f-per"
      >
        {DOOR_DESK_LIST_PERIODS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      {docFilter}
    </div>
  );
}