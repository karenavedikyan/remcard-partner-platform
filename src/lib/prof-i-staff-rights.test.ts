import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  STAFF_RIGHT_GROUPS,
  staffRightAllowed,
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
    assert.equal(staffRightAllowed("store", "quotes"), false);
    assert.equal(staffRightAllowed("company", "quotes"), true);
    assert.equal(
      visibleStaffRightGroups("store").some(([title]) => title === "Проекты"),
      false,
    );
  });

  it("shows project rights for company employer", () => {
    const titles = visibleStaffRightGroups("company").map(([title]) => title);
    assert.ok(titles.includes("Проекты"));
  });

  it("does not offer rights the server does not enforce yet", () => {
    for (const employer of ["company", "store"] as const) {
      assert.equal(staffRightAllowed(employer, "orders"), false);
      assert.equal(staffRightAllowed(employer, "requests"), false);
    }
  });

  it("marks five new rights as fresh in the checklist", () => {
    const freshIds = STAFF_RIGHT_GROUPS.flatMap(([, rows]) =>
      rows.filter((row) => row.fresh).map((row) => row.id),
    );
    assert.deepEqual(freshIds, ["requests", "orders", "quotes", "projects", "projectsAll"]);
  });
});