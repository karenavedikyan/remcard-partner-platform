import type { Metadata } from "next";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { PartnerOrdersServerBody } from "@/components/partner-orders/PartnerOrdersServerBody";
import { buildSiteLinkMetadata } from "@/lib/site-opengraph";
import { requireProPageUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildSiteLinkMetadata("/");
}

export default async function PartnerOrdersPage() {
  const returnPath = "/orders";
  const user = await requireProPageUser(returnPath);
  if (!user) {
    return <SessionGate reason="session" returnTo={returnPath} />;
  }

  return (
    <CabinetShell returnTo={returnPath}>
      <PartnerOrdersServerBody user={user} />
    </CabinetShell>
  );
}