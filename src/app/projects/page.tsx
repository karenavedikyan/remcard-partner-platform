import { Suspense } from "react";
import { headers } from "next/headers";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { RepairProjectsListWorkspace } from "@/components/repair-projects/RepairProjectsListWorkspace";
import { RepairProjectsUnavailable } from "@/components/repair-projects/RepairProjectsUnavailable";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { repairProjectsNavVisible } from "@/lib/repair-projects/access";
import { repairProjectsPageEyebrow } from "@/lib/repair-projects/copy";
import { requireProPageUser } from "@/lib/session";
import "@/components/repair-projects/repair-projects.global.css";

export const dynamic = "force-dynamic";

const RETURN_PATH = "/projects";

export default async function ProjectsPage() {
  const user = await requireProPageUser(RETURN_PATH);
  if (!user) {
    return <SessionGate reason="session" returnTo={RETURN_PATH} />;
  }

  const cookieHeader = (await headers()).get("cookie");
  const { presentation } = await fetchCabinetPresentationServer({ user, cookieHeader });
  const allowed = repairProjectsNavVisible(presentation);
  const pageEyebrow = repairProjectsPageEyebrow(presentation.navMode);

  return (
    <CabinetShell returnTo={RETURN_PATH}>
      {allowed ? (
        <Suspense fallback={null}>
          <RepairProjectsListWorkspace pageEyebrow={pageEyebrow} />
        </Suspense>
      ) : (
        <RepairProjectsUnavailable pageEyebrow={pageEyebrow} />
      )}
    </CabinetShell>
  );
}
