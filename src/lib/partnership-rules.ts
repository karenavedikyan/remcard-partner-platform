import { ownDirectionCategoryId } from "@/lib/own-directions";
import type {
  InviteTermInput,
  OwnDirection,
  PartnerSearchResult,
  Partnership,
  ProProfileUser,
} from "@/lib/types";
import { categoryLabel } from "@/lib/partnership-labels";
import { isAgentCooperationInviter } from "@/lib/partnership-agent-inviter";

export const GENERAL_PARTNERSHIP_CATEGORY = "general";
export const DEFAULT_GENERAL_PERCENT = 10;
export const NO_WORKING_DIRECTIONS_CODE = "NO_WORKING_DIRECTIONS";
export const NO_WORKING_DIRECTIONS_MESSAGE =
  "Заполните направления работы в профиле";
export const INVITE_PARTNER_UNKNOWN_BLOCK_MESSAGE =
  "Не удалось определить условия партнёра. Приглашение пока недоступно";

/** @deprecated Use isAgentCooperationInviter */
export function isAgentActivityInviter(user: {
  partnerType: string | null;
  partnerActivities?: string[];
  isStoreOwner?: boolean;
}): boolean {
  return isAgentCooperationInviter(user);
}

export { isAgentCooperationInviter };

export function partnershipInviteTermsEmpty(partnership: Partnership): boolean {
  return !partnership.terms?.some((t) => !t.isExcluded);
}

export type PartnerSideProfile = {
  id: string;
  partnerType: string | null;
  partnerActivities?: string[];
  storeCategories: string[];
  specializations: string[];
  /**
   * Направления работы (workingProfile.effectiveProductCategoryIds /
   * workingProductCategoryIds / tradeTermCategories с бэкенда).
   * Имеют приоритет над storeCategories при сборке строк условий.
   */
  workingProductCategoryIds?: string[];
  /** Custom repair-path labels pending admin taxonomy review. */
  ownDirections?: OwnDirection[];
  /**
   * true — владелец организации типа STORE (подтверждено сервером).
   * false — организация подтверждена, но не STORE.
   * undefined — тип организации неизвестен (API поиска не возвращает partnerType организации).
   */
  isStoreOwner?: boolean;
  /** Название организации из поиска; наличие без типа означает неизвестный store-side. */
  organizationName?: string | null;
};

export type InviteTermRow = {
  category: string;
  percent: string;
  excluded: boolean;
};

export type PartnershipActionKind =
  | "accept"
  | "reject"
  | "cancel"
  | "accept_pending"
  | "counter_offer"
  | "counter_offer_back"
  | "withdraw_counter"
  | "pause"
  | "resume";

export type PartnershipUiAction =
  | { kind: PartnershipActionKind; label: string; variant?: "primary" | "secondary" }
  | { kind: "waiting"; message: string };

export type SearchRole = "store" | "pro" | "agent";

export const SEARCH_ROLE_OPTIONS: ReadonlyArray<{
  value: SearchRole;
  label: string;
  description: string;
  namePlaceholder: string;
}> = [
  {
    value: "store",
    label: "Мастера и компании",
    description: "Специалисты с одобренным профилем в каталоге RemCard",
    namePlaceholder: "Имя мастера или компании",
  },
  {
    value: "pro",
    label: "Магазины, мастера и компании",
    description: "Партнёры с одобренным профилем (магазины, мастера, компании)",
    namePlaceholder: "Название магазина или имя",
  },
  {
    value: "agent",
    label: "Партнёры агента",
    description: "Партнёры с одобренным профилем в каталоге RemCard",
    namePlaceholder: "Слово, название или публичный ID",
  },
];

function filterProfileCategories(values: string[] | undefined | null): string[] {
  return [...(values ?? [])].filter(
    (value) =>
      Boolean(value) &&
      value !== "all" &&
      value !== GENERAL_PARTNERSHIP_CATEGORY,
  );
}

/**
 * Категории для условий стороны: направления работы → storeCategories → specializations.
 * `general` и `all` в новые приглашения не попадают.
 */
export function tradeSideTermCategories(user: PartnerSideProfile): string[] {
  const ownIds = (user.ownDirections ?? []).map(ownDirectionCategoryId);
  const working = filterProfileCategories(user.workingProductCategoryIds);
  if (working.length > 0) {
    return mergeOwnCategoryIds(working, ownIds);
  }
  const stores = filterProfileCategories(user.storeCategories);
  if (stores.length > 0) {
    return mergeOwnCategoryIds(stores, ownIds);
  }
  const specs = filterProfileCategories(user.specializations);
  if (specs.length > 0) {
    return mergeOwnCategoryIds(specs, ownIds);
  }
  return [...ownIds];
}

