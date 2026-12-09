"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RepairProjectPurchasesBoard } from "@/components/repair-projects/purchases/RepairProjectPurchasesBoard";
import { RtTopTabs } from "@/components/repair-projects/RtTopTabs";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import {
  REPAIR_PROJECTS_PAGE_DESCRIPTION,
  REPAIR_PROJECTS_PAGE_TITLE,
} from "@/lib/repair-projects/copy";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { PageHeading } from "@/components/ui/PageHeading";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsPurchasesWorkspace({ pageEyebrow }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectFilter = searchParams.get("projectId") ?? "";
  const stageFilter = searchParams.get("stageL1Id") ?? "";
  const [data, setData] = useState<RepairProjectListResponse | null>(null);
  const [say, setSay] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await fetchRepairProjects());
    } catch {
      setSay("Не удалось загрузить проекты");
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    void load();
  }, [load]);

  const onFiltersChange = (next: { projectId?: string; stageL1Id?: string }) => {
    const q = new URLSearchParams();
    if (next.projectId) q.set("projectId", next.projectId);
    if (next.stageL1Id) q.set("stageL1Id", next.stageL1Id);
    const s = q.toString();
    router.replace(s ? `?${s}` : "?", { scroll: false });
  };

  return (
    <>
      <PageHeading
        eyebrow={pageEyebrow}
        title={REPAIR_PROJECTS_PAGE_TITLE}
        description={REPAIR_PROJECTS_PAGE_DESCRIPTION}
      />
      <RepairProjectSay>{say}</RepairProjectSay>
      <div className="stack rt-section" data-testid="routes-section" data-rt-view="buys">
        <RtTopTabs
          active="buys"
          purchasesTodoCount={data?.purchasesTodoCount}
          tasksTodoCount={data?.myTasksTodoCount}
        />
        <RepairProjectPurchasesBoard
          mode="all"
          projects={data?.projects ?? []}
          projectFilter={projectFilter}
          stageFilter={stageFilter}
          onFiltersChange={onFiltersChange}
          onSay={setSay}
        />
      </div>
    </>
  );
}