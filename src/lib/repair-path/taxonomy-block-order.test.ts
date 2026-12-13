import { describe, expect, it } from "vitest";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import { buildRepairPathIndex } from "./taxonomy-index";

describe("repair-path taxonomy block item order", () => {
  it("orders svc-turnkey items by contract itemIds", () => {
    const index = buildRepairPathIndex(QA_REPAIR_PATH_TAXONOMY);
    const turnkey = index.blocksBySet.services.find((b) => b.id === "svc-turnkey");
    expect(turnkey).toBeDefined();
    const labels = turnkey!.itemIds.map((id) => {
      const row = index.items.get(`services:${id}`);
      expect(row, id).toBeDefined();
      return row!.labelPlain;
    });
    expect(labels.slice(0, 7)).toEqual([
      "Прораб",
      "Мастер-универсал",
      "Технадзор",
      "Приёмщик квартиры",
      "Обследование, замеры",
      "Инженер-наладчик",
    ]);
  });
});