function mergeOwnCategoryIds(base: string[], ownIds: string[]): string[] {
  const seen = new Set(base);
  const out = [...base];
  for (const id of ownIds) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function isStoreSide(user: PartnerSideProfile): boolean {
  return user.partnerType === "STORE" || user.isStoreOwner === true;
}

/**
 * Неизвестно, задаёт ли цель условия как магазин: есть организация, но partnerType организации
 * не подтверждён, а user.partnerType не STORE.
 */
export function inviteTargetStoreOwnershipUnknown(target: PartnerSideProfile): boolean {
  if (target.partnerType === "STORE" || target.isStoreOwner === true) {
    return false;
  }
  if (target.isStoreOwner === false) {
    return false;
  }
  if (target.partnerType !== "MASTER" && target.partnerType !== "COMPANY") {
    return false;
  }
  return Boolean(target.organizationName?.trim());
}

/** Зеркало tradeSideCategories из POST /api/partnership/invite (navigator). */
export function resolveInviteTradeSideCategories(
  inviter: PartnerSideProfile,
  target: PartnerSideProfile,
): { categories: string[]; mode: "store" | "pro"; blockedReason?: string } {
  if (isStoreSide(inviter)) {
    return { categories: tradeSideTermCategories(inviter), mode: "store" };
  }

  if (isAgentCooperationInviter(inviter)) {
    if (isStoreSide(target)) {
      return { categories: tradeSideTermCategories(target), mode: "pro" };
    }
    if (target.partnerType === "MASTER" || target.partnerType === "COMPANY") {
      return { categories: tradeSideTermCategories(target), mode: "pro" };
    }
    return { categories: [], mode: "pro", blockedReason: "Партнёр недоступен для приглашения" };
  }

  if (inviter.partnerType === "MASTER" || inviter.partnerType === "COMPANY") {
    if (isStoreSide(target)) {
      return { categories: tradeSideTermCategories(target), mode: "pro" };
    }
    if (target.partnerType === "MASTER" || target.partnerType === "COMPANY") {
      if (inviteTargetStoreOwnershipUnknown(target)) {
        return {
          categories: [],
          mode: "pro",
          blockedReason: INVITE_PARTNER_UNKNOWN_BLOCK_MESSAGE,
        };
      }
      return { categories: tradeSideTermCategories(inviter), mode: "pro" };
    }
    return { categories: [], mode: "pro", blockedReason: "Партнёр недоступен для приглашения" };
  }

  return {
    categories: [],
    mode: "pro",
    blockedReason: "Укажите тип партнёра в профиле, чтобы отправлять приглашения",
  };
}

export function buildDefaultInviteRows(categories: string[]): InviteTermRow[] {
  return categories.map((category) => ({
    category,
    percent: String(DEFAULT_GENERAL_PERCENT),
    excluded: false,
  }));
}

export function buildGeneralInviteRow(): InviteTermRow {
  return {
    category: GENERAL_PARTNERSHIP_CATEGORY,
    percent: String(DEFAULT_GENERAL_PERCENT),
    excluded: false,
  };
}

export function inviteRowsToTerms(rows: InviteTermRow[]): InviteTermInput[] {
  return rows
    .filter((row) => row.category)
    .map((row) => ({
      category: row.category,
      categoryLabel: categoryLabel(row.category),
      storePercent: row.excluded
        ? 0
        : Math.min(100, Math.max(0, Number(row.percent) || 0)),
      isExcluded: row.excluded,
    }));
}

/** POST /api/partnership/link-invite — wire terms (category + storePercent only). */
export function inviteRowsToLinkInviteTerms(
  rows: InviteTermRow[],
): { category: string; storePercent: number }[] {
  return rows
    .filter((row) => row.category && !row.excluded)
    .map((row) => ({
      category: row.category,
      storePercent: Math.min(100, Math.max(0, Number(row.percent) || 0)),
    }));
}

export function validateInviteRows(rows: InviteTermRow[]): string | null {
  const active = rows.filter((row) => row.category && !row.excluded);
  if (active.length === 0) {
    return "Отметьте хотя бы одну категорию без исключения";
  }
  if (active.some((row) => row.category === GENERAL_PARTNERSHIP_CATEGORY || row.category === "all")) {
    return NO_WORKING_DIRECTIONS_MESSAGE;
  }
  for (const row of active) {
    const value = Number(row.percent);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      return "Процент должен быть от 0 до 100";
    }
  }
  return null;
}

