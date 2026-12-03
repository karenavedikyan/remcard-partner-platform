import type { PartnersHubAudience } from "@/lib/partners-hub-presentation";
import { partnershipNeedsMyResponse } from "@/lib/partnership-rules";
import type { PartnerSearchResult, Partnership, PartnershipTerm } from "@/lib/types";
import {
  canReceiveRecommendations,
  counterpartyUserId,
  directionTabCopy,
  rowDirection,
  searchDirectionBadge,
  searchDirectionState,
  searchResultReceivingSide,
  type InviteDirection,
  type SearchBadgeModel,
} from "./direction";

export type CooperationLinePhase = "missing" | "waiting" | "needs_decision" | "agreed" | "ended";

export type CooperationLineAction =
  | {
      kind: "start";
      direction: InviteDirection;
      label: string;
      accessibleLabel: string;
    }
  | {
      kind: "open";
      partnershipId: string;
      label: string;
      accessibleLabel: string;
    }
  | {
      kind: "terms";
      partnershipId: string;
      label: string;
    };

export type CooperationLine = {
  key: "incoming" | "outgoing";
  direction: InviteDirection;
  label: string;
  hint: string;
  phase: CooperationLinePhase;
  statusLabel: string;
  summary: string | null;
  action: CooperationLineAction | null;
};

export type CooperationBlock = {
  badge: SearchBadgeModel | null;
  lines: CooperationLine[];
};

export type CooperationSlotDetail = {
  partnershipId: string;
  status: string;
  needsMyResponse: boolean;
  terms: readonly PartnershipTerm[];
};

const STATUS_LABEL: Record<CooperationLinePhase, string> = {
  missing: "Не подключено",
  waiting: "Ждём ответа",
  needs_decision: "Ждёт решения",
  agreed: "Согласовано",
  ended: "Завершено",
};

function isAgreed(status: string | undefined): boolean {
  return status === "ACTIVE" || status === "PAUSED";
}

function isPending(status: string | undefined): boolean {
  return status === "INVITED" || status === "PENDING";
}

function isEnded(status: string | undefined): boolean {
  return status === "ENDED";
}

/** Percent range + category names, matching the prototype summary line. */
export function cooperationTermsSummary(terms: readonly PartnershipTerm[]): string | null {
  const active = terms.filter((term) => !term.isExcluded);
  if (!active.length) return null;
  const rates = active
    .map((term) => Number(term.storePercent))
    .filter((rate) => Number.isFinite(rate));
  const percent =
    rates.length === 0
      ? "Процент не указан"
      : (() => {
          const min = Math.min(...rates);
          const max = Math.max(...rates);
          return min === max ? `${min}%` : `${min}–${max}%`;
        })();
  const categories = active
    .map((term) => (term.categoryLabel ?? term.category).trim())
    .filter(Boolean)
    .slice(0, 3);
  return categories.length ? `${percent} · ${categories.join(", ")}` : percent;
}

/**
 * Resolve both directed rows with this counterparty from partnership/list.
 * Search DTO may only expose id+status; list carries initiatedBy / terms / pendingOffer.
 */
export function partnershipSlotsForCounterparty(
  partnerships: readonly Partnership[],
  meId: string,
  counterpartyId: string,
): { outgoing: Partnership | null; incoming: Partnership | null } {
  let outgoing: Partnership | null = null;
  let incoming: Partnership | null = null;
  for (const row of partnerships) {
    if (counterpartyUserId(row, meId) !== counterpartyId) continue;
    const direction = rowDirection(row, meId);
    if (direction === "outgoing") outgoing = row;
    else incoming = row;
  }
  return { outgoing, incoming };
}

export function slotDetailFromPartnership(
  row: Partnership | null | undefined,
  meId: string,
): CooperationSlotDetail | null {
  if (!row) return null;
  return {
    partnershipId: row.id,
    status: row.status,
    needsMyResponse: partnershipNeedsMyResponse(row, meId),
    terms: row.terms ?? [],
  };
}

/** Overlay search.partnershipDirections with authoritative list rows when present. */
export function mergeSearchDirectionsFromList(
  partner: PartnerSearchResult,
  partnerships: readonly Partnership[],
  meId: string,
): PartnerSearchResult {
  const slots = partnershipSlotsForCounterparty(partnerships, meId, partner.id);
  if (!slots.outgoing && !slots.incoming) return partner;
  const fromSearch = searchDirectionState(partner);
  return {
    ...partner,
    partnershipDirections: {
      outgoing: slots.outgoing
        ? { partnershipId: slots.outgoing.id, status: slots.outgoing.status }
        : fromSearch.outgoing,
      incoming: slots.incoming
        ? { partnershipId: slots.incoming.id, status: slots.incoming.status }
        : fromSearch.incoming,
    },
    partnershipStatus:
      slots.outgoing?.status ??
      slots.incoming?.status ??
      partner.partnershipStatus,
  };
}

function phaseForSlot(
  slot: { status: string } | null,
  detail: CooperationSlotDetail | null,
): CooperationLinePhase {
  const status = detail?.status ?? slot?.status;
  if (!status) return "missing";
  if (isAgreed(status)) return "agreed";
  if (isEnded(status)) return "ended";
  if (isPending(status)) {
    if (detail) return detail.needsMyResponse ? "needs_decision" : "waiting";
    // Search DTO has no initiatedBy: cannot tell «Ждём ответа» from «Ждёт решения».
    return "waiting";
  }
  return "missing";
}

