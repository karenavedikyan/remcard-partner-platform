"use client";

import type { RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import type { RepairProjectStageTab } from "@/lib/repair-projects/routes";

type Props = {
  tab: RepairProjectStageTab;
  stage: RepairProjectRouteStage;
  onTab: (tab: RepairProjectStageTab) => void;
};

export function RepairProjectStageTabs({ tab, stage, onTab }: Props) {
  const photos = stage.photos?.length ?? 0;
  const expenses = stage.expenses?.length ?? 0;
  const tasks = stage.tasks.length;
  const extras = stage.extras?.length ?? 0;
  const tabs: Array<{ key: RepairProjectStageTab; label: string }> = [
    { key: "tasks", label: `Задачи · ${tasks}` },
    { key: "photos", label: `Фото · ${photos}` },
    { key: "expenses", label: `Расходы · ${expenses}` },
    { key: "extras", label: `Доп. работы · ${extras}` },
    { key: "buy", label: "Покупки" },
  ];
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
            data-testid={`rt-stage-tab-${t.key}`}
            onClick={() => onTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}