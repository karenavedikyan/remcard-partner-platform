import { describe, expect, it } from "vitest";
import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import {
  buildDoorColleagueLinkBody,
  doorColleagueStateForLink,
} from "@/lib/doorCalculator/door-colleague-offer";
import { doorClientOfferSnapshotForApi } from "@/lib/doorCalculator/door-client-offer";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";

const model: DoorCatalogModel = {
  id: "m1",
  name: "Шторм-2",
  maker: "Тандор",
  price: 10000,
  purchasePrice: 6100,
  blades: [{ w: 800, from: 800, to: 900 }],
  section: "inter",
};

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

function colleagueOfferSnapshot() {
  const obj = { client: "", phone: "", address: "" };
  return doorClientOfferSnapshotForApi(
    buildOfferPayload(
      sampleSession().openings,
      model,
      { blade: 10000, box: 1200 },
      "",
      true,
      obj,
    ),
  );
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

  it("buildDoorColleagueLinkBody передаёт offer с названием модели из каталога", () => {
    const offer = colleagueOfferSnapshot();
    expect(offer.model.name).toBe("Шторм-2");

    const body = buildDoorColleagueLinkBody({
      quoteId: "dq-peer-src",
      session: sampleSession(),
      grandTotal: 50000,
      showPrices: true,
      offer,
    });
    expect(body.quoteId).toBe("dq-peer-src");
    expect(body.showPrices).toBe(true);
    expect(body.total).toBe(50000);
    expect(body.title).toMatch(/Двери/);
    expect(body.meta).toMatch(/проём/);
    expect(body.offer.model.name).toBe("Шторм-2");
    expect(body.offer.purchaseLines).toBeUndefined();
  });
});