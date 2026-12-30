"use client";

import { useEffect, useRef } from "react";

export type DoorCalculatorHubTab = "calc" | "quotes" | "orders" | "buys" | "tasks" | "stats";

type TabDef = { id: DoorCalculatorHubTab; label: string; count?: number };

type Props = {
  tabs: TabDef[];
  active: DoorCalculatorHubTab;
  onChange: (tab: DoorCalculatorHubTab) => void;
  sectionTitle: string;
};

export function DoorCalculatorHubTabs({ tabs, active, onChange, sectionTitle }: Props) {
  const tablistRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = tablistRef.current;
    if (!list) return;
    const selected = list.querySelector<HTMLElement>(`[data-testid="ch-tab-${active}"]`);
    if (selected && typeof selected.scrollIntoView === "function") {
      selected.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
  }, [active]);

  return (
    <div className="or-tabs or-tabs--hub" ref={tablistRef} role="tablist" aria-label={sectionTitle}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          className={`or-tab${tab.id === active ? " is-on" : ""}`}
          data-testid={`ch-tab-${tab.id}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.count ? <em className="cd-n">{tab.count}</em> : null}
        </button>
      ))}
    </div>
  );
}