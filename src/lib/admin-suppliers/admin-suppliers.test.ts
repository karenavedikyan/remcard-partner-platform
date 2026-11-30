import { describe, expect, it } from "vitest";
import { SUPPLIER_FILTER_OPTIONS, SUPPLIER_STATUS_LABELS } from "./labels";
import {
  fixtureAdminSupplierAction,
  fixtureAdminSupplierDetail,
  fixtureListAdminSuppliers,
} from "./fixtures";

describe("admin-suppliers lib", () => {
  it("includes REVOKED in filter options", () => {
    expect(SUPPLIER_FILTER_OPTIONS.some((o) => o.id === "REVOKED")).toBe(true);
  });

  it("lists applications with status counts", () => {
    const res = fixtureListAdminSuppliers("ALL");
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.counts.REVOKED).toBeGreaterThanOrEqual(1);
  });

  it("approves pending application", () => {
    const row = fixtureAdminSupplierAction("sup-app-1", "approve", { message: "ok" });
    expect(row?.status).toBe("APPROVED");
    expect(SUPPLIER_STATUS_LABELS[row!.status]).toBe("Одобрен");
  });

  it("loads detail by id", () => {
    const d = fixtureAdminSupplierDetail("sup-app-2");
    expect(d?.partnerName).toBe("Тандор");
  });
});