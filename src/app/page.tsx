import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SessionGate } from "@/components/auth/SessionGate";
import { PartnerWelcome } from "@/components/registration/PartnerWelcome";
import { fetchRegistrationCapabilitiesServer } from "@/lib/registration/capabilities-server";
import { HomeDashboard } from "@/components/home/HomeDashboard";
import { PageHeading } from "@/components/ui/PageHeading";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { countNeedsMyResponse } from "@/lib/partnership-rules";
import { fetchRemcardUpstream } from "@/lib/remcard-server";
import type { CabinetReadiness } from "@/lib/cabinet-readiness";
import { hasPendingLoginConsents } from "@/lib/cabinet-readiness";
import { getSessionUser } from "@/lib/session";
import type { PartnershipListResponse } from "@/lib/types";
import type { CabinetUiPreferencesResponse } from "@/lib/cabinet-ui-preferences-types";
import { resolveActiveAgentRootRedirect, isActiveAgentCabinetContext, enrichCabinetUiPreferencesForShell } from "@/lib/agent-nav/root-destination";
import { shouldDeferPersonalAgentPilotForOrgWorkplace } from "@/lib/agent-nav/pilot-workplace-gate";
import { fetchSpecialistR06GateServer } from "@/lib/specialist-r06/serverGate";
import { shouldRenderSpecialistHome } from "@/lib/specialist-home/gate";
import { SpecialistHomeDashboard } from "@/components/home/SpecialistHomeDashboard";
import {
  businessHomeNavContextFromPresentation,
  businessOwnerHomePartnerType,
  shouldRenderBusinessOwnerHome,
} from "@/lib/business-home/gate";
import { BusinessOwnerHomeDashboard } from "@/components/home/BusinessOwnerHomeDashboard";
import { resolveCabinetNavMode } from "@/lib/cabinet-nav/mode";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { resolveCabinetPresentationBlock } from "@/lib/cabinet-presentation/access-block";
import { CabinetPresentationBlockView } from "@/components/layout/CabinetPresentationBlock";
import { resolveBusinessHomeSurfaceMode } from "@/lib/business-home/access";
import { shouldDeferPersonalSpecialistHome } from "@/lib/business-home/home-dispatch";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";
import { shouldOmitGenericHomePageHeading } from "@/lib/home/partner-order-home-page";

export const dynamic = "force-dynamic";

