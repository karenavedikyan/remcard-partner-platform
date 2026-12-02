import { describe, expect, it, beforeEach } from "vitest";
import {
  fixtureAdminSupplierAction,
  fixtureAdminSupplierDetail,
  fixtureListAdminSuppliers,
} from "./fixtures";

describe("admin-suppliers wire contract", () => {
  beforeEach(() => {
    // fixtures are module state
  });

  it("returns list rows with organizationId and backend fields", () => {
    const list = fixtureListAdminSuppliers("ALL");
    expect(list[0]?.organizationId).toBeTruthy();
    expect(list[0]?.applicationSubmittedAt).toBeTruthy();
    expect(list[0]?.supplierRoleLabel).toBeTruthy();
  });

  it("returns detail with profile and categories", () => {
    const detail = fixtureAdminSupplierDetail("tandoor");
    expect(detail?.profile.name).toBe("Оптовик");
    expect(detail?.profile.supplierDisplayName).toBe("Тандор");
    expect(detail?.categories.length).toBeGreaterThan(0);
    expect(detail?.org.organizationId).toBe("tandoor");
  });

  it("list exposes both organization name and trade name for bootstrap supplier", () => {
    const tandoor = fixtureListAdminSuppliers("ALL").find((r) => r.organizationId === "tandoor");
    expect(tandoor?.name).toBe("Оптовик");
    expect(tandoor?.supplierDisplayName).toBe("Тандор");
  });

  it("approve sends categories shape", () => {
    const detail = fixtureAdminSupplierAction("org-optovik", "approve", {
      categories: [{ category: "doors", approved: true }],
    });
    expect(detail?.categories.find((c) => c.category === "doors")?.approved).toBe(true);
  });

  it("revise requires reason in fixture state", () => {
    const detail = fixtureAdminSupplierAction("org-dubrava", "revise", {
      reason: "Уточните договор",
    });
    expect(detail?.profile.question).toBe("Уточните договор");
  });
});