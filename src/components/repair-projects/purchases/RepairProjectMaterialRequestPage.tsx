"use client";

import { useEffect, useState } from "react";
import { RepairProjectMaterialRequestWorkspace } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace";
import { RepairProjectDetailSkeleton } from "@/components/repair-projects/RepairProjectDetailSkeleton";
import { fetchRepairProjectDetail } from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import {
  repairProjectPath,
  repairProjectStagePath,
  REPAIR_PROJECTS_PURCHASES_HREF,
} from "@/lib/repair-projects/routes";

type Props = {
  projectId: string;
  stageL1Id: string;
  from?: string;
  view?: "replies";
};

export function RepairProjectMaterialRequestPage({
  projectId,
  stageL1Id,
  from,
  view,
}: Props) {
  const [detail, setDetail] = useState<RepairProjectDetailResponse | null>(null);
  const stage = detail?.r.stages.find((s) => s.stageL1Id === stageL1Id);

  useEffect(() => {
    void fetchRepairProjectDetail(projectId).then(setDetail).catch(() => setDetail(null));
  }, [projectId]);

  const back =
    from === "all"
      ? { label: "Покупки", href: REPAIR_PROJECTS_PURCHASES_HREF }
      : from === "project"
        ? { label: `${detail?.r.name ?? "Проект"} · покупки`, href: repairProjectPath(projectId, "buy") }
        : {
            label: `${stage?.name ?? "Этап"} · покупки`,
            href: repairProjectStagePath(projectId, stageL1Id, "buy"),
          };

  if (!detail) {
    return <RepairProjectDetailSkeleton />;
  }

  return (
    <div className="stack rt-section" data-rt-view="request">
      <RepairProjectMaterialRequestWorkspace
        projectId={projectId}
        stageL1Id={stageL1Id}
        detail={detail}
        backLabel={back.label}
        backHref={back.href}
        initialView={view === "replies" ? "replies" : "form"}
      />
    </div>
  );
}