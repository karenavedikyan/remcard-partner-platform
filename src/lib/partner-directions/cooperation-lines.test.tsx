import { describe, expect, it } from "vitest";
import type { PartnerSearchResult, Partnership } from "@/lib/types";
import {
  availableInviteDirections,
  buildCooperationBlock,
  cooperationTermsSummary,
  inviteDirectionContext,
  mergeSearchDirectionsFromList,
  partnershipSlotsForCounterparty,
  slotDetailFromPartnership,
} from "./cooperation-lines";

const ME = "me";
const business = {
  partnerType: "STORE",
  partnerActivities: ["STORE"],
};

function result(
  outgoing: { partnershipId: string; status: string } | null,
  incoming: { partnershipId: string; status: string } | null,
): PartnerSearchResult {
  return {
    id: "p-1",
    displayName: "Опт",
    city: "Казань",
    photoUrl: null,
    description: null,
    specializations: [],
    badges: [],
    storeCategories: ["doors"],
    branches: [],
    rating: null,
    ratingCount: 0,
    partnershipStatus: outgoing?.status ?? incoming?.status ?? null,
    partnerType: "COMPANY",
    canReceiveCertificates: true,
    partnershipDirections: { outgoing, incoming },
  } as PartnerSearchResult;
}

function row(
  id: string,
  direction: "incoming" | "outgoing",
  status: string,
  extra: Partial<Partnership> = {},
): Partnership {
  const incoming = direction === "incoming";
  return {
    id,
    status,
    initiatedBy: extra.initiatedBy ?? ME,
    pendingProposedBy: extra.pendingProposedBy ?? null,
    storeUserId: incoming ? ME : "p-1",
    proUserId: incoming ? "p-1" : ME,
    terms: extra.terms ?? [
      { id: `${id}-t`, category: "doors", categoryLabel: "Двери", storePercent: 10, isExcluded: false },
    ],
    directionInfo: {
      direction,
      issuerUserId: incoming ? "p-1" : ME,
      receiverUserId: incoming ? ME : "p-1",
      legacyInverted: false,
      counterpartyUserId: "p-1",
      reversePartnershipId: null,
      reverseStatus: null,
    },
    ...extra,
  } as unknown as Partnership;
}

describe("cooperation lines", () => {
  it("always builds two lines with missing status and start actions", () => {
    const block = buildCooperationBlock({
      partner: result(null, null),
      audience: "business-store-r04",
      viewerSide: business,
    });
    expect(block.lines.map((line) => line.label)).toEqual(["Нас рекомендуют", "Мы рекомендуем"]);
    expect(block.lines.every((line) => line.phase === "missing")).toBe(true);
    expect(block.lines[0]?.action).toMatchObject({ kind: "start", label: "Пригласить" });
    expect(block.lines[1]?.action).toMatchObject({ kind: "start", label: "Рекомендовать" });
  });

  it("uses specialist wording", () => {
    const block = buildCooperationBlock({
      partner: result(null, null),
      audience: "specialist-r04",
      viewerSide: { partnerType: "MASTER", partnerActivities: ["SERVICE"] },
    });
    expect(block.lines.map((line) => line.label)).toEqual(["Меня рекомендуют", "Я рекомендую"]);
  });

  it("maps agreed / waiting / needs_decision / ended with list enrichment", () => {
    const agreed = buildCooperationBlock({
      partner: result({ partnershipId: "o", status: "ACTIVE" }, null),
      audience: "business-company-r04",
      viewerSide: business,
      slotDetails: {
        outgoing: slotDetailFromPartnership(row("o", "outgoing", "ACTIVE"), ME),
        incoming: null,
      },
    });
    expect(agreed.lines[1]).toMatchObject({
      phase: "agreed",
      statusLabel: "Согласовано",
      summary: "10% · Двери",
      action: { kind: "terms", label: "Условия партнёра" },
    });
    expect(agreed.lines[0]?.action).toMatchObject({ kind: "start", label: "Пригласить" });

    const waiting = buildCooperationBlock({
      partner: result(null, { partnershipId: "i", status: "INVITED" }),
      audience: "business-store-r04",
      viewerSide: business,
      slotDetails: {
        outgoing: null,
        incoming: slotDetailFromPartnership(row("i", "incoming", "INVITED", { initiatedBy: ME }), ME),
      },
    });
    expect(waiting.lines[0]).toMatchObject({
      phase: "waiting",
      statusLabel: "Ждём ответа",
      action: { kind: "open", label: "Приглашение" },
    });

    const needs = buildCooperationBlock({
      partner: result({ partnershipId: "o", status: "PENDING" }, null),
      audience: "business-store-r04",
      viewerSide: business,
      slotDetails: {
        outgoing: slotDetailFromPartnership(
          row("o", "outgoing", "PENDING", { pendingProposedBy: "p-1", initiatedBy: "p-1" }),
          ME,
        ),
        incoming: null,
      },
    });
    expect(needs.lines[1]).toMatchObject({
      phase: "needs_decision",
      statusLabel: "Ждёт решения",
      action: { kind: "open", label: "Рассмотреть" },
    });

    const ended = buildCooperationBlock({
      partner: result({ partnershipId: "o", status: "ENDED" }, null),
      audience: "business-store-r04",
      viewerSide: business,
    });
    expect(ended.lines[1]).toMatchObject({ phase: "ended", statusLabel: "Завершено", action: null });
  });

  it("omits the incoming line for a pure agent viewer", () => {
    const block = buildCooperationBlock({
      partner: result(null, null),
      audience: "agent-r04",
      viewerSide: { partnerType: "COMPANY", partnerActivities: ["AGENT"] },
    });
    expect(block.lines).toHaveLength(1);
    expect(block.lines[0]?.label).toBe("Я рекомендую");
  });

  it("never lists an already-existing direction as available", () => {
    expect(
      availableInviteDirections(result({ partnershipId: "o", status: "ACTIVE" }, null), [
        { value: "INVITER_RECEIVES" },
        { value: "INVITER_ISSUES" },
      ]),
    ).toEqual(["INVITER_RECEIVES"]);
  });

  it("formats invite context and merges list slots into search", () => {
    expect(inviteDirectionContext("INVITER_RECEIVES", "Опт", "Мы")).toBe('Клиенты «Опт» → «Мы»');
    expect(inviteDirectionContext("INVITER_ISSUES", "Опт", "Мы")).toBe('Ваши клиенты → «Опт»');
    expect(inviteDirectionContext("INVITER_ISSUES", "Опт", "Мы", { issuerOffersTerms: true })).toBe(
      'Ваши клиенты → «Опт» · вы предлагаете свои условия',
    );
    expect(cooperationTermsSummary([])).toBeNull();

    const slots = partnershipSlotsForCounterparty(
      [row("o", "outgoing", "ACTIVE"), row("i", "incoming", "INVITED")],
      ME,
      "p-1",
    );
    expect(slots.outgoing?.id).toBe("o");
    expect(slots.incoming?.id).toBe("i");

    const merged = mergeSearchDirectionsFromList(result(null, null), [row("o", "outgoing", "ACTIVE")], ME);
    expect(merged.partnershipDirections?.outgoing).toEqual({
      partnershipId: "o",
      status: "ACTIVE",
    });
  });
});
