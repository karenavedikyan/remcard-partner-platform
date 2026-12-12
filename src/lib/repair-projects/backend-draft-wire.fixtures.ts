/**
 * Формы ответов feat/repair-projects-draft-backend (DRAFT-WIZARD-API.md).
 * Без полей, которых нет в контракте, пока бэкенд не добавил флаги на detail/offer.
 */
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import type { RepairProjectOfferResponse } from "@/lib/repair-projects/offer-types";

export const BACKEND_WIZARD_DRAFT_ID = "cm_wzd_live_01";

export const BACKEND_GET_OFFER_WIRE = {
  offer: {
    id: "off_live_01",
    number: "КП-003",
    version: 1,
    documentDate: "2026-12-12T10:00:00.000Z",
    validDays: 14,
    comment: null,
    showStageSums: false,
    showLogo: true,
    status: "draft",
    sentTotal: null,
    recipientName: null,
    responsibleKey: null,
    contactIds: [],
    publicToken: "b".repeat(64),
    tokenRevokedAt: null,
    approvedAt: null,
    changesText: null,
    touched: false,
    offerRepair: 890_000,
    offerStale: false,
    updatedAt: "2026-12-12T10:00:00.000Z",
    amountWarning: false,
    eventLog: [],
  },
  sheet: {
    number: "КП-003",
    version: 1,
    documentDate: "2026-12-12",
    validDays: 14,
    comment: null,
    showStageSums: false,
    showLogo: true,
    status: "draft" as const,
    recipientName: null,
    responsible: "Lead",
    contacts: [],
    logoUrl: null,
    execLegal: null,
    inn: null,
    estimateTotal: 890_000,
    offerRepair: 890_000,
    offerStale: false,
    sentTotal: null,
    planTouched: false,
    exclusions: [],
    reservePercent: 10,
    offerFine: [],
    offerTermsSections: [],
    offerTermsFooter: "",
    approvedAt: null,
    changesText: null,
    publicToken: "b".repeat(64),
    tokenRevokedAt: null,
    estimate: {
      total: 890_000,
      min: 800_000,
      max: 980_000,
      works: 500_000,
      materials: 390_000,
      furniture: 0,
      appliance: 0,
      turnkey: 890_000,
      reservePercent: 10,
      dmin: 0,
      dmax: 0,
      segment: "comfort",
      breakdown: [],
      input: { area: 64 },
      exclusions: [],
    },
    plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
  },
} satisfies RepairProjectOfferResponse;

/** GET /api/pro/repair-projects/:id — без wizardIncomplete (до/помимо флага бэкенда). */
export const BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS: RepairProjectDetailResponse = {
  ...DETAIL_FIXTURE_ACTIVE,
  r: {
    ...DETAIL_FIXTURE_ACTIVE.r,
    id: BACKEND_WIZARD_DRAFT_ID,
    stages: [],
    members: [],
    actions: [],
    progress: 0,
    wizardIncomplete: undefined,
  },
};

export const BACKEND_GET_DRAFT_WIRE = {
  projectId: BACKEND_WIZARD_DRAFT_ID,
  offer: BACKEND_GET_OFFER_WIRE.offer,
  wizard: { step: 2, answers: { foo: "bar" } },
};

export const BACKEND_LIST_DRAFT_ITEM = {
  id: BACKEND_WIZARD_DRAFT_ID,
  title: "Квартира 64 м²",
  offerId: "off_live_01",
  offerNumber: "КП-003",
  offerStatus: "draft" as const,
  wizard: { step: 2 },
  updatedAt: "2026-12-12T10:00:00.000Z",
};