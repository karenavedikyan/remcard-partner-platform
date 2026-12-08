import { headers } from "next/headers";
import Link from "next/link";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { RtTopTabs } from "@/components/repair-projects/RtTopTabs";
import { RepairProjectsUnavailable } from "@/components/repair-projects/RepairProjectsUnavailable";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { repairProjectsNavVisible } from "@/lib/repair-projects/access";
import { repairProjectsPageEyebrow } from "@/lib/repair-projects/copy";
import { requireProPageUser } from "@/lib/session";
import { Panel } from "@/components/ui/Panel";
import "@/components/repair-projects/repair-projects.global.css";

export const dynamic = "force-dynamic";

const RETURN_PATH = "/projects/tasks";

export default async function ProjectsTasksPage() {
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
        <div className="stack rt-section">
          <RtTopTabs active="tasks" />
          <Panel>
            <p className="muted">Раздел «Мои задачи» подключается отдельной задачей.</p>
            <Link href="/projects" className="linkbtn">
              К проектам
            </Link>
          </Panel>
        </div>
      ) : (
        <RepairProjectsUnavailable pageEyebrow={pageEyebrow} />
      )}
    </CabinetShell>
  );
}