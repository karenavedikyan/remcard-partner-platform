import { Suspense } from "react";
import { headers } from "next/headers";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { RepairProjectMaterialRequestPage } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestPage";
import { RepairProjectsUnavailable } from "@/components/repair-projects/RepairProjectsUnavailable";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { repairProjectsNavVisible } from "@/lib/repair-projects/access";
import { repairProjectsPageEyebrow } from "@/lib/repair-projects/copy";
import { requireProPageUser } from "@/lib/session";
import "@/components/repair-projects/repair-projects.global.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string; stageL1Id: string }>;
  searchParams: Promise<{ from?: string; view?: string }>;
};

export default async function MaterialRequestPage({ params, searchParams }: Props) {
  const { id, stageL1Id } = await params;
  const { from, view } = await searchParams;
  const returnPath = `/projects/${id}/stages/${stageL1Id}/request`;
  const user = await requireProPageUser(returnPath);
  if (!user) {
    return <SessionGate reason="session" returnTo={returnPath} />;
  }

  const cookieHeader = (await headers()).get("cookie");
  const { presentation } = await fetchCabinetPresentationServer({ user, cookieHeader });
  const allowed = repairProjectsNavVisible(presentation);
  const pageEyebrow = repairProjectsPageEyebrow(presentation.navMode);

  return (
    <CabinetShell returnTo={returnPath}>
      {allowed ? (
        <Suspense fallback={null}>
          <RepairProjectMaterialRequestPage
            projectId={id}
            stageL1Id={stageL1Id}
            from={from}
            view={view === "replies" ? "replies" : undefined}
          />
        </Suspense>
      ) : (
        <RepairProjectsUnavailable pageEyebrow={pageEyebrow} />
      )}
    </CabinetShell>
  );
}