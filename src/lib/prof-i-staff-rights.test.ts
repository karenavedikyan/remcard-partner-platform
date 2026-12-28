import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  STAFF_RIGHT_GROUPS,
  staffRightAllowed,
  staffRightsEmployerFromPartnerType,
  visibleStaffRightGroups,
} from "./prof-i-staff-rights.ts";

describe("prof-i-staff-rights", () => {
  it("matches prototype group titles in order", () => {
    assert.deepEqual(STAFF_RIGHT_GROUPS.map(([title]) => title), [
      "Клиенты и продажи",
      "Проекты",
      "Расчёты с партнёрами",
      "Управление",
    ]);
  });

  it("hides project rights for store employer", () => {
    assert.equal(staffRightAllowed("store", "projects"), false);
    assert.equal(staffRightAllowed("store", "projectsAll"), false);
    assert.equal(staffRightAllowed("store", "quotes"), true);
    assert.equal(staffRightAllowed("store", "orders"), true);
    assert.equal(staffRightAllowed("company", "quotes"), true);
    assert.equal(staffRightAllowed("company", "orders"), true);
    assert.equal(
      visibleStaffRightGroups("store").some(([title]) => title === "Проекты"),
      false,
    );
  });

  it("shows project rights for company employer", () => {
    const titles = visibleStaffRightGroups("company").map(([title]) => title);
    assert.ok(titles.includes("Проекты"));
  });

  it("does not offer requests (server not enforced yet)", () => {
    for (const employer of ["company", "store", "specialist"] as const) {
      assert.equal(staffRightAllowed(employer, "requests"), false);
    }
  });

  it("hides orders for specialist (MASTER) employer", () => {
    assert.equal(staffRightsEmployerFromPartnerType("MASTER"), "specialist");
    assert.equal(staffRightAllowed("specialist", "orders"), false);
    assert.equal(staffRightAllowed("specialist", "quotes"), true);
    assert.equal(staffRightAllowed("specialist", "projects"), true);
    const sales = visibleStaffRightGroups("specialist")
      .find(([title]) => title === "Клиенты и продажи")?.[1]
      .map((row) => row.id);
    assert.ok(sales?.includes("quotes"));
    assert.equal(sales?.includes("orders"), false);
  });

  it("marks five new rights as fresh in the checklist", () => {
    const freshIds = STAFF_RIGHT_GROUPS.flatMap(([, rows]) =>
      rows.filter((row) => row.fresh).map((row) => row.id),
    );
    assert.deepEqual(freshIds, ["requests", "orders", "quotes", "projects", "projectsAll"]);
  });
});