import { describe, expect, it } from "vitest";
import { filterNavForRepairProjects, repairProjectsNavVisible } from "./access";
import { COMPANY_DESKTOP_NAV, STORE_DESKTOP_NAV } from "@/lib/business-nav/sections";
import { MASTER_DESKTOP_NAV } from "@/lib/master-nav/sections";

describe("repairProjectsNavVisible", () => {
  it("allows master and company", () => {
    expect(repairProjectsNavVisible({ navMode: "master" })).toBe(true);
    expect(repairProjectsNavVisible({ navMode: "business-company" })).toBe(true);
  });

  it("denies store and agent", () => {
    expect(repairProjectsNavVisible({ navMode: "business-store" })).toBe(false);
    expect(repairProjectsNavVisible({ navMode: "agent" })).toBe(false);
  });
});

describe("filterNavForRepairProjects", () => {
  it("keeps projects link for master nav", () => {
    const filtered = filterNavForRepairProjects(MASTER_DESKTOP_NAV, { navMode: "master" });
    expect(filtered.map((i) => i.label)).toContain("Проекты");
  });

  it("strips projects from store-facing desktop nav when company items leak in", () => {
    const filtered = filterNavForRepairProjects(COMPANY_DESKTOP_NAV, { navMode: "business-store" });
    expect(filtered.map((i) => i.label)).not.toContain("Проекты");
    expect(filterNavForRepairProjects(STORE_DESKTOP_NAV, { navMode: "business-store" }).map((i) => i.href)).not.toContain(
      "/projects",
    );
  });
});