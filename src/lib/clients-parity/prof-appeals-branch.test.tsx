import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  APPEAL_BRANCH_CHANGE_RESET_RESPONSIBLE_CONFIRM,
  buildProfProfilePatchBody,
  parseBranchOptionsWire,
  parseProfAppealDetailWire,
  profBaselineFromDetailState,
  wouldResetResponsibleOnBranchChange,
  type ReceivingAppealListItemWire,
} from "./prof-appeals-adapter";
import type { ReceivingAppealDetailWire } from "./receiving-appeals-api";
import {
  branchSelectOptions,
  ReceivingAppealProfDrawerForm,
} from "@/components/clients/receiving/ReceivingAppealProfDrawerForm";

const P149_CAPS = {
  canSelectForBulkWrite: true,
  canPrepareCommercialProposal: true,
  canSendCommercialProposal: false,
} as const;

const LIST_ITEM: ReceivingAppealListItemWire = {
  id: "appeal-2408",
  appealTitle: "Отделка",
  clientDisplayName: "Анна",
  requestText: "Двери",
  stageKey: "ws_work",
  stageLabel: "В работе",
  certificatePromoCode: null,
  erpDocumentNumber: null,
  externalRefs: [],
  manualSourceKey: "phone",
  manualSourceLabel: "Звонок",
  responsible: { userId: "u1", displayLabel: "Мария" },
  receivingBranchId: "b1",
  receivingBranchLabel: "Филиал Север",
  createdByLabel: "Иван П.",
  originKind: "MANUAL",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  remCard: { inCabinet: true },
  capabilities: { canManageLeads: true, canScan: true },
  p149Capabilities: { ...P149_CAPS },
};

function detailEnvelope(over: Partial<ReceivingAppealDetailWire> = {}): ReceivingAppealDetailWire {
  return {
    revision: 3,
    appeal: { ...LIST_ITEM, clientCity: "Москва", privateNotes: "", budgetHint: null, clientContact: null },
    history: [],
    workingStages: [],
    refusalReasons: [],
    capabilities: { canManageLeads: true, canScan: true },
    responsibleOptions: [
      { userId: "u1", displayLabel: "Мария" },
      { userId: "u2", displayLabel: "Пётр" },
    ],
    branchOptions: [
      { id: "b1", label: "Филиал Север" },
      { id: "b2", label: "Филиал Юг" },
    ],
    ...over,
  };
}

describe("prof appeal branch wire", () => {
  it("parseBranchOptionsWire drops invalid rows", () => {
    expect(
      parseBranchOptionsWire([
        { id: "a", label: "A" },
        { id: "", label: "X" },
        null,
        { id: "b", label: "  " },
      ]),
    ).toEqual([{ id: "a", label: "A" }]);
  });

  it("parseProfAppealDetailWire exposes branchOptions when writable", () => {
    const state = parseProfAppealDetailWire(detailEnvelope());
    expect(state?.branchOptions).toEqual([
      { id: "b1", label: "Филиал Север" },
      { id: "b2", label: "Филиал Юг" },
    ]);
  });

  it("parseProfAppealDetailWire clears branchOptions when read-only", () => {
    const state = parseProfAppealDetailWire(
      detailEnvelope({ readOnly: true, capabilities: { canManageLeads: false, canScan: false } }),
    );
    expect(state?.detailReadOnly).toBe(true);
    expect(state?.branchOptions).toEqual([]);
  });

  it("branchSelectOptions keeps current value if missing from list", () => {
    const opts = branchSelectOptions([{ id: "b2", label: "Юг" }], {
      id: "b9",
      label: "Старый",
    });
    expect(opts.some((o) => o.value === "b9" && o.label === "Старый")).toBe(true);
  });

  it("profile PATCH sends branchId when draft changes", () => {
    const detail = parseProfAppealDetailWire(detailEnvelope())!;
    const baseline = profBaselineFromDetailState(detail);
    const draft = { ...baseline, branchId: "b2", responsibleUserId: null };
    const body = buildProfProfilePatchBody(baseline, draft, detail.revision);
    expect(body.branchId).toBe("b2");
    expect(body.responsibleUserId).toBeNull();
  });

  it("wouldResetResponsibleOnBranchChange is true without next-branch options", () => {
    expect(wouldResetResponsibleOnBranchChange("u1", "b2", "b1", null)).toBe(true);
    expect(wouldResetResponsibleOnBranchChange("u1", "b1", "b1", null)).toBe(false);
    expect(wouldResetResponsibleOnBranchChange("", "b2", "b1", null)).toBe(false);
    expect(
      wouldResetResponsibleOnBranchChange("u1", "b2", "b1", [{ userId: "u1", displayLabel: "Мария" }]),
    ).toBe(false);
    expect(
      wouldResetResponsibleOnBranchChange("u1", "b2", "b1", [{ userId: "u9", displayLabel: "Другой" }]),
    ).toBe(true);
  });
});

describe("ReceivingAppealProfDrawerForm branch field", () => {
  it("shows branch select for owner/manager wire and confirms responsible reset", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const detail = parseProfAppealDetailWire(detailEnvelope())!;
    render(<ReceivingAppealProfDrawerForm detail={detail} />);
    const select = screen.getByTestId("ca-prof-field-branch-select") as HTMLSelectElement;
    expect(select.value).toBe("b1");
    await user.selectOptions(select, "b2");
    expect(confirmSpy).toHaveBeenCalledWith(APPEAL_BRANCH_CHANGE_RESET_RESPONSIBLE_CONFIRM);
    expect(select.value).toBe("b2");
    expect(screen.getByTestId("ca-prof-field-responsible-readonly")).toHaveTextContent("Не назначен");
    confirmSpy.mockRestore();
  });

  it("keeps branch as text when branchOptions absent (no canChangeAppealBranch)", () => {
    const detail = parseProfAppealDetailWire(
      detailEnvelope({ branchOptions: undefined }),
    )!;
    render(<ReceivingAppealProfDrawerForm detail={detail} />);
    expect(screen.queryByTestId("ca-prof-field-branch-select")).not.toBeInTheDocument();
    expect(screen.getByTestId("ca-prof-field-branch-readonly")).toHaveTextContent("Филиал Север");
  });

  it("branch select appears only when server sends branchOptions (owner or canChangeAppealBranch)", () => {
    const withFlag = parseProfAppealDetailWire(detailEnvelope())!;
    const { rerender } = render(<ReceivingAppealProfDrawerForm detail={withFlag} />);
    expect(screen.getByTestId("ca-prof-field-branch-select")).toBeInTheDocument();

    const withoutFlag = parseProfAppealDetailWire(detailEnvelope({ branchOptions: [] }))!;
    rerender(<ReceivingAppealProfDrawerForm detail={withoutFlag} />);
    expect(screen.queryByTestId("ca-prof-field-branch-select")).not.toBeInTheDocument();
    expect(screen.getByTestId("ca-prof-field-branch-readonly")).toBeInTheDocument();
  });

  it("cancelling confirm leaves branch and responsible unchanged", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    const detail = parseProfAppealDetailWire(detailEnvelope())!;
    render(<ReceivingAppealProfDrawerForm detail={detail} />);
    const select = screen.getByTestId("ca-prof-field-branch-select") as HTMLSelectElement;
    await user.selectOptions(select, "b2");
    expect(select.value).toBe("b1");
    expect(screen.getByTestId("ca-prof-field-responsible-select")).toBeInTheDocument();
    confirmSpy.mockRestore();
  });
});
