import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectMaterialRequestWorkspace } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type { MaterialRequestDto } from "@/lib/repair-projects/purchase-types";

const stage = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;

const materialRequest = (partial: Partial<MaterialRequestDto> = {}): MaterialRequestDto => ({
  id: "req1",
  number: "ЗМ-021",
  sender: { name: "ООО «Демо»", logoUrl: null },
  status: "draft",
  fulfillment: "delivery",
  needDate: null,
  comment: null,
  lines: [{ key: "k1" }],
  sentSellerIds: [],
  eventLog: [],
  replies: [],
  chosenReplyId: null,
  brief: "",
  touched: false,
  sentAt: null,
  publicToken: null,
  linkRevoked: false,
  ...partial,
});

const {
  fetchRepairProjectMaterialRequest,
  fetchRepairProjectMaterialRequestSellers,
  patchRepairProjectMaterialRequest,
  postRepairProjectMaterialRequestSend,
} = vi.hoisted(() => ({
  fetchRepairProjectMaterialRequest: vi.fn(),
  fetchRepairProjectMaterialRequestSellers: vi.fn(),
  patchRepairProjectMaterialRequest: vi.fn(),
  postRepairProjectMaterialRequestSend: vi.fn(),
}));

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...actual,
    fetchRepairProjectMaterialRequest,
    fetchRepairProjectMaterialRequestSellers,
    patchRepairProjectMaterialRequest,
    postRepairProjectMaterialRequestSend,
    postRepairProjectMaterialRequestRevoke: vi.fn(),
    postRepairProjectMaterialRequestChoose: vi.fn(),
    postRepairProjectMaterialRequestBought: vi.fn(),
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/repair-projects/useRepairProjectsSectionScroll", () => ({
  useRepairProjectsSectionScroll: () => undefined,
}));

describe("RepairProjectMaterialRequestWorkspace sellers", () => {
  beforeEach(() => {
    fetchRepairProjectMaterialRequest.mockResolvedValue({
      request: materialRequest(),
      purchases: { items: [], summary: { total: 0, bought: 0, todo: 0, calcMaterialSum: 0 }, locked: false, memo: [] },
    });
    fetchRepairProjectMaterialRequestSellers.mockResolvedValue({
      sellers: [
        { id: "sl1", name: "Стройбаза", city: "Краснодар", about: "Материалы", logoUrl: null },
        { id: "sl2", name: "ЭлектроСантех", city: "Краснодар", about: "Электрика", logoUrl: null },
      ],
    });
    patchRepairProjectMaterialRequest.mockImplementation(async (_p, _s, body) => ({
      request: materialRequest(body.lines ? { lines: body.lines.map((l) => ({ key: l.key })) } : {}),
    }));
    postRepairProjectMaterialRequestSend.mockResolvedValue({
      request: materialRequest({ status: "sent", sentSellerIds: ["sl1"], publicToken: "tok" }),
      publicUrl: "/m/tok",
      pdfUrl: "",
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  async function renderWorkspace() {
    render(
      <RepairProjectMaterialRequestWorkspace
        projectId={DETAIL_FIXTURE_ACTIVE.r.id}
        stageL1Id={stage.stageL1Id}
        detail={DETAIL_FIXTURE_ACTIVE}
        backLabel="Назад"
        backHref="/back"
      />,
    );
    await waitFor(() => expect(screen.getByTestId("rt-req-sellers")).toBeTruthy());
  }

  it("does not patch sellerIds when toggling checkboxes", async () => {
    await renderWorkspace();
    fireEvent.click(screen.getByTestId("rt-req-seller-sl1"));
    await waitFor(() => {
      expect(patchRepairProjectMaterialRequest).not.toHaveBeenCalled();
    });
  });

  it("sends link with empty body", async () => {
    await renderWorkspace();
    fireEvent.click(screen.getByTestId("rt-req-seller-sl1"));
    fireEvent.click(screen.getByTestId("rt-req-send-link"));
    await waitFor(() => expect(postRepairProjectMaterialRequestSend).toHaveBeenCalled());
    expect(postRepairProjectMaterialRequestSend).toHaveBeenCalledWith(
      DETAIL_FIXTURE_ACTIVE.r.id,
      stage.id,
      {},
    );
  });

  it("sends remcard sellers with all checked ids", async () => {
    await renderWorkspace();
    fireEvent.click(screen.getByTestId("rt-req-seller-sl1"));
    fireEvent.click(screen.getByTestId("rt-req-seller-sl2"));
    fireEvent.click(screen.getByTestId("rt-req-send-sellers"));
    await waitFor(() => expect(postRepairProjectMaterialRequestSend).toHaveBeenCalled());
    expect(postRepairProjectMaterialRequestSend).toHaveBeenLastCalledWith(
      DETAIL_FIXTURE_ACTIVE.r.id,
      stage.id,
      { sellerIds: ["sl1", "sl2"] },
    );
    expect(patchRepairProjectMaterialRequest).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ sellerIds: expect.anything() }),
    );
  });

  it("after send allows picking another seller locally", async () => {
    fetchRepairProjectMaterialRequest.mockResolvedValue({
      request: materialRequest({ status: "sent", sentSellerIds: ["sl1"], sentAt: "2026-01-01" }),
      purchases: { items: [], summary: { total: 0, bought: 0, todo: 0, calcMaterialSum: 0 }, locked: false, memo: [] },
    });
    postRepairProjectMaterialRequestSend.mockResolvedValue({
      request: materialRequest({
        status: "sent",
        sentSellerIds: ["sl1", "sl2"],
        sentAt: "2026-01-01",
      }),
      publicUrl: "/m/tok",
      pdfUrl: "",
    });
    await renderWorkspace();
    expect(screen.getByTestId("rt-req-seller-sl1")).toBeDisabled();
    fireEvent.click(screen.getByTestId("rt-req-seller-sl2"));
    fireEvent.click(screen.getByTestId("rt-req-send-sellers"));
    await waitFor(() => expect(postRepairProjectMaterialRequestSend).toHaveBeenCalled());
    expect(postRepairProjectMaterialRequestSend).toHaveBeenLastCalledWith(
      DETAIL_FIXTURE_ACTIVE.r.id,
      stage.id,
      { sellerIds: ["sl1", "sl2"] },
    );
  });
});