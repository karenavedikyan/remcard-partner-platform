"use client";

import { RepairProjectPurchasesBoard } from "@/components/repair-projects/purchases/RepairProjectPurchasesBoard";
import type { RepairProjectViewer } from "@/lib/repair-projects/detail-types";

type Props = {
  projectId: string;
  viewer: RepairProjectViewer;
  onSay?: (message: string | null) => void;
};

export function RepairProjectDetailPurchasesTab({ projectId, viewer, onSay }: Props) {
  return (
    <div className="stack rt-tabbody" data-testid="rt-tab-body-buy">
      <RepairProjectPurchasesBoard
        mode="project"
        projectId={projectId}
        projectViewerRole={viewer.role ?? undefined}
        onSay={onSay}
      />
    </div>
  );
}