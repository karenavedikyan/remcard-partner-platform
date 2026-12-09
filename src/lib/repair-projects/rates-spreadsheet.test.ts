import { describe, expect, it } from "vitest";
import { readCsvSpreadsheet } from "@/lib/repair-projects/rates-spreadsheet";

describe("rates-spreadsheet", () => {
  it("reads semicolon csv with quoted fields", () => {
    const text = "\uFEFFВид;Работа;Ед.;Цена\nПлитка;\"Укладка; плитки\";м²;1950";
    const buf = new TextEncoder().encode(text).buffer;
    const rows = readCsvSpreadsheet(buf);
    expect(rows[1]?.[1]).toBe("Укладка; плитки");
    expect(rows[1]?.[3]).toBe("1950");
  });
});