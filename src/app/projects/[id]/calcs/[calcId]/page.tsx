import { Suspense } from "react";
import { headers } from "next/headers";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { RepairProjectCalcWorkspace } from "@/components/repair-projects/calc/RepairProjectCalcWorkspace";
import { RepairProjectsUnavailable } from "@/components/repair-projects/RepairProjectsUnavailable";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { repairProjectsNavVisible } from "@/lib/repair-projects/access";
import { repairProjectsPageEyebrow } from "@/lib/repair-projects/copy";
import { requireProPageUser } from "@/lib/session";
import "@/components/repair-projects/repair-projects.global.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string; calcId: string }>;
};

export default async function ProjectCalcPage({ params }: Props) {
  const { id, calcId } = await params;
  const returnPath = `/projects/${id}/calcs/${calcId}`;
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
          <RepairProjectCalcWorkspace projectId={id} calcId={calcId} />
        </Suspense>
      ) : (
        <RepairProjectsUnavailable pageEyebrow={pageEyebrow} />
      )}
    </CabinetShell>
  );
}