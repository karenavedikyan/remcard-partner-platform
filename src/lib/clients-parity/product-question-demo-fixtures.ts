/**
 * П7 — синтетические вопросы по товару (Vitest / локальная сверка до K8).
 */
import { mapProfAppealListItemWire } from "./prof-appeals-adapter";
import { mapReceivingAppealListRowFromWire, type ReceivingAppealListRowWire } from "./receiving-appeals-api";
import type { ProductQuestionWire } from "./product-question-contract";

const AT = "2026-11-28T12:00:00.000Z";
const AT2 = "2026-11-28T14:30:00.000Z";

export const DEMO_PRODUCT_QUESTION_THREAD: ProductQuestionWire["thread"] = [
  {
    id: "pqm-1",
    at: AT,
    authorLabel: "Ольга",
    side: "client",
    text: "Подскажите, дверь подойдёт в проём 70×200 с учётом коробки?",
  },
];

export const DEMO_PRODUCT_QUESTION_NEW: ProductQuestionWire = {
  status: "new",
  productTitle: "Межкомнатная дверь «Сканди»",
  productPublicUrl: "https://remcard.ru/catalog/demo/skandi",
  summary: "Совместимость с проёмом 70×200",
  thread: DEMO_PRODUCT_QUESTION_THREAD,
};

export const DEMO_PRODUCT_QUESTION_ANSWERED: ProductQuestionWire = {
  ...DEMO_PRODUCT_QUESTION_NEW,
  status: "answered",
  thread: [
    ...DEMO_PRODUCT_QUESTION_THREAD,
    {
      id: "pqm-2",
      at: AT2,
      authorLabel: "Вы",
      side: "partner",
      text: "Да, модель рассчитана на стандартный проём 70×200 с коробкой 92 мм.",
    },
  ],
};

function listWire(
  id: string,
  client: string,
  pq: ProductQuestionWire,
): ReceivingAppealListRowWire {
  return {
    id,
    clientDisplayName: client,
    originKind: "PRODUCT_QUESTION",
    sourceKey: "question",
    interest: `${pq.productTitle} — ${pq.summary}`,
    stageKey: "sys_new",
    stageLabel: "Новый вопрос",
    productQuestion: pq,
    receivingPartnerUserId: "u-demo",
    receivingPartnerId: "u-demo",
    createdAt: AT,
    updatedAt: pq.status === "answered" ? AT2 : AT,
    bucket: "active",
    capabilities: { canManageLeads: true, canScan: true },
  };
}

export const PRODUCT_QUESTION_DEMO_LIST_ROWS = [
  mapReceivingAppealListRowFromWire(listWire("pq-1", "Ольга М.", DEMO_PRODUCT_QUESTION_NEW)),
  mapReceivingAppealListRowFromWire(
    listWire("pq-2", "Павел К.", DEMO_PRODUCT_QUESTION_ANSWERED),
  ),
];

export const PRODUCT_QUESTION_DEMO_PROF_ROWS = PRODUCT_QUESTION_DEMO_LIST_ROWS.map((legacy) =>
  mapProfAppealListItemWire({
    id: legacy.id,
    appealTitle: legacy.productQuestion?.productTitle ?? null,
    clientDisplayName: legacy.clientName,
    requestText: legacy.interest,
    stageKey: legacy.stageId,
    stageLabel: legacy.stageLabel ?? null,
    certificatePromoCode: null,
    erpDocumentNumber: null,
    externalRefs: [],
    manualSourceKey: null,
    manualSourceLabel: null,
    responsible: null,
    receivingBranchId: null,
    originKind: "PRODUCT_QUESTION",
    productQuestion: legacy.productQuestion,
    createdAt: legacy.createdAt,
    updatedAt: legacy.updatedAt,
    remCard: { inCabinet: false },
    capabilities: { canManageLeads: true, canScan: true },
    p149Capabilities: {
      canSelectForBulkWrite: true,
      canPrepareCommercialProposal: true,
      canSendCommercialProposal: false,
    },
  }),
);