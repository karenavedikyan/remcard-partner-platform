"use client";

import type { RepairProjectDetailTab } from "@/lib/repair-projects/detail-types";

type Props = {
  tab: RepairProjectDetailTab;
  onTab: (tab: RepairProjectDetailTab) => void;
  showCalcs?: boolean;
  showMoney?: boolean;
  showPurchases?: boolean;
};

const BASE_TABS: Array<{ key: RepairProjectDetailTab; label: string; testId: string }> = [
  { key: "overview", label: "Обзор", testId: "rt-tab-overview" },
  { key: "stages", label: "Мои этапы", testId: "rt-tab-stages" },
];

export function RepairProjectDetailTabs({
  tab,
  onTab,
  showCalcs,
  showMoney = true,
  showPurchases,
}: Props) {
  let tabs = [...BASE_TABS];
  if (showCalcs) {
    tabs = [...tabs, { key: "calcs" as const, label: "Расчёты и смета", testId: "rt-tab-calcs" }];
  }
  if (showPurchases) {
    tabs = [...tabs, { key: "buy" as const, label: "Покупки", testId: "rt-tab-buy" }];
  }
  tabs = [...tabs, { key: "team" as const, label: "Команда", testId: "rt-tab-team" }];
  if (showMoney) {
    tabs = [...tabs, { key: "money" as const, label: "Деньги", testId: "rt-tab-money" }];
  }
  tabs = [...tabs, { key: "files" as const, label: "Файлы", testId: "rt-tab-files" }];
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