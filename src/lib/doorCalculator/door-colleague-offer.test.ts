import { describe, expect, it } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  buildDoorColleagueLinkBody,
  doorColleagueStateForLink,
} from "@/lib/doorCalculator/door-colleague-offer";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";

function sampleSession(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [newOpening(1)],
    step: 4,
    cur: 0,
    modelId: "m1",
    prices: { blade: 10000 },
    pricesFor: "m1",
    disc: "",
    share: true,
    obj: { client: "Анна", phone: "+7 900", address: "Москва" },
    manual: { on: false, name: "", maker: "" },
    variants: [],
    vi: 0,
    purchaseLines: [{ k: "x", n: "Короб", qty: 1, unit: "шт", est: 100 }],
  } as DoorWizardSessionPayload;
}

describe("door colleague offer", () => {
  it("doorColleagueStateForLink убирает закупку и контакты клиента", () => {
    const state = doorColleagueStateForLink(sampleSession()) as {
      obj?: { client?: string; phone?: string };
      purchaseLines?: unknown;
    };
    expect(state.purchaseLines).toBeUndefined();
    expect(state.obj?.client).toBe("");
    expect(state.obj?.phone).toBe("");
  });

  it("buildDoorColleagueLinkBody передаёт showPrices и мета", () => {
    const body = buildDoorColleagueLinkBody({
      session: sampleSession(),
      grandTotal: 50000,
      showPrices: false,
    });
    expect(body.showPrices).toBe(false);
    expect(body.total).toBe(50000);
    expect(body.title).toMatch(/Двери/);
    expect(body.meta).toMatch(/проём/);
  });
});