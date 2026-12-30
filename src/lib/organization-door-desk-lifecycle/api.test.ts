// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  postOrganizationDoorPurchasesBulk,
  postOrganizationDoorQuotesBulk,
} from "@/lib/organization-door-desk-lifecycle/api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("door desk bulk api", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
  });

  it("posts door-quotes bulk", async () => {
    remcardFetch.mockResolvedValue({ done: ["a"], skipped: [] });
    await postOrganizationDoorQuotesBulk({ action: "archive", ids: ["a"] });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/organization/door-quotes/bulk", {
      method: "POST",
      body: { action: "archive", ids: ["a"] },
    });
  });

  it("posts door-purchases bulk", async () => {
    remcardFetch.mockResolvedValue({ done: ["p1"], skipped: [] });
    await postOrganizationDoorPurchasesBulk({ action: "trash", ids: ["p1"] });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/organization/door-purchases/bulk", {
      method: "POST",
      body: { action: "trash", ids: ["p1"] },
    });
  });
});