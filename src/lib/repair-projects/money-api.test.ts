import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchRepairProjectFiles,
  fetchRepairProjectMoney,
  patchRepairProjectFundEntry,
  postRepairProjectCustomerPayment,
} from "@/lib/repair-projects/api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("repair-projects money/files API paths", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue({ disclaimer: "", summary: {}, expenses: [] });
  });

  it("GET money", async () => {
    await fetchRepairProjectMoney("pr-1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-1/money", {
      signal: undefined,
    });
  });

  it("POST customer payment", async () => {
    await postRepairProjectCustomerPayment("pr-1", {
      sum: 50_000,
      date: "2026-12-01",
      comment: null,
    });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/customer-payments",
      {
        method: "POST",
        body: { sum: 50_000, date: "2026-12-01", comment: null },
      },
    );
  });

  it("PATCH fund row", async () => {
    await patchRepairProjectFundEntry("pr-1", "f-1", { paidSum: 1000 });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-1/fund/f-1", {
      method: "PATCH",
      body: { paidSum: 1000 },
    });
  });

  it("GET files", async () => {
    await fetchRepairProjectFiles("pr-1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-1/files", {
      signal: undefined,
    });
  });
});