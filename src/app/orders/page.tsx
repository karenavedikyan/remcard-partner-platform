import type { Metadata } from "next";
import { headers } from "next/headers";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { PartnerOrdersUnavailable } from "@/components/partner-orders/PartnerOrdersUnavailable";
import { PartnerOrdersWorkspace } from "@/components/partner-orders/PartnerOrdersWorkspace";
import { buildSiteLinkMetadata } from "@/lib/site-opengraph";
import { resolvePartnerOrdersCabinetVariant } from "@/lib/partner-orders/resolve-variant";
import type { PartnerOrderVariantId } from "@/lib/partner-orders/types";
import { fetchRemcardUpstream } from "@/lib/remcard-server";
import type { ProProfileResponse } from "@/lib/types";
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

  const cookieHeader = (await headers()).get("cookie");
  const profileResult = await fetchRemcardUpstream<ProProfileResponse>("/api/pro/profile", {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });
  const specializations = profileResult.ok ? profileResult.data.user.specializations : [];
  const partnerType = profileResult.ok
    ? profileResult.data.user.partnerType
    : (user.partnerType ?? null);

  const variant = resolvePartnerOrdersCabinetVariant({
    partnerType,
    specializations,
  });

  return (
    <CabinetShell returnTo={returnPath}>
      {variant && isOrdersVariantId(variant.id) ? (
        <PartnerOrdersWorkspace variant={variant} variantId={variant.id} />
      ) : (
        <PartnerOrdersUnavailable />
      )}
    </CabinetShell>
  );
}

function isOrdersVariantId(id: string): id is PartnerOrderVariantId {
  return id === "c2" || id === "c4" || id === "c5";
}