export function profileUserToPartnerSide(
  user: ProProfileUser,
  organization: { partnerType: string | null } | null,
  workingProfile?: {
    effectiveProductCategoryIds?: string[];
    productCategoryIds?: string[];
  } | null,
  ownDirections?: OwnDirection[] | null,
): PartnerSideProfile {
  const fromWorking =
    workingProfile?.effectiveProductCategoryIds ?? workingProfile?.productCategoryIds ?? [];
  const ownList = ownDirections ?? [];
  return {
    id: user.id,
    partnerType: user.partnerType,
    partnerActivities: user.partnerActivities,
    storeCategories: user.storeCategories,
    specializations: user.specializations,
    workingProductCategoryIds: [...fromWorking],
    ownDirections: [...ownList],
    isStoreOwner:
      organization == null
        ? undefined
        : organization.partnerType === "STORE"
          ? true
          : false,
  };
}

/**
 * Карточка из GET /api/partnership/search — без эвристик по organizationName.
 *
 * Search DTO carries effective directions as productCategoryIds / serviceSpecializationIds
 * (same arrays that back workingProductLabels / workingServiceLabels). Legacy
 * storeCategories / specializations may be empty after working-profile touch.
 */
export function searchResultToPartnerSide(target: PartnerSearchResult): PartnerSideProfile {
  const orgType = target.organizationPartnerType;
  let isStoreOwner: boolean | undefined;
  if (orgType === "STORE") {
    isStoreOwner = true;
  } else if (orgType != null) {
    isStoreOwner = false;
  } else {
    isStoreOwner = undefined;
  }

  const productIds = filterProfileCategories(target.productCategoryIds);
  const serviceIds = filterProfileCategories(target.serviceSpecializationIds);
  const legacySpecs = filterProfileCategories(target.specializations);

  return {
    id: target.id,
    partnerType: target.partnerType ?? null,
    storeCategories: target.storeCategories ?? [],
    // Prefer search effective services — legacy specializations often cleared after touch.
    specializations: serviceIds.length > 0 ? [...serviceIds] : [...legacySpecs],
    workingProductCategoryIds: [...productIds],
    isStoreOwner,
    organizationName: target.organizationName ?? null,
  };
}

export function inviteSideStableKey(side: PartnerSideProfile): string {
  return [
    side.id,
    side.partnerType ?? "",
    side.isStoreOwner === true ? "1" : side.isStoreOwner === false ? "0" : "?",
    (side.workingProductCategoryIds ?? []).join(","),
    side.storeCategories.join(","),
    side.specializations.join(","),
  ].join("\0");
}

export const PARTNERSHIP_INVITATION_WITHDRAW_ACTIONS = ["cancel", "withdraw_counter"] as const;

export type PartnershipInvitationWithdrawAction =
  (typeof PARTNERSHIP_INVITATION_WITHDRAW_ACTIONS)[number];

export function isPartnershipInvitationWithdrawAction(
  action: string,
): action is PartnershipInvitationWithdrawAction {
  return (PARTNERSHIP_INVITATION_WITHDRAW_ACTIONS as readonly string[]).includes(action);
}

/** Block withdraw PATCH when invitation is already terminal (status gate only). */
export function partnershipInvitationWithdrawPatchAllowed(
  partnership: Partnership,
  action: string,
): boolean {
  if (!isPartnershipInvitationWithdrawAction(action)) return true;
  if (
    partnership.status === "CANCELLED" ||
    partnership.status === "REJECTED" ||
    partnership.status === "ENDED"
  ) {
    return false;
  }
  return partnership.status === "INVITED" || partnership.status === "PENDING";
}

/**
 * Client dedup key for a successful invitation withdraw of one proposal snapshot.
 * Must not be partnership.id alone: withdraw_counter returns PENDING→INVITED and a later
 * proposal on the same row is a new legal action (see P23c / Computer audit of P24b).
 */
export function partnershipInvitationWithdrawSnapshotKey(
  partnership: Pick<Partnership, "id" | "updatedAt" | "status" | "pendingProposedBy">,
  action: PartnershipInvitationWithdrawAction,
): string {
  return [
    partnership.id,
    action,
    partnership.status,
    partnership.updatedAt,
    partnership.pendingProposedBy ?? "",
  ].join("\0");
}

export function partnershipNeedsMyResponse(partnership: Partnership, meId: string): boolean {
  const isParticipant =
    partnership.storeUserId === meId || partnership.proUserId === meId;
  if (!isParticipant) {
    return false;
  }

  if (partnership.status === "INVITED") {
    return partnership.initiatedBy !== meId;
  }

  if (partnership.status === "PENDING") {
    const authorId = partnership.pendingProposedBy ?? "";
    return Boolean(authorId && authorId !== meId);
  }

  return false;
}

