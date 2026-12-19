"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RepairProjectPurchasesBoard } from "@/components/repair-projects/purchases/RepairProjectPurchasesBoard";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import { publishRepairProjectsListMeta } from "@/lib/repair-projects/repair-projects-viewer-mode";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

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
      const list = await fetchRepairProjects();
      publishRepairProjectsListMeta(list);
      setData(list);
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
      <RepairProjectSay>{say}</RepairProjectSay>
      <RepairProjectsPageChrome
        pageEyebrow={pageEyebrow}
        activeTopTab="buys"
        showPeopleTab={repairProjectsShowPeopleTab(data?.projects ?? [])}
        listMeta={data}
        listMetaLoading={!data}
        purchasesTodoCount={data?.purchasesTodoCount}
        tasksTodoCount={data?.myTasksTodoCount}
        view="buys"
      >
        <RepairProjectPurchasesBoard
          mode="all"
          projects={data?.projects ?? []}
          projectFilter={projectFilter}
          stageFilter={stageFilter}
          onFiltersChange={onFiltersChange}
          onSay={setSay}
        />
      </RepairProjectsPageChrome>
    </>
  );
}