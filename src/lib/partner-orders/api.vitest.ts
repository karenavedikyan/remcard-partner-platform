// @vitest-environment node
import { describe, expect, it, vi, beforeEach } from "vitest";
import { remcardFetch } from "@/lib/api-client";
import { createPartnerOrder, fetchPartnerOrders, patchPartnerOrder } from "@/lib/partner-orders/api";
import { partnerOrderFixtureC2 } from "@/lib/partner-orders/fixtures";

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
}));

describe("partner-orders api", () => {
  beforeEach(() => {
    vi.mocked(remcardFetch).mockReset();
  });

  it("fetchPartnerOrders передаёт filter и day", async () => {
    vi.mocked(remcardFetch).mockResolvedValue({ items: [] });
    await fetchPartnerOrders({ filter: "open", day: "2026-12-21" });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/partner-orders?filter=open&day=2026-12-21",
    );
  });

  it("createPartnerOrder POST", async () => {
    const item = partnerOrderFixtureC2();
    vi.mocked(remcardFetch).mockResolvedValue({ item });
    const body = {
      variantId: "c2" as const,
      title: "t",
      clientName: "c",
      clientPhone: "p",
      address: "a",
    };
    await createPartnerOrder(body);
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/partner-orders", {
      method: "POST",
      body,
    });
  });

  it("patchPartnerOrder PATCH", async () => {
    const item = partnerOrderFixtureC2({ stageIndex: 1 });
    vi.mocked(remcardFetch).mockResolvedValue({ item });
    await patchPartnerOrder("po-1", { stageStep: "next" });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/partner-orders/po-1", {
      method: "PATCH",
      body: { stageStep: "next" },
    });
  });
});