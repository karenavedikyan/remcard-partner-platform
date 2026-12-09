import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteRepairProjectRate,
  deleteRepairProjectRatesIntegration,
  fetchRepairProjectRates,
  patchRepairProjectRate,
  postRepairProjectCalcApplyRates,
  postRepairProjectRate,
  postRepairProjectRatesIntegration,
  repairProjectRatesExportHref,
  repairProjectRatesTemplateHref,
} from "@/lib/repair-projects/api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("repair-projects rates api", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue({
      scope: "user",
      rates: [],
      count: 0,
      max: 2000,
      integrationRequest: null,
    });
  });

  it("uses partner rates collection path", async () => {
    await fetchRepairProjectRates();
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates");
  });

  it("posts create and patches price only", async () => {
    remcardFetch.mockResolvedValueOnce({ id: "r-new" });
    await postRepairProjectRate({ name: "Штукатурка", unit: "м²", price: 650 });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates", {
      method: "POST",
      body: { name: "Штукатурка", unit: "м²", price: 650 },
    });

    remcardFetch.mockResolvedValueOnce({ id: "r-1", price: 700 });
    await patchRepairProjectRate("r-1", { price: 700 });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/r-1", {
      method: "PATCH",
      body: { price: 700 },
    });

    remcardFetch.mockResolvedValueOnce({ ok: true });
    await deleteRepairProjectRate("r-2");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/rates/r-2", {
      method: "DELETE",
    });
  });

  it("posts and deletes integration request", async () => {
    remcardFetch.mockResolvedValueOnce({ id: "int-1", program: "1c", contact: "+7" });
    await postRepairProjectRatesIntegration({ program: "1c", contact: "+7" });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/rates/integration-request",
      {
        method: "POST",
        body: { program: "1c", contact: "+7" },
      },
    );

    remcardFetch.mockResolvedValueOnce({ ok: true });
    await deleteRepairProjectRatesIntegration();
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/rates/integration-request",
      { method: "DELETE" },
    );
  });

  it("exposes template and export proxy hrefs", () => {
    expect(repairProjectRatesTemplateHref()).toContain("/rates/template");
    expect(repairProjectRatesExportHref("csv")).toContain("format=csv");
  });

  it("applies partner rates to a calc", async () => {
    await postRepairProjectCalcApplyRates("pr-1", "calc-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/calcs/calc-1/apply-rates",
      { method: "POST", body: {} },
    );
  });
});