// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { patchRepairProject } from "@/lib/repair-projects/api";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("patchRepairProject", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
  });

  it("PATCHes project root with customer body and returns detail", async () => {
    const body = {
      customer: {
        mode: "new" as const,
        kind: "person" as const,
        title: "Иван Петров",
        members: [{ name: "Иван Петров", main: true }],
      },
      address: "ул. Тест, 1",
      workStartDate: "2027-03-01",
      workFinishDate: "2027-08-01",
    };
    remcardFetch.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
    await expect(patchRepairProject("p1", body)).resolves.toEqual(DETAIL_FIXTURE_ACTIVE);
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1", {
      method: "PATCH",
      body,
    });
  });
});