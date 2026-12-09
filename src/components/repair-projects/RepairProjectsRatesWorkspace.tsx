"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { Panel } from "@/components/ui/Panel";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsRatesWorkspace({ pageEyebrow }: Props) {
  const [data, setData] = useState<RepairProjectListResponse | null>(null);

  useEffect(() => {
    void fetchRepairProjects()
      .then(setData)
      .catch(() => setData(null));
  }, []);

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="rates"
      purchasesTodoCount={data?.purchasesTodoCount}
      tasksTodoCount={data?.myTasksTodoCount}
      view="rates"
    >
      <Panel>
        <p className="muted">Раздел «Мои расценки» подключается отдельной задачей.</p>
        <Link href="/projects" className="linkbtn">
          К проектам
        </Link>
      </Panel>
    </RepairProjectsPageChrome>
  );
}