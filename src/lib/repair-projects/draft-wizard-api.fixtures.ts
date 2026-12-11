/**
 * Фикстуры из `remcard-navigator` → `wizard-draft.e2e.pg.integration.test.ts`.
 */
export const DRAFT_WIZARD_E2E_CALC = {
  objectType: "apartment-new",
  area: 64,
  rooms: 3,
  city: "krasnodar",
  segment: "comfort",
  stage: "bare",
} as const;

export const DRAFT_WIZARD_E2E_CUSTOMER = {
  mode: "new" as const,
  kind: "person" as const,
  members: [{ name: "Иван Тестов", main: true }],
};

export const DRAFT_WIZARD_OFFER_CREATED_RESPONSE = {
  projectId: "cm_wzd_stub",
  offer: {
    id: "off_stub",
    number: "КП-001",
    publicToken: "a".repeat(64),
    status: "draft",
    offerRepair: 1_050_000,
    version: 1,
    documentDate: "2026-12-11T12:00:00.000Z",
    validDays: 14,
    comment: null,
    showStageSums: false,
    showLogo: true,
    touched: false,
    updatedAt: "2026-12-11T12:00:00.000Z",
  },
  wizard: { step: 2, answers: { foo: "bar" } },
} as const;

export const DRAFT_LIST_WITH_DRAFTS = {
  drafts: [
    {
      id: "cm_wzd_stub",
      title: "Квартира 64 м²",
      offerId: "off_stub",
      offerNumber: "КП-001",
      offerStatus: "draft",
      wizard: { step: 2 },
      updatedAt: "2026-12-11T12:00:00.000Z",
    },
    {
      id: "cm_wzd_sent",
      title: "Квартира 70 м²",
      offerId: "off_sent",
      offerNumber: "КП-004",
      offerStatus: "sent",
      wizard: { step: 3 },
      updatedAt: "2026-12-11T14:00:00.000Z",
    },
  ],
  projects: [],
  counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
};