export default async function HomePage(
  props: {
    searchParams?: Promise<{ reason?: string; invite?: string; returnTo?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const cookieHeader = (await headers()).get("cookie");
  const user = await getSessionUser();
  if (!user) {
    const registrationCaps = await fetchRegistrationCapabilitiesServer(cookieHeader);
    if (registrationCaps.welcomeEnabled && registrationCaps.agentRegistrationPathEnabled) {
      return (
        <PartnerWelcome
          inviteToken={searchParams?.invite ?? null}
          returnTo={searchParams?.returnTo ?? null}
        />
      );
    }
    return <SessionGate reason={searchParams?.reason} />;
  }
  if (user.isBlocked) {
    return <SessionGate reason="blocked" />;
  }
  // Staff access is independent of partner PRO onboarding and consents.
  // Use the effective authenticated user, including delegated test sessions.
  if (user.staffRole === "OWNER" || user.staffRole === "ADMIN") {
    redirect("/admin/overview");
  }
  const readinessResult = await fetchRemcardUpstream<CabinetReadiness>(
    "/api/account/cabinet-readiness",
    { headers: cookieHeader ? { cookie: cookieHeader } : undefined },
  );

  if (!readinessResult.ok) {
    return <SessionGate returnTo="/" />;
  }

  const readiness = readinessResult.data;
  if (hasPendingLoginConsents(readiness)) {
    redirect("/login?step=consents&returnTo=%2F");
  }
  if (readiness.needsProfileOnboarding) {
    redirect("/join");
  }
  if (!readiness.canAccessCabinet) {
    return <SessionGate returnTo="/" />;
  }

  const prefsResult = await fetchRemcardUpstream<CabinetUiPreferencesResponse>(
    "/api/pro/cabinet-ui-preferences",
    { headers: cookieHeader ? { cookie: cookieHeader } : undefined },
  );
  const prefsData = prefsResult.ok ? prefsResult.data : null;

  const { presentation } = await fetchCabinetPresentationServer({ user, cookieHeader });

  const homePresentationBlock = resolveCabinetPresentationBlock({
    isEmployee: readiness.isEmployee,
    presentation,
    returnTo: "/",
  });
  if (homePresentationBlock.blocked) {
    return <CabinetPresentationBlockView block={homePresentationBlock} />;
  }

  const agentRoot = resolveActiveAgentRootRedirect(prefsData, {
    prefsLoadOk: prefsResult.ok,
    presentation,
  });
  if (agentRoot) {
    redirect(agentRoot);
  }

  const homeNavMode = resolveCabinetNavMode(
    user,
    businessHomeNavContextFromPresentation(presentation),
  );
  if (homeNavMode === "agent") {
    redirect("/certificates");
  }

  const enrichedPrefs = prefsData ? enrichCabinetUiPreferencesForShell(prefsData) : null;
  const isAgentCabinet = Boolean(
    enrichedPrefs &&
      isActiveAgentCabinetContext(enrichedPrefs) &&
      !shouldDeferPersonalAgentPilotForOrgWorkplace(presentation),
  );

  const businessOwnerHome = shouldRenderBusinessOwnerHome(
    user,
    businessHomeNavContextFromPresentation(presentation),
  );
  const businessPartnerType = businessOwnerHome
    ? businessOwnerHomePartnerType(user, presentation.workplacePartnerType)
    : null;

  if (businessOwnerHome && businessPartnerType) {
    const eyebrow = businessPartnerType === "STORE" ? "Магазин" : "Компания";
    const homeSurface = resolveBusinessHomeSurfaceMode(presentation);
    const omitGenericHeading = shouldOmitGenericHomePageHeading(presentation.cabinetVariant);
    return (
      <CabinetShell returnTo="/">
        {omitGenericHeading ? null : (
          <PageHeading
            eyebrow={eyebrow}
            title="Ваш кабинет"
            description="Начните с того, что нужно вам сегодня."
          />
        )}
        <BusinessOwnerHomeDashboard
          partnerType={businessPartnerType}
          showDoorCalculatorEntry={doorCalculatorFeatureVisible(presentation)}
          homeAccessMode={
            homeSurface === "org-staff-template" ? "org-staff-view" : "owner-operating"
          }
          teamActionsEnabled={
            homeSurface !== "org-staff-template" ||
            Boolean(presentation.proContext?.teamCapabilities?.canOpenTeamSection)
          }
          needsProfileCompletion={
            homeSurface === "org-staff-template" ? false : readiness.needsProfileCompletion
          }
          catalogStatus={
            homeSurface === "org-staff-template"
              ? null
              : readiness.catalogStatus ?? user.catalogStatus
          }
        />
      </CabinetShell>
    );
  }

  if (presentation.workplaceKind === "MASTER" && presentation.workplaceKindSource === "employer-context") {
    return (
      <CabinetShell returnTo="/">
        <PageHeading
          eyebrow="Специалист"
          title="Ваш кабинет"
          description="Начните с того, что нужно вам сегодня."
        />
        <SpecialistHomeDashboard needsProfileCompletion={false} catalogStatus={null} employeeView />
      </CabinetShell>
    );
  }

  const specialistR06Gate = await fetchSpecialistR06GateServer(cookieHeader);
  const specialistHome =
    !shouldDeferPersonalSpecialistHome(user, presentation) &&
    shouldRenderSpecialistHome(user, specialistR06Gate, { isAgentCabinet });

  if (specialistHome) {
    const omitGenericHeading = shouldOmitGenericHomePageHeading(presentation.cabinetVariant);
    return (
      <CabinetShell returnTo="/">
        {omitGenericHeading ? null : (
          <PageHeading
            eyebrow="Специалист"
            title="Ваш кабинет"
            description="Начните с того, что нужно вам сегодня."
          />
        )}
        <SpecialistHomeDashboard
          needsProfileCompletion={readiness.needsProfileCompletion}
          catalogStatus={readiness.catalogStatus ?? user.catalogStatus}
        />
      </CabinetShell>
    );
  }

  const listResult = await fetchRemcardUpstream<PartnershipListResponse>("/api/partnership/list", {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });

  const partnerships = listResult.ok ? listResult.data.partnerships : [];
  const incomingCount = countNeedsMyResponse(partnerships, user.id);

  return (
    <CabinetShell returnTo="/">
      <PageHeading
        eyebrow="RemCard PROF"
        title="Моя главная"
        description="Обзор партнёрств и быстрые переходы к основным разделам кабинета."
      />
      <HomeDashboard
        user={user}
        partnerships={partnerships}
        incomingCount={incomingCount}
        needsProfileCompletion={readiness.needsProfileCompletion}
        catalogStatus={readiness.catalogStatus ?? user.catalogStatus}
      />
    </CabinetShell>
  );
}
