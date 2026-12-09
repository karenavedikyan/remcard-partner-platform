import { describe, expect, it } from "vitest";
import { repairProjectPublicCityLabel } from "@/lib/repair-projects/repair-project-public-city";

describe("repairProjectPublicCityLabel", () => {
  it("maps catalog slug to Russian label", () => {
    expect(repairProjectPublicCityLabel("krasnodar")).toBe("Краснодар");
  });

  it("hides unknown slug", () => {
    expect(repairProjectPublicCityLabel("unknown-city-slug")).toBeNull();
  });

  it("uses locality name for custom city", () => {
    expect(repairProjectPublicCityLabel("other", " Геленджик ")).toBe("Геленджик");
  });

  it("prefers server lookup over stub", () => {
    expect(repairProjectPublicCityLabel("sochi", null, { sochi: "Сочи" })).toBe("Сочи");
  });
});