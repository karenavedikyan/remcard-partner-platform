import { describe, expect, it } from "vitest";
import { doorQuoteListItemFixture } from "@/lib/organization-door-quotes/test-fixtures";
import {
  doorDeskListMatchesDocFilter,
  type DoorDeskDocFilterValue,
} from "@/lib/organization-door-quotes/desk-doc-filter";

describe("doorDeskListMatchesDocFilter", () => {
  const withKp = doorQuoteListItemFixture({
    id: "kp",
    docs: { kp: true, buy: false, task: false },
  });
  const withoutKp = doorQuoteListItemFixture({
    id: "no-kp",
    docs: { kp: false, buy: false, task: false },
  });

  it("«Есть КП» and «Нет КП» show only matching records", () => {
    const kpOnly = [withKp, withoutKp].filter((j) => doorDeskListMatchesDocFilter(j, "kp"));
    const noKpOnly = [withKp, withoutKp].filter((j) => doorDeskListMatchesDocFilter(j, "!kp"));

    expect(kpOnly.map((x) => x.id)).toEqual(["kp"]);
    expect(noKpOnly.map((x) => x.id)).toEqual(["no-kp"]);
  });

  it("empty filter matches all", () => {
    const all: DoorDeskDocFilterValue = "";
    expect(doorDeskListMatchesDocFilter(withKp, all)).toBe(true);
    expect(doorDeskListMatchesDocFilter(withoutKp, all)).toBe(true);
  });
});