import Link from "next/link";
import {
  REPAIR_PROJECTS_HREF,
  REPAIR_PROJECTS_PEOPLE_HREF,
  REPAIR_PROJECTS_PURCHASES_HREF,
  REPAIR_PROJECTS_RATES_HREF,
  REPAIR_PROJECTS_TASKS_HREF,
} from "@/lib/repair-projects/routes";

export type RtTopTabKey = "routes" | "people" | "tasks" | "buys" | "rates";

type TabDef = {
  key: RtTopTabKey;
  label: string;
  testId: string;
  href: string;
};

type Props = {
  active: RtTopTabKey;
  showPeopleTab?: boolean;
  hideLeadOnlyTabs?: boolean;
  purchasesTodoCount?: number;
  tasksTodoCount?: number;
};

export function buildRepairProjectTopTabs(input?: {
  showPeopleTab?: boolean;
  hideLeadOnlyTabs?: boolean;
  purchasesTodoCount?: number;
  tasksTodoCount?: number;
}): TabDef[] {
  const buys = input?.purchasesTodoCount ?? 0;
  const tasks = input?.tasksTodoCount ?? 0;
  const tabs: TabDef[] = [
    { key: "routes", label: "Проекты", testId: "rt-top-routes", href: REPAIR_PROJECTS_HREF },
  ];
  if (input?.showPeopleTab && !input?.hideLeadOnlyTabs) {
    tabs.push({
      key: "people",
      label: "Команда",
      testId: "rt-top-people",
      href: REPAIR_PROJECTS_PEOPLE_HREF,
    });
  }
  tabs.push(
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
  );
  if (!input?.hideLeadOnlyTabs) {
    tabs.push({
      key: "rates",
      label: "Мои расценки",
      testId: "rt-top-rates",
      href: REPAIR_PROJECTS_RATES_HREF,
    });
  }
  return tabs;
}

const DEFAULT_TABS = buildRepairProjectTopTabs();

export function RtTopTabs({
  active,
  showPeopleTab,
  hideLeadOnlyTabs,
  purchasesTodoCount,
  tasksTodoCount,
}: Props) {
  const tabs =
    showPeopleTab != null ||
    hideLeadOnlyTabs != null ||
    purchasesTodoCount != null ||
    tasksTodoCount != null
      ? buildRepairProjectTopTabs({
          showPeopleTab,
          hideLeadOnlyTabs,
          purchasesTodoCount,
          tasksTodoCount,
        })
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