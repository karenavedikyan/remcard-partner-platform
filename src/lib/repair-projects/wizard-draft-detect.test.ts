// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS,
  BACKEND_GET_OFFER_WIRE,
  BACKEND_WIZARD_DRAFT_ID,
} from "@/lib/repair-projects/backend-draft-wire.fixtures";
import {
  probeWizardDraftProject,
  resolveWizardDraftActive,
  wizardDraftFromDetail,
  wizardDraftFromOffer,
} from "@/lib/repair-projects/wizard-draft-detect";

const fetchRepairProjectWizardDraft = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
}));

describe("wizard-draft-detect", () => {
  beforeEach(() => {
    fetchRepairProjectWizardDraft.mockReset();
  });

  it("uses backend flags when present", () => {
    expect(
      wizardDraftFromDetail({
        ...BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS,
        r: { ...BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS.r, wizardIncomplete: true },
      }),
    ).toBe(true);
    expect(wizardDraftFromOffer({ ...BACKEND_GET_OFFER_WIRE, wizardDraft: true })).toBe(true);
  });

  it("falls back to GET drafts/:id when flags absent", async () => {
    fetchRepairProjectWizardDraft.mockResolvedValue({ projectId: BACKEND_WIZARD_DRAFT_ID });
    const active = await resolveWizardDraftActive(BACKEND_WIZARD_DRAFT_ID, {
      detail: BACKEND_GET_DETAIL_WIRE_WITHOUT_FLAGS,
      offer: BACKEND_GET_OFFER_WIRE,
    });
    expect(active).toBe(true);
    expect(fetchRepairProjectWizardDraft).toHaveBeenCalledWith(BACKEND_WIZARD_DRAFT_ID);
  });

  it("probe returns false on 404", async () => {
    fetchRepairProjectWizardDraft.mockRejectedValue(new Error("NOT_FOUND"));
    expect(await probeWizardDraftProject("pr-regular")).toBe(false);
  });
});