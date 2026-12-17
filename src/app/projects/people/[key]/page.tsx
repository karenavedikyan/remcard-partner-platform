import { headers } from "next/headers";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { RepairProjectsPersonWorkspace } from "@/components/repair-projects/RepairProjectsPersonWorkspace";
import { RepairProjectsUnavailable } from "@/components/repair-projects/RepairProjectsUnavailable";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { repairProjectsNavVisible } from "@/lib/repair-projects/access";
import { repairProjectsPageEyebrow } from "@/lib/repair-projects/copy";
import { requireProPageUser } from "@/lib/session";
import "@/components/repair-projects/repair-projects.global.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ key: string }>;
};

export default async function ProjectsPersonPage({ params }: Props) {
  const { key: keyParam } = await params;
  const personKey = decodeURIComponent(keyParam);
  const returnPath = `/projects/people/${encodeURIComponent(personKey)}`;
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
        <RepairProjectsPersonWorkspace pageEyebrow={pageEyebrow} personKey={personKey} />
      ) : (
        <RepairProjectsUnavailable pageEyebrow={pageEyebrow} />
      )}
    </CabinetShell>
  );
}