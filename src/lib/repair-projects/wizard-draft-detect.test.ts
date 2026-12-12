// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS,
  BACKEND_GET_OFFER_WIRE,
} from "@/lib/repair-projects/backend-draft-wire.fixtures";
import {
  resolveWizardDraftActive,
  wizardDraftFromDetail,
  wizardDraftFromOffer,
} from "@/lib/repair-projects/wizard-draft-detect";

describe("wizard-draft-detect", () => {
  it("uses backend flags when present", () => {
    expect(
      wizardDraftFromDetail({
        ...BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS,
        r: { ...BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS.r, wizardIncomplete: true },
      }),
    ).toBe(true);
    expect(wizardDraftFromOffer({ ...BACKEND_GET_OFFER_WIRE, wizardDraft: true })).toBe(true);
  });

  it("resolveWizardDraftActive is false without flags", () => {
    expect(
      resolveWizardDraftActive({
        detail: BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS,
        offer: BACKEND_GET_OFFER_WIRE,
      }),
    ).toBe(false);
  });
});