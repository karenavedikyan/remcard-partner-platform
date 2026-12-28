import { afterEach, describe, expect, it } from "vitest";
import {
  buildDoorPurchaseBuySeedByK,
  clearDoorPurchaseBuySeed,
  readDoorPurchaseBuySeed,
  writeDoorPurchaseBuySeed,
} from "@/lib/organization-door-purchases/buy-seed";

describe("doorPurchaseBuySeed", () => {
  afterEach(() => {
    clearDoorPurchaseBuySeed("q-test");
  });

  it("builds byK from seller answer skipping unavailable", () => {
    const byK = buildDoorPurchaseBuySeedByK(
      [
        { k: "box", name: "Короб", unit: "шт", qty: 2, est: 50 },
        { k: "hinge", name: "Петля", unit: "шт", qty: 4, est: 10 },
      ],
      {
        prices: { box: 45, hinge: 9 },
        availability: { box: "yes", hinge: "no" },
        term: "2 дня",
      },
    );
    expect(byK).toEqual({ box: "45" });
  });

  it("writes and reads local seed", () => {
    writeDoorPurchaseBuySeed("q-test", { box: "99" });
    expect(readDoorPurchaseBuySeed("q-test")).toEqual({ box: "99" });
    clearDoorPurchaseBuySeed("q-test");
    expect(readDoorPurchaseBuySeed("q-test")).toBeNull();
  });
});