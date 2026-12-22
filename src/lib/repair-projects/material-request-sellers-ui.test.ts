import { describe, expect, it } from "vitest";
import {
  materialRequestFreshSellerIds,
  materialRequestSellerRowStatus,
  materialRequestSellerSendButtonLabel,
  materialRequestSellerSendPrimary,
} from "@/lib/repair-projects/material-request-sellers-ui";
import type { MaterialRequestDto, MaterialRequestSellerOption } from "@/lib/repair-projects/purchase-types";

const seller = (id: string, name: string): MaterialRequestSellerOption => ({
  id,
  name,
  city: "Краснодар",
  about: "Материалы",
  logoUrl: null,
});

const baseRequest = (partial: Partial<MaterialRequestDto>): MaterialRequestDto => ({
  id: "req1",
  number: "ЗМ-1",
  sender: { name: "ООО «Демо»", logoUrl: null },
  status: "sent",
  fulfillment: "delivery",
  needDate: null,
  comment: null,
  lines: [],
  sentSellerIds: ["sl1"],
  eventLog: [],
  replies: [],
  chosenReplyId: null,
  brief: "",
  touched: true,
  sentAt: "2026-01-01T00:00:00.000Z",
  publicToken: "tok",
  linkRevoked: false,
  ...partial,
});

describe("materialRequestSellerSendButtonLabel", () => {
  it("labels fresh send count", () => {
    expect(materialRequestSellerSendButtonLabel(2, 1)).toBe("Отправить · 1");
    expect(materialRequestSellerSendButtonLabel(2, 0)).toBe("Отправить ещё раз");
    expect(materialRequestSellerSendButtonLabel(0, 0)).toBe("Отправить");
  });
});

describe("materialRequestSellerSendPrimary", () => {
  it("uses primary when there are fresh sellers or nothing picked", () => {
    expect(materialRequestSellerSendPrimary(2, 1)).toBe(true);
    expect(materialRequestSellerSendPrimary(2, 0)).toBe(false);
    expect(materialRequestSellerSendPrimary(0, 0)).toBe(true);
  });
});

describe("materialRequestSellerRowStatus", () => {
  it("shows replied when remcard reply matches seller name", () => {
    const request = baseRequest({
      replies: [
        {
          id: "r1",
          sellerName: "Стройбаза",
          via: "remcard",
          lines: [],
          deliveryRub: null,
          readyDays: null,
          note: null,
          declined: false,
          declineReason: null,
          createdAt: "",
          totals: { goods: 0, delivery: 0, total: 0, inStock: 0, positions: 0 },
        },
      ],
    });
    expect(materialRequestSellerRowStatus(seller("sl1", "Стройбаза"), request, new Set())).toBe(
      "replied",
    );
  });

  it("shows waiting for dispatched seller without reply", () => {
    const request = baseRequest({});
    expect(
      materialRequestSellerRowStatus(seller("sl1", "Стройбаза"), request, new Set(["sl1"])),
    ).toBe("waiting");
  });
});

describe("materialRequestFreshSellerIds", () => {
  it("returns only not yet dispatched ids", () => {
    expect(
      materialRequestFreshSellerIds(new Set(["a", "b", "c"]), new Set(["a"])),
    ).toEqual(["b", "c"]);
  });
});