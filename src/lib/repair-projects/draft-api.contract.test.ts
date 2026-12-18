// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DRAFT_API, buildWizardOfferWireBody } from "@/lib/repair-projects/draft-api";
import { buildWizardDraftPutWireBody } from "@/lib/repair-projects/wizard-draft-save-logic";
import {
  DRAFT_LIST_WITH_DRAFTS,
  DRAFT_WIZARD_E2E_CALC,
  DRAFT_WIZARD_E2E_CUSTOMER,
  DRAFT_WIZARD_OFFER_CREATED_RESPONSE,
} from "@/lib/repair-projects/draft-wizard-api.fixtures";
import { wizardSnapshotFromWire } from "@/lib/repair-projects/wizard-draft-serialize";

describe("draft-api wire contract (navigator DRAFT-WIZARD-API)", () => {
  it("POST wizard/offer body matches backend shape", () => {
    const body = buildWizardOfferWireBody({
      create: {
        calculatorAnswers: { ...DRAFT_WIZARD_E2E_CALC },
        scope: "whole",
        specializationKind: "foreman",
        workIds: ["electric"],
        customer: DRAFT_WIZARD_E2E_CUSTOMER,
      },
      wizard: { step: 2, answers: { foo: "bar" } as never },
    });
    expect(body).toEqual({
      calculatorAnswers: DRAFT_WIZARD_E2E_CALC,
      scope: "whole",
      roomScope: "whole",
      specializationKind: "foreman",
      kind: "foreman",
      customer: DRAFT_WIZARD_E2E_CUSTOMER,
      wizard: { step: 2, answers: { foo: "bar" } },
    });
    expect(body).not.toHaveProperty("workIds");
    expect(body).not.toHaveProperty("create");
  });

  it("PUT draft body matches offer shape without draftProjectId", () => {
    const input = {
      create: {
        calculatorAnswers: { ...DRAFT_WIZARD_E2E_CALC },
        scope: "whole",
        specializationKind: "foreman",
        workIds: ["electric"],
      },
      wizard: { step: 3, answers: { works: ["electric"] } as never },
    };
    const body = buildWizardDraftPutWireBody(input);
    expect(body).toEqual(
      buildWizardOfferWireBody({ ...input, draftProjectId: undefined }),
    );
    expect(body).not.toHaveProperty("draftProjectId");
  });

  it("paths match documented routes", () => {
    expect(DRAFT_API.wizardOffer).toBe("/api/pro/repair-projects/wizard/offer");
    expect(DRAFT_API.draft("dr-1")).toBe("/api/pro/repair-projects/drafts/dr-1");
  });

  it("list drafts fixture includes offerNumber and offerStatus", () => {
    expect(DRAFT_LIST_WITH_DRAFTS.drafts[0]).toMatchObject({
      offerNumber: "КП-001",
      offerStatus: "draft",
    });
    expect(DRAFT_LIST_WITH_DRAFTS.drafts[1]).toMatchObject({
      offerNumber: "КП-004",
      offerStatus: "sent",
    });
    expect(DRAFT_LIST_WITH_DRAFTS.projects).toHaveLength(0);
    expect(DRAFT_LIST_WITH_DRAFTS.counts.all).toBe(0);
  });

  it("parses POST offer / GET draft response fixture", () => {
    const { wizard, offer, projectId } = DRAFT_WIZARD_OFFER_CREATED_RESPONSE;
    expect(projectId).toBeTruthy();
    expect(offer.id).toBeTruthy();
    expect(offer.publicToken).toMatch(/^[0-9a-f]{64}$/);
    const snapshot = wizardSnapshotFromWire(wizard);
    expect(snapshot.step).toBe(2);
    expect(snapshot.answers).toBeTruthy();
  });
});