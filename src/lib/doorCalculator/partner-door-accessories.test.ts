import { describe, expect, it } from "vitest";
import { parsePartnerDoorAccessoriesResponse } from "./partner-door-accessories";

describe("parsePartnerDoorAccessoriesResponse", () => {
  it("maps wire items and skips invalid rows", () => {
    const items = parsePartnerDoorAccessoriesResponse({
      items: [
        { kind: "nal", name: "Наличник белый", price: 580 },
        { kind: "unknown", name: "X", price: 1 },
        { kind: "box", name: "", price: 10 },
      ],
    });
    expect(items).toEqual([
      {
        kind: "nal",
        name: "Наличник белый",
        price: 580,
        purchasePrice: null,
        color: undefined,
        coating: undefined,
        trimType: undefined,
        doorKeys: undefined,
        lengthMm: null,
        photoUrl: null,
      },
    ]);
  });

  it("maps photoUrl when present", () => {
    const items = parsePartnerDoorAccessoriesResponse({
      items: [{ kind: "handle", name: "Ручка", price: 100, photoUrl: "https://cdn/x.jpg" }],
    });
    expect(items[0]?.photoUrl).toBe("https://cdn/x.jpg");
  });

  it("resolves relative catalog-media photoUrl to public site", () => {
    const items = parsePartnerDoorAccessoriesResponse({
      items: [
        {
          kind: "nal",
          name: "Наличник",
          price: 100,
          photoUrl: "/api/catalog-media/p007/preview",
        },
      ],
    });
    expect(items[0]?.photoUrl).toMatch(/\/api\/catalog-media\/p007\/preview$/);
    expect(items[0]?.photoUrl).toMatch(/^https?:\/\//);
  });

  it("returns empty list for invalid payload", () => {
    expect(parsePartnerDoorAccessoriesResponse(null)).toEqual([]);
  });
});