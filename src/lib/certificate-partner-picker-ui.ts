import type {
  AvailablePartner,
  BlockedPartner,
  BlockedPartnerNextStep,
} from "@/lib/certificate-types";
import { displayCategoryLabel } from "@/lib/category-display";
import { formatPurchaseLimit, formatValidityDays } from "@/lib/partner-directions/direction";
import { partnerTypeLabel } from "@/lib/profile-overview-display";
import { partnerMatchesSearch } from "@/lib/specialist-certificate-create-ui";

export const CERT_PICKER_BLOCKED_PREVIEW = 3;

export type CertPickerChip =
  | "ready"
  | "missing"
  | "waiting_them"
  | "waiting_us";

export type CertPickerAction =
  | "propose"
  | "open_invite"
  | "review"
  | null;

const DELETED_NAMES = new Set(["", "удалённый пользователь", "удаленный пользователь"]);

/** Empty or ghost display names that should not get actions in the picker. */
export function isDeletedPartnerName(name: string | null | undefined): boolean {
  return DELETED_NAMES.has((name ?? "").trim().toLocaleLowerCase("ru"));
}

export function certPartnerDisplayName(name: string | null | undefined): string {
  return isDeletedPartnerName(name) ? "Партнёр удалён" : (name ?? "").trim() || "Партнёр удалён";
}

export function certPartnerMonogram(name: string | null | undefined): string {
  const title = certPartnerDisplayName(name);
  if (title === "Партнёр удалён") return "?";
  const letters = title
    .replace(/[«»"']/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toLocaleUpperCase("ru-RU"))
    .join("");
  return letters || "?";
}

export function certPartnerTypeCityLine(
  partnerType: string | null | undefined,
  city: string | null | undefined,
): string {
  const parts: string[] = [];
  if (partnerType?.trim()) parts.push(partnerTypeLabel(partnerType));
  if (city?.trim()) parts.push(city.trim());
  return parts.join(" · ");
}

/** Short agreed-terms line for a selectable partner card. */
export function certPartnerTermsSummary(partner: AvailablePartner): string {
  const policy = partner.recipientPolicy;
  if (policy) {
    const bits = [
      formatValidityDays(policy.validityDays),
      formatPurchaseLimit(policy.purchaseLimit),
    ];
    const issuable = partner.categories.filter((c) => c.issuable !== false);
    if (issuable.length === 1) {
      bits.push(displayCategoryLabel(issuable[0]!.category, issuable[0]!.categoryLabel));
    } else if (issuable.length > 1) {
      bits.push(`${issuable.length} кат.`);
    }
    return bits.join(" · ");
  }
  const issuable = partner.categories.filter((c) => c.issuable !== false);
  if (!issuable.length) return "Условия согласованы";
  const maxPool = Math.max(
    ...issuable.map((c) => (typeof c.poolPercent === "number" ? c.poolPercent : 0)),
  );
  if (issuable.length === 1) {
    return `${displayCategoryLabel(issuable[0]!.category, issuable[0]!.categoryLabel)} · до ${maxPool}%`;
  }
  return `${issuable.length} кат. · до ${maxPool}%`;
}

export function blockedPartnerChip(nextStep: BlockedPartnerNextStep): CertPickerChip {
  switch (nextStep) {
    case "review_pending":
      return "waiting_them";
    case "review_terms":
    case "resume_partnership":
      return "waiting_us";
    case "invite_reciprocal":
    case "reinvite":
    case "none":
    default:
      return "missing";
  }
}

export function blockedPartnerAction(nextStep: BlockedPartnerNextStep): CertPickerAction {
  switch (nextStep) {
    case "invite_reciprocal":
    case "reinvite":
      return "propose";
    case "review_pending":
      return "open_invite";
    case "review_terms":
    case "resume_partnership":
      return "review";
    case "none":
    default:
      return null;
  }
}

export const CERT_PICKER_CHIP_LABEL: Record<CertPickerChip, string> = {
  ready: "Условия согласованы",
  missing: "Условий нет",
  waiting_them: "Ждём ответа",
  waiting_us: "Ждёт вашего решения",
};

export const CERT_PICKER_ACTION_LABEL: Record<Exclude<CertPickerAction, null>, string> = {
  propose: "Предложить условия",
  open_invite: "Открыть приглашение",
  review: "Посмотреть условия",
};

export function blockedPartnerMatchesSearch(
  partner: Pick<BlockedPartner, "storeName" | "partnerType"> & { city?: string | null },
  query: string,
): boolean {
  const q = query.trim().toLocaleLowerCase("ru");
  if (!q) return true;
  const typeLabel = partner.partnerType ? partnerTypeLabel(partner.partnerType) : "";
  const haystack = [partner.storeName, typeLabel, partner.city ?? "", partner.partnerType ?? ""]
    .join(" ")
    .toLocaleLowerCase("ru");
  return haystack.includes(q);
}

export function programIncompleteMatchesSearch(
  partner: {
    storeName: string;
    city?: string | null;
    displayName?: string | null;
  },
  query: string,
): boolean {
  return partnerMatchesSearch(
    {
      storeUserId: "x",
      storeName: partner.storeName,
      displayName: partner.displayName,
      city: partner.city ?? null,
      isSelfScan: false,
      categories: [],
      partnershipId: null,
    },
    query,
  );
}

/** Blocked rows shown in «Нужны условия» — deletes are omitted from list and counter. */
export function visibleBlockedPartners(partners: BlockedPartner[]): BlockedPartner[] {
  return partners.filter((p) => !isDeletedPartnerName(p.storeName));
}

export function visibleProgramIncomplete<T extends { storeName: string }>(partners: T[]): T[] {
  return partners.filter((p) => !isDeletedPartnerName(p.storeName));
}
