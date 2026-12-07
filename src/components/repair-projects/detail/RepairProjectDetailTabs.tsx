"use client";

import type { RepairProjectDetailTab } from "@/lib/repair-projects/detail-types";

type Props = {
  tab: RepairProjectDetailTab;
  onTab: (tab: RepairProjectDetailTab) => void;
};

const TABS: Array<{ key: RepairProjectDetailTab; label: string; testId: string }> = [
  { key: "overview", label: "Обзор", testId: "rt-tab-overview" },
  { key: "stages", label: "Мои этапы", testId: "rt-tab-stages" },
];

export function RepairProjectDetailTabs({ tab, onTab }: Props) {
  return (
    <div className="rt-tabwrap">
      <div className="tabs proc-tabs rt-tabs" role="tablist">
        {TABS.map((t) => (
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