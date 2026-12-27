import { describe, expect, it } from "vitest";
import { formatDoorQuoteMineJournalDate } from "@/lib/organization-door-quotes/mine-journal-date";

describe("formatDoorQuoteMineJournalDate", () => {
  const now = new Date(2026, 11, 27, 15, 0);

  it("formats same calendar day", () => {
    const iso = new Date(2026, 11, 27, 10, 40).toISOString();
    expect(formatDoorQuoteMineJournalDate(iso, now)).toBe("сегодня, 10:40");
  });

  it("formats yesterday", () => {
    const iso = new Date(2026, 11, 26, 9, 0).toISOString();
    expect(formatDoorQuoteMineJournalDate(iso, now)).toBe("вчера");
  });

  it("formats older as DD.MM", () => {
    const iso = new Date(2026, 10, 5, 9, 0).toISOString();
    expect(formatDoorQuoteMineJournalDate(iso, now)).toBe("05.11");
  });
});