import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteRepairProjectRate,
  deleteRepairProjectRatesIntegration,
  fetchRepairProjectRates,
  patchRepairProjectRate,
  postRepairProjectCalcApplyRates,
  postRepairProjectRate,
  postRepairProjectRatesImport,
  postRepairProjectRatesIntegration,
} from "@/lib/repair-projects/api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("repair-projects rates api", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue({ rates: [], works: [], integration: null });
  });

  it("uses partner rates collection path", async () => {
    await fetchRepairProjectRates();
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates");
  });

  it("posts create, patch, delete and import", async () => {
    await postRepairProjectRate({ name: "Штукатурка", unit: "м²", price: 650 });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates", {
      method: "POST",
      body: { name: "Штукатурка", unit: "м²", price: 650 },
    });

    await patchRepairProjectRate("r-1", { price: 700 });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/r-1", {
      method: "PATCH",
      body: { price: 700 },
    });

    await deleteRepairProjectRate("r-2");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/r-2", {
      method: "DELETE",
    });

    await postRepairProjectRatesImport({
      rows: [{ name: "A", unit: "шт", price: 1 }],
    });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/import", {
      method: "POST",
      body: { rows: [{ name: "A", unit: "шт", price: 1 }] },
    });
  });

  it("posts and deletes integration request", async () => {
    await postRepairProjectRatesIntegration({
      program: "1c",
      programLabel: "1С",
      contact: "+7",
      syncRates: true,
      syncGoods: false,
    });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/integration", {
      method: "POST",
      body: {
        program: "1c",
        programLabel: "1С",
        contact: "+7",
        syncRates: true,
        syncGoods: false,
      },
    });

    await deleteRepairProjectRatesIntegration();
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/integration", {
      method: "DELETE",
    });
  });

  it("applies partner rates to a calc", async () => {
    await postRepairProjectCalcApplyRates("pr-1", "calc-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/calcs/calc-1/apply-rates",
      { method: "POST", body: {} },
    );
  });
});