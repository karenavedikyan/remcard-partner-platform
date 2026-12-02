import type { CabinetReadiness } from "@/lib/cabinet-readiness";
import { hasPendingLoginConsents } from "@/lib/cabinet-readiness";

export type OnboardingPageAction =
  | { type: "join_redirect" }
  | { type: "consents"; returnTo: string }
  | { type: "cabinet"; href: string }
  | { type: "home" };

/**
 * Order matters: new partners with needsProfileOnboarding must enter /join
 * (or finish via local draft) before any /login?step=consents screen.
 * Consents on login apply only when the profile is already shaped.
 */
export function resolveOnboardingPageAction(
  readiness: CabinetReadiness,
  safeReturn: string | null,
): OnboardingPageAction {
  if (readiness.needsProfileOnboarding) {
    return { type: "join_redirect" };
  }
  if (hasPendingLoginConsents(readiness)) {
    return { type: "consents", returnTo: safeReturn ?? "/join" };
  }
  if (readiness.canAccessCabinet) {
    return { type: "cabinet", href: safeReturn ?? "/" };
  }
  return { type: "home" };
}
