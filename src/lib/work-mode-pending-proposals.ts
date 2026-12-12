import { submitTaxonomyProposal } from "@/lib/taxonomy-proposal-api";
import { cleanTaxonomyProposalText } from "@/lib/taxonomy-proposal-normalize";
import type { WorkModePendingProposal } from "@/lib/work-mode-picker";

/** After регистрации или в профиле — мягко, без прерывания основного сценария. */
export async function submitWorkModePendingProposals(
  proposals: WorkModePendingProposal[],
): Promise<void> {
  for (const proposal of proposals) {
    try {
      await submitTaxonomyProposal({
        kind: "SERVICE",
        name: cleanTaxonomyProposalText(proposal.label),
      });
    } catch {
      // intentionally soft
    }
  }
}