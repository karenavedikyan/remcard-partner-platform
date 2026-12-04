import type { SearchRole } from "@/lib/partnership-rules";
import { shouldShowAgentPublishedTermsForSearch } from "@/lib/partnership-rules";
import type { ProProfileUser } from "@/lib/types";
import { isAgentCooperationInviter } from "@/lib/partnership-agent-inviter";

type SearchActor = Pick<ProProfileUser, "partnerType" | "partnerActivities" | "role">;

/**
 * Public receiving-policy chips in partner search (duration / purchase count when % gate is off).
 * Certificate program summary (% + policy) visibility uses
 * {@link shouldShowPartnerCertificateProgramSummaryInPartnerSearch} for all eligible recommenders.
 */
export function shouldShowPublicCertificatePolicyInPartnerSearch(
  actor: SearchActor,
  _searchRole: SearchRole,
): boolean {
  if (actor.role !== "PRO") return false;
  if (isAgentCooperationInviter(actor)) return true;
  const pt = actor.partnerType;
  return pt === "STORE" || pt === "COMPANY" || pt === "MASTER";
}

export function shouldRenderPartnerSearchInlineTermsPanel(input: {
  showAgentPublishedTerms: boolean;
  showPublicCertificatePolicy: boolean;
}): boolean {
  return input.showAgentPublishedTerms || input.showPublicCertificatePolicy;
}

/** Load and show certificate-program summary (pool %, validity, purchases) in search card and profile. */
export function shouldShowPartnerCertificateProgramSummaryInPartnerSearch(
  actor: SearchActor,
  searchRole: SearchRole,
): boolean {
  return shouldRenderPartnerSearchInlineTermsPanel({
    showAgentPublishedTerms: shouldShowAgentPublishedTermsForSearch(actor, searchRole),
    showPublicCertificatePolicy: shouldShowPublicCertificatePolicyInPartnerSearch(actor, searchRole),
  });
}

export function partnerSearchInlineTermsVariant(
  showAgentPublishedTerms: boolean,
): "agent-financial" | "public-certificate" {
  return showAgentPublishedTerms ? "agent-financial" : "public-certificate";
}