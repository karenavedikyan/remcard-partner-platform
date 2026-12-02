import { redirect } from "next/navigation";
import { OnboardingJoinRedirect } from "@/components/auth/OnboardingJoinRedirect";
import { sanitizeReturnTo } from "@/lib/auth-flow";
import { resolveOnboardingPageAction } from "@/lib/registration/onboarding-page-route";
import { fetchRemcardUpstream, getAuthMeServer } from "@/lib/remcard-server";
import type { CabinetReadiness } from "@/lib/cabinet-readiness";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

/**
 * Legacy /onboarding URL: never renders the old partner registration form.
 * - no session → /login
 * - needs profile → client redirect to /join or join finish (local draft + consent handoff)
 * - profile ready + pending login consents → /login?step=consents
 * - ready profile → cabinet / safe returnTo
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
    const action = resolveOnboardingPageAction(readinessResult.data, safeReturn);
    if (action.type === "join_redirect") {
      return <OnboardingJoinRedirect />;
    }
    if (action.type === "consents") {
      redirect(
        `/login?${new URLSearchParams({
          step: "consents",
          returnTo: action.returnTo,
        }).toString()}`,
      );
    }
    if (action.type === "cabinet") {
      redirect(action.href);
    }
    redirect("/");
  }

  return <OnboardingJoinRedirect />;
}
