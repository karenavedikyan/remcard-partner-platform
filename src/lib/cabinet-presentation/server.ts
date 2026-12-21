import {
  cabinetVariantManualIdFromProfile,
  cabinetVariantProfileFromProfileResponse,
  resolveEffectiveCabinetVariant,
} from "@/lib/cabinet-variants";
import { fetchRemcardUpstream } from "@/lib/remcard-server";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { AuthUser, ProProfileResponse } from "@/lib/types";
import { resolveCabinetPresentation } from "./resolve";
import { validateProContextSnapshot } from "./validate";
import type { CabinetPresentationSnapshot } from "./types";

export type FetchCabinetPresentationResult = {
  presentation: CabinetPresentationSnapshot;
};

export async function fetchCabinetPresentationServer(input: {
  user: AuthUser;
  cookieHeader: string | null | undefined;
}): Promise<FetchCabinetPresentationResult> {
  const headers = input.cookieHeader ? { cookie: input.cookieHeader } : undefined;
  const [contextResult, profileResult] = await Promise.all([
    fetchRemcardUpstream<ProContextSnapshot>("/api/pro/context", { headers }),
    input.user.role === "PRO"
      ? fetchRemcardUpstream<ProProfileResponse>("/api/pro/profile", { headers })
      : Promise.resolve({ ok: false as const, status: 0, data: null }),
  ]);
  const contextReady =
    contextResult.ok &&
    (contextResult.data?.role?.trim()
      ? validateProContextSnapshot(contextResult.data).ok
      : false);
  const presentation = resolveCabinetPresentation({
    user: input.user,
    proContext: contextResult.ok ? contextResult.data : null,
    contextReady,
    contextHttpStatus: contextResult.ok ? 200 : contextResult.status,
  });

  let cabinetVariant: CabinetPresentationSnapshot["cabinetVariant"] = null;
  if (profileResult.ok && profileResult.data) {
    cabinetVariant = resolveEffectiveCabinetVariant({
      manualVariantId: cabinetVariantManualIdFromProfile(profileResult.data),
      profile: cabinetVariantProfileFromProfileResponse({
        user: input.user,
        workplacePartnerType: presentation.workplacePartnerType,
        profile: profileResult.data,
      }),
    });
  }

  return {
    presentation: {
      ...presentation,
      cabinetVariant,
    },
  };
}
