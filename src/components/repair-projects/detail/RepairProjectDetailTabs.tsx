"use client";

import type { RepairProjectDetailTab } from "@/lib/repair-projects/detail-types";

type Props = {
  tab: RepairProjectDetailTab;
  onTab: (tab: RepairProjectDetailTab) => void;
  showCalcs?: boolean;
};

const BASE_TABS: Array<{ key: RepairProjectDetailTab; label: string; testId: string }> = [
  { key: "overview", label: "Обзор", testId: "rt-tab-overview" },
  { key: "stages", label: "Мои этапы", testId: "rt-tab-stages" },
];

export function RepairProjectDetailTabs({ tab, onTab, showCalcs }: Props) {
  const tabs = showCalcs
    ? [...BASE_TABS, { key: "calcs" as const, label: "Расчёты и смета", testId: "rt-tab-calcs" }]
    : BASE_TABS;
  return (
    <div className="rt-tabwrap">
      <div className="tabs proc-tabs rt-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "selected" : ""}
            data-testid={t.testId}
            onClick={() => onTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}