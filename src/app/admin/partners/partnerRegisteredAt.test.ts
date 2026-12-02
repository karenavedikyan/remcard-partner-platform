import { describe, expect, it } from "vitest";
import {
  formatPartnerRegisteredAtDate,
  formatPartnerRegisteredAtDateTime,
} from "./partnerRegistryPresentation";

describe("partner registeredAt formatting (Europe/Moscow)", () => {
  it("formats date as dd.mm.yyyy in Moscow", () => {
    // 2024-01-15 10:00 UTC = 13:00 MSK
    expect(formatPartnerRegisteredAtDate("2024-01-15T10:00:00.000Z")).toBe("15.01.2024");
  });

  it("uses Moscow calendar day across UTC midnight boundary", () => {
    // 2024-01-14 22:30 UTC = 2024-01-15 01:30 MSK
    expect(formatPartnerRegisteredAtDate("2024-01-14T22:30:00.000Z")).toBe("15.01.2024");
  });

  it("formats detail date-time in Moscow", () => {
    const label = formatPartnerRegisteredAtDateTime("2024-01-15T10:00:00.000Z");
    expect(label).toMatch(/15\.01\.2024/);
    expect(label).toMatch(/13:00/);
  });

  it("returns empty string when createdAt is missing or invalid (pre-backend)", () => {
    expect(formatPartnerRegisteredAtDate(undefined)).toBe("");
    expect(formatPartnerRegisteredAtDate(null)).toBe("");
    expect(formatPartnerRegisteredAtDate("")).toBe("");
    expect(formatPartnerRegisteredAtDate("not-a-date")).toBe("");
    expect(formatPartnerRegisteredAtDateTime(undefined)).toBe("");
    expect(formatPartnerRegisteredAtDateTime(null)).toBe("");
  });
});
