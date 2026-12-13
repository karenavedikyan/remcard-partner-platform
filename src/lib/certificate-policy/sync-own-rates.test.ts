import { describe, expect, it } from "vitest";
import { syncOwnRates } from "./sync-own-rates";

describe("syncOwnRates", () => {
  it("adds pending own rows with 10% default and removes stale own rows", () => {
    const next = syncOwnRates(
      [
        { category: "doors", categoryLabel: "Двери", poolPercent: 15 },
        { category: "own-service-old", categoryLabel: "Старое", poolPercent: 8 },
      ],
      [{ category: "own-service-pool", label: "Бассейны", pending: true }],
    );
    expect(next.find((r) => r.category === "doors")?.poolPercent).toBe(15);
    expect(next.find((r) => r.category === "own-service-old")).toBeUndefined();
    const own = next.find((r) => r.category === "own-service-pool");
    expect(own?.poolPercent).toBe(10);
    expect(own?.categoryLabel).toBe("Бассейны");
  });
});