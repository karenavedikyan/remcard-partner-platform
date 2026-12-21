import { describe, expect, it } from "vitest";
import { cabinetVariantsForPartnerType } from "./role-filter";

describe("cabinetVariantsForPartnerType", () => {
  it("lists specialist drawn variants for MASTER", () => {
    const ids = cabinetVariantsForPartnerType("MASTER").map((v) => v.id);
    expect(ids).toEqual(["c1", "c2", "c3", "c4", "c5"]);
  });

  it("lists store variant for STORE", () => {
    expect(cabinetVariantsForPartnerType("STORE").map((v) => v.id)).toEqual(["m3"]);
  });

  it("lists company variants for COMPANY", () => {
    expect(cabinetVariantsForPartnerType("COMPANY").map((v) => v.id)).toEqual(["k2", "k3"]);
  });

  it("returns empty list for unknown partner type", () => {
    expect(cabinetVariantsForPartnerType(null)).toEqual([]);
    expect(cabinetVariantsForPartnerType("AGENT")).toEqual([]);
  });
});