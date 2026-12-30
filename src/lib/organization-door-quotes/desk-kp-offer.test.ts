import { describe, expect, it } from "vitest";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import {
  buildDoorQuoteDeskKpOfferPayload,
  DOOR_QUOTE_DESK_KP_BAD_STATE_MESSAGE,
} from "@/lib/organization-door-quotes/desk-kp-offer";

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
  color: "Белый",
};

function baseSession(): DoorWizardSessionPayload {
  const openings = [newOpening(1)];
  openings[0].blade = "800";
  openings[0].h = 2000;
  openings[0].w = 800;
  return {
    v: 1,
    openings,
    step: 4,
    cur: 0,
    modelId: model.id,
    manual: { on: false, name: "", maker: "" },
    prices: { blade: 9800 },
    pricesFor: model.id,
    accessoryPicks: {},
    disc: "",
    share: true,
    obj: { client: "Анна", phone: "+7", address: "Москва" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

describe("buildDoorQuoteDeskKpOfferPayload", () => {
  it("matches buildOfferPayload for saved session", () => {
    const session = baseSession();
    const expected = buildOfferPayload(
      session.openings,
      model,
      session.prices,
      session.disc,
      session.share,
      session.obj,
      session.accessoryPicks,
      false,
      false,
      [],
      null,
    );
    const built = buildDoorQuoteDeskKpOfferPayload({
      state: session as unknown as Record<string, unknown>,
      catalog: [model],
      rateItems: [],
    });
    expect(built?.grandTotal).toBe(expected.grandTotal);
    expect(built?.rows.length).toBe(expected.rows.length);
  });

  it("returns null for empty state", () => {
    expect(
      buildDoorQuoteDeskKpOfferPayload({
        state: {},
        catalog: [model],
        rateItems: [],
      }),
    ).toBeNull();
  });

  it("exports user-facing error message", () => {
    expect(DOOR_QUOTE_DESK_KP_BAD_STATE_MESSAGE).toMatch(/собрать нельзя/);
  });
});