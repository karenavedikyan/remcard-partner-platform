import type { BlockedPartner, BlockedPartnerNextStep } from "@/lib/certificate-types";
import {
  CERT_PICKER_ACTION_LABEL,
  blockedPartnerAction,
} from "@/lib/certificate-partner-picker-ui";

export function blockedPartnerHref(partner: BlockedPartner, inviteHref: string): string {
  if (partner.nextStep === "invite_reciprocal" || partner.nextStep === "reinvite") {
    return inviteHref;
  }
  const rowId = partner.partnershipId ?? partner.reversePartnershipId;
  return rowId ? `/partners?terms=${encodeURIComponent(rowId)}` : "/partners";
}

/** @deprecated Prefer CertificatePartnerPicker — kept for href/label helpers in tests. */
export function blockedPartnerActionLabel(nextStep: BlockedPartnerNextStep): string | null {
  const action = blockedPartnerAction(nextStep);
  return action ? CERT_PICKER_ACTION_LABEL[action] : null;
}

/** Partners that exist but cannot receive your certificates yet — use CertificatePartnerPicker. */
export function BlockedPartnersNotice(_props: {
  partners: BlockedPartner[];
  programIncomplete?: unknown[];
  inviteHref: string;
}) {
  return null;
}
