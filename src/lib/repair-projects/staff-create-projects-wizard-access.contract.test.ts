// @vitest-environment node
/**
 * Контракт remcard-navigator (ветка cursor/staff-rights-projects): мастер для сотрудника без canCreateProjects → 403.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const NAV_ROOT =
  process.env.REMCARD_NAVIGATOR_ROOT ??
  path.resolve("/agent/repos/remcard-navigator/src");

function readNavigator(rel: string): string {
  return readFileSync(path.join(NAV_ROOT, rel), "utf8");
}

const WIZARD_ROUTES = [
  "app/api/pro/repair-projects/reference/calculator/route.ts",
  "app/api/pro/repair-projects/reference/navigator/route.ts",
  "app/api/pro/repair-projects/estimate/route.ts",
  "app/api/pro/repair-projects/wizard/offer/route.ts",
  "app/api/pro/repair-projects/wizard/worker-link/route.ts",
  "app/api/pro/repair-projects/drafts/[id]/route.ts",
  "app/api/pro/repair-projects/route.ts",
] as const;

describe("staff wizard API access (navigator contract)", () => {
  it("wizard and create routes use requireRepairProjectWizard or requireRepairProjectCreate", () => {
    for (const rel of WIZARD_ROUTES) {
      const src = readNavigator(rel);
      expect(
        src.includes("requireRepairProjectWizard") ||
          src.includes("requireRepairProjectCreate"),
      ).toBe(true);
    }
  });

  it("requireRepairProjectWizard allows staff only with create lead (documented in http.ts)", () => {
    const http = readNavigator("lib/repairProjects/http.ts");
    expect(http).toContain("canCreateProjects");
    expect(http).toContain("resolveRepairProjectCreateLeadUserId");
    expect(http).toContain("repairProjectsStaffCreateForbiddenResponse");
  });

  it("integration test documents 403 for staff without create on estimate and POST list", () => {
    const integration = readNavigator(
      "app/api/pro/repair-projects/__tests__/staff-rights-projects.e2e.pg.integration.test.ts",
    );
    expect(integration).toContain("expect(await callEstimate({ calculatorAnswers: CALC })).toBe(403)");
    expect(integration).toContain("callRoot('POST'");
    expect(integration).toContain(".status).toBe(403");
  });
});