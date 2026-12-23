import { headers } from "next/headers";
import { PartnerOrdersUnavailable } from "@/components/partner-orders/PartnerOrdersUnavailable";
import {
  PartnerOrdersWorkspace,
  type PartnerOrdersScreen,
} from "@/components/partner-orders/PartnerOrdersWorkspace";
import { resolvePartnerOrdersCabinetVariant } from "@/lib/partner-orders/resolve-variant";
import { isPartnerOrderVariantId } from "@/lib/partner-orders/types";
import { fetchRemcardUpstream } from "@/lib/remcard-server";
import type { ProProfileResponse } from "@/lib/types";
import type { AuthUser } from "@/lib/types";

type PartnerOrdersServerBodyProps = {
  user: AuthUser;
  initialScreen?: PartnerOrdersScreen;
  createListHref?: string;
};

export async function PartnerOrdersServerBody({
  user,
  initialScreen,
  createListHref,
}: PartnerOrdersServerBodyProps) {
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

  if (!variant || !isPartnerOrderVariantId(variant.id)) {
    return <PartnerOrdersUnavailable />;
  }

  return (
    <PartnerOrdersWorkspace
      variant={variant}
      variantId={variant.id}
      initialScreen={initialScreen}
      createListHref={createListHref}
    />
  );
}