function buildLine(opts: {
  key: "incoming" | "outgoing";
  label: string;
  hint: string;
  slot: { partnershipId: string; status: string } | null;
  detail: CooperationSlotDetail | null;
  canStart: boolean;
}): CooperationLine {
  const direction: InviteDirection =
    opts.key === "incoming" ? "INVITER_RECEIVES" : "INVITER_ISSUES";
  const phase = phaseForSlot(opts.slot, opts.detail);
  const partnershipId = opts.detail?.partnershipId ?? opts.slot?.partnershipId ?? null;
  const summary =
    phase === "agreed" && opts.detail ? cooperationTermsSummary(opts.detail.terms) : null;

  let action: CooperationLineAction | null = null;
  if (phase === "agreed" && partnershipId) {
    action = {
      kind: "terms",
      partnershipId,
      label: opts.key === "outgoing" ? "Условия партнёра" : "Ваши условия",
    };
  } else if (phase === "needs_decision" && partnershipId) {
    action = {
      kind: "open",
      partnershipId,
      label: "Рассмотреть",
      accessibleLabel: "Рассмотреть предложение партнёра",
    };
  } else if (phase === "waiting" && partnershipId) {
    const label = opts.key === "incoming" ? "Приглашение" : "Посмотреть запрос";
    action = {
      kind: "open",
      partnershipId,
      label,
      accessibleLabel:
        opts.key === "incoming" ? "Посмотреть приглашение" : "Посмотреть запрос условий",
    };
  } else if (phase === "missing" && opts.canStart) {
    const label = opts.key === "incoming" ? "Пригласить" : "Рекомендовать";
    action = {
      kind: "start",
      direction,
      label,
      accessibleLabel:
        opts.key === "incoming"
          ? `Пригласить партнёра: ${opts.label}`
          : `Запросить условия: ${opts.label}`,
    };
  }

  return {
    key: opts.key,
    direction,
    label: opts.label,
    hint: opts.hint,
    phase,
    statusLabel: STATUS_LABEL[phase],
    summary,
    action,
  };
}

export type BuildCooperationBlockInput = {
  partner: PartnerSearchResult;
  audience?: PartnersHubAudience;
  viewerSide: {
    partnerType: string | null;
    partnerActivities?: string[];
    isStoreOwner?: boolean;
    canReceive?: boolean;
  };
  /** Optional list enrichment for waiting vs needs_decision and terms summary. */
  slotDetails?: {
    outgoing: CooperationSlotDetail | null;
    incoming: CooperationSlotDetail | null;
  };
};

/**
 * Always two lines for business/specialist (incoming may be omitted for a pure agent viewer).
 * Buttons never propose a direction that already has any row (including ENDED).
 */
export function buildCooperationBlock(input: BuildCooperationBlockInput): CooperationBlock {
  const copy = directionTabCopy(input.audience);
  const state = searchDirectionState(input.partner);
  const details = input.slotDetails ?? { outgoing: null, incoming: null };
  const viewerCanReceive = canReceiveRecommendations(input.viewerSide);
  const targetCanReceive = canReceiveRecommendations(
    searchResultReceivingSide(input.partner, {
      partnerType: input.partner.partnerType ?? null,
      partnerActivities: input.partner.partnerActivities,
    }),
  );

  const outgoing = buildLine({
    key: "outgoing",
    label: copy.outgoing,
    hint: "наши клиенты идут к партнёру, условия задаёт он",
    slot: state.outgoing,
    detail: details.outgoing,
    canStart: targetCanReceive,
  });

  const lines: CooperationLine[] = [outgoing];
  if (viewerCanReceive) {
    lines.unshift(
      buildLine({
        key: "incoming",
        label: copy.incoming,
        hint: "клиенты партнёра идут к нам, условия задаём мы",
        slot: state.incoming,
        detail: details.incoming,
        canStart: true,
      }),
    );
  }

  return {
    badge: searchDirectionBadge(input.partner, input.audience),
    lines,
  };
}

/** Context line above the invite form (prototype `dp-context`). */
export function inviteDirectionContext(
  direction: InviteDirection,
  partnerTitle: string,
  usLabel: string,
  opts?: { issuerOffersTerms?: boolean },
): string {
  if (direction === "INVITER_RECEIVES") {
    return `Клиенты «${partnerTitle}» → «${usLabel}»`;
  }
  const base = `Ваши клиенты → «${partnerTitle}»`;
  return opts?.issuerOffersTerms ? `${base} · вы предлагаете свои условия` : base;
}

export const INVITE_DIRECTION_ONLY_HINT =
  "Условия только для этого приглашения. Общие условия не изменятся.";

/**
 * Directions still available to propose for this target (excludes any existing row).
 * Used so the dialog never offers an already-live direction.
 */
export function availableInviteDirections(
  partner: PartnerSearchResult,
  options: readonly { value: InviteDirection }[],
): InviteDirection[] {
  const state = searchDirectionState(partner);
  return options
    .map((option) => option.value)
    .filter((value) => {
      const slot = value === "INVITER_RECEIVES" ? state.incoming : state.outgoing;
      return slot == null;
    });
}
