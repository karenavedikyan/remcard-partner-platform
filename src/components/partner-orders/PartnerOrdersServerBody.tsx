import { headers } from "next/headers";
import { PartnerOrdersUnavailable } from "@/components/partner-orders/PartnerOrdersUnavailable";
import {
  PartnerOrdersWorkspace,
  type PartnerOrdersScreen,
} from "@/components/partner-orders/PartnerOrdersWorkspace";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { partnerOrdersCabinetVariantFromEffective } from "@/lib/partner-orders/resolve-variant";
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
  const { presentation } = await fetchCabinetPresentationServer({ user, cookieHeader });
  const variant = partnerOrdersCabinetVariantFromEffective(presentation.cabinetVariant);

  if (!variant) {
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