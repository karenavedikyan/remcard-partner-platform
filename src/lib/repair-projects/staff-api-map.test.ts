import { describe, expect, it } from "vitest";
import { mapRepairProjectStaffListWire } from "@/lib/repair-projects/staff-api-map";

describe("mapRepairProjectStaffListWire", () => {
  it("maps B13 staff wire to UI rows", () => {
    expect(
      mapRepairProjectStaffListWire({
        staff: [
          { publicId: "emp-9", name: "Олег", position: "Прораб" },
          { publicId: "emp-10", name: "Без должности", position: null },
        ],
      }),
    ).toEqual({
      staff: [
        { employeePublicId: "emp-9", name: "Олег", roleLabel: "Прораб" },
        { employeePublicId: "emp-10", name: "Без должности", roleLabel: null },
      ],
    });
  });
});