import Link from "next/link";
import {
  REPAIR_PROJECTS_HREF,
  REPAIR_PROJECTS_PURCHASES_HREF,
  REPAIR_PROJECTS_RATES_HREF,
  REPAIR_PROJECTS_TASKS_HREF,
} from "@/lib/repair-projects/routes";

export type RtTopTabKey = "routes" | "tasks" | "buys" | "rates";

type TabDef = {
  key: RtTopTabKey;
  label: string;
  testId: string;
  href: string;
};

type Props = {
  active: RtTopTabKey;
  purchasesTodoCount?: number;
  tasksTodoCount?: number;
};

export function buildRepairProjectTopTabs(input?: {
  purchasesTodoCount?: number;
  tasksTodoCount?: number;
}): TabDef[] {
  const buys = input?.purchasesTodoCount ?? 0;
  const tasks = input?.tasksTodoCount ?? 0;
  return [
    { key: "routes", label: "Проекты", testId: "rt-top-routes", href: REPAIR_PROJECTS_HREF },
    {
      key: "tasks",
      label: `Мои задачи${tasks ? ` · ${tasks}` : ""}`,
      testId: "rt-top-tasks",
      href: REPAIR_PROJECTS_TASKS_HREF,
    },
    {
      key: "buys",
      label: `Покупки${buys ? ` · ${buys}` : ""}`,
      testId: "rt-top-buys",
      href: REPAIR_PROJECTS_PURCHASES_HREF,
    },
    { key: "rates", label: "Мои расценки", testId: "rt-top-rates", href: REPAIR_PROJECTS_RATES_HREF },
  ];
}

const DEFAULT_TABS = buildRepairProjectTopTabs();

export function RtTopTabs({
  active,
  purchasesTodoCount,
  tasksTodoCount,
}: Props) {
  const tabs =
    purchasesTodoCount != null || tasksTodoCount != null
      ? buildRepairProjectTopTabs({ purchasesTodoCount, tasksTodoCount })
      : DEFAULT_TABS;

  if (tabs.length <= 1) {
    return null;
  }

  return (
    <div className="tabs proc-tabs rt-top" role="tablist" data-testid="rt-top">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          role="tab"
          aria-selected={active === tab.key}
          className={active === tab.key ? "selected" : ""}
          data-testid={tab.testId}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}