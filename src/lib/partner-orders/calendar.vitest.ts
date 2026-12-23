// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatPartnerOrderVisitAt } from "@/lib/partner-orders/calendar";

const ref = new Date(2026, 11, 22, 12, 0, 0);

describe("formatPartnerOrderVisitAt", () => {
  it("сегодня и завтра с временем", () => {
    expect(formatPartnerOrderVisitAt("2026-12-22T09:00:00", ref)?.startsWith("сегодня,")).toBe(true);
    expect(formatPartnerOrderVisitAt("2026-12-23T09:00:00", ref)).toMatch(/^завтра, 09:00$/);
  });

  it("будущий день: «чт, 24 декабря, 09:00»", () => {
    const label = formatPartnerOrderVisitAt("2026-12-24T09:00:00", ref);
    expect(label).toMatch(/^чт, 24 декабря, 09:00$/);
  });

  it("нет визита — null", () => {
    expect(formatPartnerOrderVisitAt(null, ref)).toBeNull();
  });
});