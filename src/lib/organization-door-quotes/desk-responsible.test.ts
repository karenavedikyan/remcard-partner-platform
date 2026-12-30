import { describe, expect, it } from "vitest";
import { doorDeskListMatchesStaffFilter } from "@/lib/organization-door-quotes/desk-responsible";
import { doorQuoteListItemFixture } from "@/lib/organization-door-quotes/test-fixtures";

describe("doorDeskListMatchesStaffFilter", () => {
  const ownerItem = doorQuoteListItemFixture({ id: "q-owner", responsible: null });
  const mariaItem = doorQuoteListItemFixture({
    id: "q-maria",
    responsible: { userId: "u-maria", name: "Мария Орлова" },
  });

  it("shows only records for the selected employee", () => {
    expect(doorDeskListMatchesStaffFilter(ownerItem, "*")).toBe(true);
    expect(doorDeskListMatchesStaffFilter(mariaItem, "*")).toBe(true);

    expect(doorDeskListMatchesStaffFilter(ownerItem, "me")).toBe(true);
    expect(doorDeskListMatchesStaffFilter(mariaItem, "me")).toBe(false);

    expect(doorDeskListMatchesStaffFilter(ownerItem, "u-maria")).toBe(false);
    expect(doorDeskListMatchesStaffFilter(mariaItem, "u-maria")).toBe(true);
  });
});