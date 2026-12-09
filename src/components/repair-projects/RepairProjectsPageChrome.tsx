"use client";

import type { ReactNode } from "react";
import {
  REPAIR_PROJECTS_PAGE_DESCRIPTION,
  REPAIR_PROJECTS_PAGE_TITLE,
} from "@/lib/repair-projects/copy";
import { RtTopTabs, type RtTopTabKey } from "@/components/repair-projects/RtTopTabs";
import { PageHeading } from "@/components/ui/PageHeading";

type Props = {
  pageEyebrow: string;
  activeTopTab: RtTopTabKey;
  purchasesTodoCount?: number;
  tasksTodoCount?: number;
  view?: string;
  children: ReactNode;
};

/** Общая шапка раздела «Проекты» + верхние вкладки (как в прототипе, стр. 181). */
export function RepairProjectsPageChrome({
  pageEyebrow,
  activeTopTab,
  purchasesTodoCount,
  tasksTodoCount,
  view,
  children,
}: Props) {
  return (
    <>
      <PageHeading
        eyebrow={pageEyebrow}
        title={REPAIR_PROJECTS_PAGE_TITLE}
        description={REPAIR_PROJECTS_PAGE_DESCRIPTION}
      />
      <div
        className="stack rt-section"
        data-testid="routes-section"
        {...(view ? { "data-rt-view": view } : {})}
      >
        <RtTopTabs
          active={activeTopTab}
          purchasesTodoCount={purchasesTodoCount}
          tasksTodoCount={tasksTodoCount}
        />
        {children}
      </div>
    </>
  );
}