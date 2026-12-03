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

/** Absolute deep link `/partners?terms=<id>` for a request/invite. */
export function partnershipTermsCabinetUrl(partnershipId: string): string {
  const id = partnershipId.trim();
  if (!id) return partnershipInvitePartnersUrl();
  return `${getAppUrl()}/partners?terms=${encodeURIComponent(id)}`;
}

export function resolvePartnershipTermsCabinetUrl(opts: {
  cabinetUrl?: string | null;
  partnershipId?: string | null;
}): string {
  const trimmed = opts.cabinetUrl?.trim();
  if (trimmed) return trimmed;
  const id = opts.partnershipId?.trim();
  if (id) return partnershipTermsCabinetUrl(id);
  return partnershipInvitePartnersUrl();
}

export type BuildPartnershipRequestTermsShareTextInput = {
  inviterName: string;
  terms: readonly InviteShareTerm[];
  restrictions?: InviteShareRestrictions | null;
  cabinetUrl?: string | null;
};

/**
 * Ready-to-copy message after «Рекомендовать» with own terms
 * (link `/partners?terms=<id>`).
 */
export function buildPartnershipRequestTermsShareText(
  input: BuildPartnershipRequestTermsShareTextInput,
): string {
  const inviter = input.inviterName.trim() || "RemCard";
  const link = resolvePartnershipInviteCabinetUrl(input.cabinetUrl);
  const offered = input.terms.filter((term) => term.category && !term.isExcluded);

  const parts: string[] = [
    `Здравствуйте! ${inviter} предлагает вам условия для рекомендаций в RemCard.`,
  ];

  if (offered.length > 0) {
    const rateLines = offered.map((term) => {
      const label = term.categoryLabel?.trim() || categoryLabel(term.category);
      return `${label}: ${term.storePercent}%`;
    });
    const rateBlock = [...rateLines];
    if (input.restrictions) {
      rateBlock.push(
        `Срок скидки: ${input.restrictions.validityDays} дн. Покупок: ${input.restrictions.purchaseLimit}.`,
      );
    }
    parts.push(rateBlock.join("\n"));
  }

  parts.push(
    "Откройте ссылку, посмотрите условия и подтвердите или предложите свои. Повторная регистрация не нужна.",
  );
  parts.push(link);

  return parts.join("\n\n");
}

export type BuildPartnershipRequestAwaitingTermsShareTextInput = {
  inviterName: string;
  cabinetUrl?: string | null;
};

/**
 * Ready-to-copy message for an outgoing request that waits for the partner’s terms
 * (no rates on our side yet; link `/partners?terms=<id>`).
 */
export function buildPartnershipRequestAwaitingTermsShareText(
  input: BuildPartnershipRequestAwaitingTermsShareTextInput,
): string {
  const inviter = input.inviterName.trim() || "RemCard";
  const link = resolvePartnershipInviteCabinetUrl(input.cabinetUrl);
  return [
    `Здравствуйте! ${inviter} хочет рекомендовать вас клиентам в RemCard и ждёт, какие условия вы дадите. Откройте ссылку, укажите условия и подтвердите. Повторная регистрация не нужна.`,
    link,
  ].join(" ");
}
