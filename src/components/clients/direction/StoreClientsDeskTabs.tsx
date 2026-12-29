"use client";

import styles from "@/components/clients/material-requests/store-material-requests.module.css";

export type StoreClientsDeskTab = "appeals" | "quotes" | "orders" | "buys" | "requests" | "partners";

type TabDef = { id: StoreClientsDeskTab; label: string; count?: number };

type Props = {
  tabs: TabDef[];
  active: StoreClientsDeskTab;
  onChange: (tab: StoreClientsDeskTab) => void;
};

export function StoreClientsDeskTabs({ tabs, active, onChange }: Props) {
  return (
    <div className={styles.deskTabrow} data-testid="ld-clients">
      <div className={styles.deskTabs} role="tablist" aria-label="Клиенты">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === active}
            className={`${styles.deskTab}${tab.id === active ? ` ${styles.isOn}` : ""}`}
            data-testid={`ld-tab-${tab.id}`}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
            {tab.count != null && tab.count > 0 ? (
              <em className={styles.tabCount}>{tab.count}</em>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}