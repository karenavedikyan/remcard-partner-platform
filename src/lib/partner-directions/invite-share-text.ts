import { categoryLabel } from "@/lib/partnership-labels";
import { getAppUrl } from "@/lib/config";
import type { InviteTermInput } from "@/lib/types";

export type InviteShareTerm = Pick<InviteTermInput, "category" | "storePercent" | "isExcluded"> & {
  categoryLabel?: string;
};

export type InviteShareRestrictions = {
  validityDays: number;
  purchaseLimit: number;
};

export type BuildPartnershipInviteShareTextInput = {
  partnerName: string;
  inviterName: string;
  terms: readonly InviteShareTerm[];
  restrictions?: InviteShareRestrictions | null;
  note?: string | null;
  /** Absolute cabinet URL from POST /api/partnership/invite; omit to use the partners section. */
  cabinetUrl?: string | null;
};

/** Fallback when the invite response has no cabinetUrl (older backends). */
export function partnershipInvitePartnersUrl(): string {
  return `${getAppUrl()}/partners`;
}

export function resolvePartnershipInviteCabinetUrl(cabinetUrl?: string | null): string {
  const trimmed = cabinetUrl?.trim();
  return trimmed || partnershipInvitePartnersUrl();
}

/**
 * Ready-to-copy message for the «Приглашение отправлено» share block
 * (prototype invitationShareBlock).
 */
export function buildPartnershipInviteShareText(
  input: BuildPartnershipInviteShareTextInput,
): string {
  const partner = input.partnerName.trim() || "Партнёр";
  const inviter = input.inviterName.trim() || "RemCard";
  const link = resolvePartnershipInviteCabinetUrl(input.cabinetUrl);
  const offered = input.terms.filter((term) => term.category && !term.isExcluded);

  const parts: string[] = [
    `Здравствуйте, ${partner}! ${inviter} приглашает вас к сотрудничеству в RemCard.`,
  ];

  if (offered.length > 0) {
    const rateLines = offered.map((term) => {
      const label = term.categoryLabel?.trim() || categoryLabel(term.category);
      return `${label}: ${term.storePercent}%`;
    });
    const rateBlock = ["Предлагаю такие условия за рекомендации:", ...rateLines];
    if (input.restrictions) {
      rateBlock.push(
        `Срок скидки: ${input.restrictions.validityDays} дн. Покупок: ${input.restrictions.purchaseLimit}.`,
      );
    }
    parts.push(rateBlock.join("\n"));
  } else {
    parts.push("Предлагаю обсудить условия сотрудничества.");
  }

  const note = input.note?.trim();
  if (note) {
    parts.push(note);
  }

  parts.push(
    "Приглашение уже ждёт вас в кабинете: войдите в RemCard и откройте раздел «Партнёры» → «Входящие». Повторная регистрация не нужна.",
  );
  parts.push(link);

  return parts.join("\n\n");
}
