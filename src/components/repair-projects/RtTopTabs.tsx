export type RtTopTabKey = "routes" | "tasks" | "rates";

type TabDef = {
  key: RtTopTabKey;
  label: string;
  testId: string;
};

type Props = {
  active: RtTopTabKey;
  tabs?: TabDef[];
};

const DEFAULT_TABS: TabDef[] = [{ key: "routes", label: "Проекты", testId: "rt-top-routes" }];

export function RtTopTabs({ active, tabs = DEFAULT_TABS }: Props) {
  if (tabs.length <= 1) {
    return null;
  }

  return (
    <div className="tabs proc-tabs rt-top" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          className={active === tab.key ? "selected" : ""}
          data-testid={tab.testId}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}