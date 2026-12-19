"use client";

import type { ReactNode } from "react";
import { PageHeading } from "@/components/ui/PageHeading";
import { RtTopTabs, type RtTopTabKey } from "@/components/repair-projects/RtTopTabs";
import {
  REPAIR_PROJECTS_PAGE_DESCRIPTION,
  REPAIR_PROJECTS_PAGE_TITLE,
} from "@/lib/repair-projects/copy";
import { repairProjectsStaffModeForTabs } from "@/lib/repair-projects/repair-projects-viewer-mode";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";

type Props = {
  pageEyebrow: string;
  activeTopTab: RtTopTabKey;
  showPeopleTab?: boolean;
  /** Ответ списка проектов — из него же берётся режим сотрудника для вкладок. */
  listMeta?: RepairProjectListResponse | null;
  listMetaLoading?: boolean;
  purchasesTodoCount?: number;
  tasksTodoCount?: number;
  view?: string;
  children: ReactNode;
};

/** Общая шапка раздела «Проекты» + верхние вкладки (как в прототипе, стр. 181). */
export function RepairProjectsPageChrome({
  pageEyebrow,
  activeTopTab,
  showPeopleTab,
  listMeta,
  listMetaLoading,
  purchasesTodoCount,
  tasksTodoCount,
  view,
  children,
}: Props) {
  useRepairProjectsSectionScroll(view);
  const staffMode = repairProjectsStaffModeForTabs(listMeta, listMetaLoading);
  const hideLeadOnlyTabs = staffMode;
  const peopleTab = staffMode ? false : showPeopleTab;

  return (
    <>
      <div
        className="stack rt-section"
        data-testid="routes-section"
        {...(view ? { "data-rt-view": view } : {})}
      >
        {view === "list" ? (
          <PageHeading
            eyebrow={pageEyebrow}
            title={REPAIR_PROJECTS_PAGE_TITLE}
            description={REPAIR_PROJECTS_PAGE_DESCRIPTION}
          />
        ) : null}
        <RtTopTabs
          active={activeTopTab}
          showPeopleTab={peopleTab}
          hideLeadOnlyTabs={hideLeadOnlyTabs}
          purchasesTodoCount={purchasesTodoCount}
          tasksTodoCount={tasksTodoCount}
        />
        {children}
      </div>
    </>
  );
}