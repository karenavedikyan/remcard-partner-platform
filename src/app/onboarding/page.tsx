import { redirect } from "next/navigation";
import { OnboardingJoinRedirect } from "@/components/auth/OnboardingJoinRedirect";
import { sanitizeReturnTo } from "@/lib/auth-flow";
import { fetchRemcardUpstream, getAuthMeServer } from "@/lib/remcard-server";
import type { CabinetReadiness } from "@/lib/cabinet-readiness";
import { hasPendingLoginConsents } from "@/lib/cabinet-readiness";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

/**
 * Legacy /onboarding URL: never renders the old partner registration form.
 * - no session → /login
 * - ready profile → cabinet / safe returnTo
 * - needs profile → client redirect to /join or join finish (local draft)
 */
export default async function OnboardingPage(
  props: {
    searchParams?: Promise<{ returnTo?: string; partnerType?: string }>;
  },
) {
  const searchParams = await props.searchParams;
  const safeReturn = sanitizeReturnTo(searchParams?.returnTo);
  const cookieHeader = (await headers()).get("cookie");
  const auth = await getAuthMeServer(cookieHeader);
  if (!auth.ok || !auth.data.user) {
    redirect(`/login?returnTo=${encodeURIComponent("/join")}`);
  }
  if (auth.data.user.isBlocked) {
    redirect("/?reason=blocked");
  }

  const readinessResult = await fetchRemcardUpstream<CabinetReadiness>(
    "/api/account/cabinet-readiness",
    { headers: cookieHeader ? { cookie: cookieHeader } : undefined },
  );

  if (readinessResult.ok) {
    const readiness = readinessResult.data;
    if (hasPendingLoginConsents(readiness)) {
      redirect(
        `/login?${new URLSearchParams({
          step: "consents",
          returnTo: safeReturn ?? "/join",
        }).toString()}`,
      );
    }
    if (!readiness.needsProfileOnboarding) {
      if (readiness.canAccessCabinet) {
        redirect(safeReturn ?? "/");
      }
      redirect("/");
    }
  }

  return <OnboardingJoinRedirect />;
}