export function countNeedsMyResponse(partnerships: Partnership[], meId: string): number {
  return partnerships.filter((item) => partnershipNeedsMyResponse(item, meId)).length;
}

export function getPartnershipUiActions(
  partnership: Partnership,
  meId: string,
): PartnershipUiAction[] {
  const isParticipant =
    partnership.storeUserId === meId || partnership.proUserId === meId;
  if (!isParticipant) {
    return [];
  }

  const iAmInitiator = partnership.initiatedBy === meId;
  const authorId = partnership.pendingProposedBy ?? "";
  const iAmAuthor = authorId === meId;

  if (partnership.status === "INVITED") {
    if (iAmInitiator) {
      if (partnershipInviteTermsEmpty(partnership)) {
        return [
          {
            kind: "waiting",
            message: "Ожидаем итоговое предложение партнёра по категориям",
          },
          { kind: "cancel", label: "Отозвать запрос", variant: "secondary" },
        ];
      }
      return [{ kind: "cancel", label: "Отозвать приглашение", variant: "secondary" }];
    }
    if (partnershipInviteTermsEmpty(partnership)) {
      return [
        { kind: "counter_offer", label: "Предложение агенту", variant: "primary" },
        { kind: "reject", label: "Отклонить", variant: "secondary" },
      ];
    }
    // Receiving side on INVITER_ISSUES with recommender-authored terms.
    if (partnership.storeUserId === meId) {
      return [
        { kind: "accept", label: "Принять как есть", variant: "primary" },
        { kind: "counter_offer", label: "Изменить и предложить", variant: "secondary" },
        { kind: "reject", label: "Отклонить", variant: "secondary" },
      ];
    }
    return [
      { kind: "accept", label: "Принять", variant: "primary" },
      { kind: "reject", label: "Отклонить", variant: "secondary" },
    ];
  }

  if (partnership.status === "PENDING") {
    if (iAmAuthor) {
      if (!iAmInitiator) {
        return [
          {
            kind: "withdraw_counter",
            label: "Отозвать предложение",
            variant: "secondary",
          },
        ];
      }
      return [{ kind: "waiting", message: "Условия отправлены. Ожидаем ответа партнёра." }];
    }

    if (authorId && !iAmAuthor) {
      const requestChangesKind: PartnershipActionKind = iAmInitiator
        ? "counter_offer_back"
        : "counter_offer";
      return [
        { kind: "accept_pending", label: "Принять условия", variant: "primary" },
        {
          kind: requestChangesKind,
          label: "Запросить другие условия",
          variant: "secondary",
        },
        { kind: "reject", label: "Отклонить", variant: "secondary" },
      ];
    }

    return [{ kind: "waiting", message: "Ожидаем ответа второй стороны" }];
  }

  if (partnership.status === "ACTIVE") {
    return [
      { kind: "pause", label: "Приостановить", variant: "secondary" },
    ];
  }

  if (partnership.status === "PAUSED") {
    return [{ kind: "resume", label: "Возобновить", variant: "primary" }];
  }

  return [];
}

export function partnershipAgentSegment(status: string): "active" | "invitations" {
  if (status === "ACTIVE" || status === "PAUSED") return "active";
  return "invitations";
}

export function defaultSearchRoleForUser(user: PartnerSideProfile): SearchRole {
  return isStoreSide(user) ? "store" : "pro";
}

/** Whether search result cards should show published general terms for agents (actor-based, not target filter). */
export function shouldShowAgentPublishedTermsForSearch(
  actor: Pick<ProProfileUser, "partnerType" | "partnerActivities">,
  searchRole: SearchRole,
): boolean {
  if (isAgentActivityInviter(actor)) return true;
  return searchRole === "agent";
}

/** Категории для создания ссылки-приглашения (без известного получателя). */
export function resolveLinkInviteCreateCategories(
  inviter: PartnerSideProfile,
  intendedPartnerType: "AGENT" | "MASTER" | "STORE" | "COMPANY" | "",
): { categories: string[]; requiresManualPick: boolean; error?: string } {
  if (isStoreSide(inviter)) {
    return { categories: tradeSideTermCategories(inviter), requiresManualPick: false };
  }
  if (inviter.partnerType === "MASTER" || inviter.partnerType === "COMPANY") {
    if (!intendedPartnerType) {
      return {
        categories: [],
        requiresManualPick: false,
        error: "Укажите предполагаемый тип партнёра",
      };
    }
    return { categories: tradeSideTermCategories(inviter), requiresManualPick: false };
  }
  return {
    categories: [],
    requiresManualPick: false,
    error: "Укажите тип партнёра в профиле, чтобы создавать ссылки",
  };
}
