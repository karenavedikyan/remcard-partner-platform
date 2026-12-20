// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  fetchSettlementAct,
  downloadSettlementActXlsx,
} from "@/lib/specialist-settlements/settlement-act-api";
import { remcardFetch, remcardFetchBlob } from "@/lib/api-client";
import { settlementActWithRequisitesFixture } from "@/lib/specialist-settlements/settlement-act.fixture";

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
  remcardFetchBlob: vi.fn(),
}));

describe("settlement-act-api", () => {
  beforeEach(() => {
    vi.mocked(remcardFetch).mockReset();
    vi.mocked(remcardFetchBlob).mockReset();
  });

  it("fetchSettlementAct запрашивает act с параметрами периода", async () => {
    const payload = settlementActWithRequisitesFixture();
    vi.mocked(remcardFetch).mockResolvedValue(payload);
    const result = await fetchSettlementAct({
      counterpartyId: "cp-1",
      from: "2026-10-01",
      to: "2026-10-14",
    });
    expect(result.partnerName).toBe(payload.partnerName);
    expect(result.from).toBe("2026-10-01");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/wallet/settlements/act?counterpartyId=cp-1&from=2026-10-01&to=2026-10-14",
    );
  });

  it("downloadSettlementActXlsx вызывает act/export", async () => {
    vi.mocked(remcardFetchBlob).mockResolvedValue({
      blob: new Blob(["x"]),
      filename: "act.xlsx",
    });
    const click = vi.fn();
    const revoke = vi.fn();
    const anchor = { click } as unknown as HTMLAnchorElement;
    const create = vi.spyOn(document, "createElement").mockReturnValue(anchor);
    const origCreate = URL.createObjectURL;
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = revoke;

    await downloadSettlementActXlsx({
      counterpartyId: "cp-1",
      from: "2026-10-01",
      to: "2026-10-14",
    });

    expect(remcardFetchBlob).toHaveBeenCalledWith(
      "/api/pro/wallet/settlements/act/export?counterpartyId=cp-1&from=2026-10-01&to=2026-10-14",
      { method: "GET" },
    );
    expect(click).toHaveBeenCalled();
    create.mockRestore();
    URL.createObjectURL = origCreate;
  });
});