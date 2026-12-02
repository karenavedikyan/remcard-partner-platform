import { describe, expect, it } from "vitest";
import {
  PRODUCT_QUESTION_DEMO_LIST_ROWS,
  DEMO_PRODUCT_QUESTION_NEW,
} from "./product-question-demo-fixtures";
import { filterReceivingAppeals, isProductQuestionAppealRow } from "./receiving-appeals-api";
import { filterProfAppealsClient } from "./prof-appeals-adapter";
import { PRODUCT_QUESTION_SOURCE_FILTER } from "./product-question-contract";

describe("product question list filters", () => {
  const rows = PRODUCT_QUESTION_DEMO_LIST_ROWS;
  const manual = rows[0];

  it("detects product question rows", () => {
    expect(isProductQuestionAppealRow(manual)).toBe(true);
  });

  it("filters only product questions", () => {
    const mixed = [
      ...rows,
      {
        ...rows[0],
        id: "manual-1",
        originKind: "MANUAL" as const,
        productQuestion: undefined,
        manualEntry: true,
        sourceKey: "manual",
      },
    ];
    const filtered = filterReceivingAppeals(mixed, {
      q: "",
      status: "Все статусы",
      source: PRODUCT_QUESTION_SOURCE_FILTER,
      bucket: "active",
    });
    expect(filtered).toHaveLength(2);
    expect(filtered.every(isProductQuestionAppealRow)).toBe(true);
  });

  it("prof client filter respects source=question", () => {
    const prof = rows.map((r) => ({
      ...r,
      appealTitle: DEMO_PRODUCT_QUESTION_NEW.productTitle,
      clientDisplayName: r.clientName,
      requestText: r.interest,
      certificatePromoCode: null,
      erpDocumentNumber: null,
      externalRefs: [],
      manualSourceLabel: null,
      responsible: null,
      remCard: { inCabinet: false },
      profCapabilities: {
        canSelectForBulkWrite: true,
        canPrepareCommercialProposal: true,
        canSendCommercialProposal: false,
        canManageLeads: true,
        canScan: true,
      },
    }));
    const out = filterProfAppealsClient(prof, { source: PRODUCT_QUESTION_SOURCE_FILTER });
    expect(out).toHaveLength(2);
  });
});