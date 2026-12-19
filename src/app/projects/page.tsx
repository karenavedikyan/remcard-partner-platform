import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { buildSiteLinkMetadata } from "@/lib/site-opengraph";
import { buildProjectsTransferPageMetadata } from "@/lib/link-preview-page-metadata";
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

type PageProps = {
  searchParams: Promise<{ transfer?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const transferMeta = await buildProjectsTransferPageMetadata(params.transfer);
  return transferMeta ?? buildSiteLinkMetadata("/");
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const returnPath = params.transfer
    ? `/projects?transfer=${encodeURIComponent(params.transfer)}`
    : "/projects";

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
          <RepairProjectsListWorkspace pageEyebrow={pageEyebrow} />
        </Suspense>
      ) : (
        <RepairProjectsUnavailable pageEyebrow={pageEyebrow} />
      )}
    </CabinetShell>
  );
}
