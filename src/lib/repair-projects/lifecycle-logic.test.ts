// @vitest-environment node
import { describe, expect, it } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import {
  isRepairProjectUnavailableError,
  repairProjectBulkResultSay,
  repairProjectCanDownload,
  repairProjectListEmptyMessage,
  repairProjectListScope,
  repairProjectTrashDaysLeftLabel,
} from "@/lib/repair-projects/lifecycle-logic";
import { REPAIR_PROJECT_NOT_LEAD_CODE, REPAIR_PROJECT_UNAVAILABLE_CODE } from "@/lib/repair-projects/lifecycle-types";

describe("lifecycle logic", () => {
  it("maps list chips to API scope", () => {
    expect(repairProjectListScope("archive")).toBe("archive");
    expect(repairProjectListScope("trash")).toBe("trash");
    expect(repairProjectListScope("all")).toBe("active");
  });

  it("formats trash label", () => {
    expect(repairProjectTrashDaysLeftLabel(7)).toBe("Удалится через 7 дней");
    expect(repairProjectTrashDaysLeftLabel(null)).toBeNull();
  });

  it("empty messages match prototype", () => {
    expect(repairProjectListEmptyMessage("trash")).toMatch(/Корзина пуста/);
    expect(repairProjectListEmptyMessage("archive")).toMatch(/В архиве пока пусто/);
  });

  it("download rights", () => {
    expect(
      repairProjectCanDownload({ viewerRole: "lead", downloadForWorkers: false }),
    ).toBe(true);
    expect(
      repairProjectCanDownload({ viewerRole: "executor", downloadForWorkers: true }),
    ).toBe(true);
    expect(
      repairProjectCanDownload({ viewerRole: "executor", downloadForWorkers: false }),
    ).toBe(false);
  });

  it("bulk say partial lead", () => {
    const msg = repairProjectBulkResultSay(
      { done: ["1"], skipped: [{ id: "2", reason: "not_lead" }] },
      {
        doneOne: "Ок",
        doneMany: (n) => `Готово ${n}`,
        none: "Нет",
        partialLead: ". Чужие ({n})",
      },
    );
    expect(msg).toContain("Чужие (1)");
  });

  it("detects unavailable and not_lead errors", () => {
    expect(
      isRepairProjectUnavailableError(
        new RemcardApiError(410, "x", { errorCode: REPAIR_PROJECT_UNAVAILABLE_CODE }),
      ),
    ).toBe(true);
    expect(
      isRepairProjectUnavailableError(
        new RemcardApiError(403, "x", { code: REPAIR_PROJECT_NOT_LEAD_CODE }),
      ),
    ).toBe(false);
  });
});