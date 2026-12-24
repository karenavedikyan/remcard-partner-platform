import { describe, expect, it } from "vitest";
import {
  repairProjectDetailTabAllowed,
  repairProjectExportAllowsFull,
  repairProjectRouteActionAllowed,
  repairProjectShowCalcsTab,
  repairProjectShowMoneyTab,
} from "@/lib/repair-projects/repair-project-viewer-rights";
import type { RepairProjectViewer } from "@/lib/repair-projects/detail-types";

const lead = (flags?: Partial<RepairProjectViewer>): RepairProjectViewer => ({
  userId: "u",
  memberId: "m",
  role: "lead",
  isLead: true,
  canSeeMoney: true,
  canViewQuotes: true,
  ...flags,
});

const executor = (flags?: Partial<RepairProjectViewer>): RepairProjectViewer => ({
  userId: "u",
  memberId: "m",
  role: "executor",
  isLead: false,
  canSeeMoney: true,
  canViewQuotes: true,
  ...flags,
});

describe("repair-project-viewer-rights", () => {
  it("shows both tabs when flags are true", () => {
    const v = lead();
    expect(repairProjectShowMoneyTab(v)).toBe(true);
    expect(repairProjectShowCalcsTab(v)).toBe(true);
  });

  it("hides money tab and actions when canSeeMoney is false", () => {
    const v = lead({ canSeeMoney: false });
    expect(repairProjectShowMoneyTab(v)).toBe(false);
    expect(repairProjectDetailTabAllowed("money", v)).toBe(false);
    expect(repairProjectRouteActionAllowed("tab:money", v)).toBe(false);
  });

  it("hides calcs when canViewQuotes is false", () => {
    const v = lead({ canViewQuotes: false });
    expect(repairProjectShowCalcsTab(v)).toBe(false);
    expect(repairProjectRouteActionAllowed("tab:calcs", v)).toBe(false);
    expect(repairProjectRouteActionAllowed("view:cust", v)).toBe(false);
  });

  it("export full requires lead role and canSeeMoney", () => {
    expect(repairProjectExportAllowsFull("lead", lead())).toBe(true);
    expect(repairProjectExportAllowsFull("executor", executor())).toBe(false);
    expect(repairProjectExportAllowsFull("lead", lead({ canSeeMoney: false }))).toBe(false);
    expect(repairProjectExportAllowsFull("executor", executor({ canSeeMoney: true }))).toBe(false);
  });
});