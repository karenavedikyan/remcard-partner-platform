import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectMaterialRequestSheet } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestSheet";
import { OFFER_BRAND_SNAP_LOGO_DATA_URL } from "@/components/repair-projects/offer/offer-brand-snap-harness";
import type { MaterialRequestDto, PurchaseRow } from "@/lib/repair-projects/purchase-types";
import "@/components/repair-projects/repair-projects.global.css";

function requestFixture(
  sender: MaterialRequestDto["sender"],
): MaterialRequestDto {
  return {
    id: "req1",
    number: "ЗМ-021",
    sender,
    status: "sent",
    fulfillment: "delivery",
    touched: true,
    brief: "",
    needDate: "2026-12-15",
    comment: null,
    lines: [{ key: "row-cable" }],
    sentSellerIds: [],
    eventLog: [],
    replies: [],
    chosenReplyId: null,
    sentAt: "2026-12-01T10:00:00.000Z",
    publicToken: "tok",
    linkRevoked: false,
  };
}

const itemsByKey = new Map<string, PurchaseRow>([
  [
    "row-cable",
    {
      key: "row-cable",
      id: null,
      source: "calc",
      calcId: null,
      calcTitle: "Электрика",
      lineKey: null,
      memoMaterialId: null,
      title: "Кабель ВВГнг-LS 3×2,5",
      unit: "м",
      qty: "290 м",
      qtyNumber: 290,
      priceHint: null,
      bought: false,
      boughtAt: null,
      editable: true,
    },
  ],
]);

describe("RepairProjectMaterialRequestSheet", () => {
  it("renders sender brand with logo", () => {
    const { container } = render(
      <RepairProjectMaterialRequestSheet
        request={requestFixture({
          name: "ООО «Демо Ремонт»",
          logoUrl: OFFER_BRAND_SNAP_LOGO_DATA_URL,
        })}
        projectName="Квартира 60 м²"
        stageName="Электрика"
        itemsByKey={itemsByKey}
        specialistName="Игорь"
      />,
    );
    expect(screen.getByTestId("rt-req-sheet")).toBeTruthy();
    expect(screen.getByTestId("rt-kp-brand")).toBeTruthy();
    expect(container.querySelector(".rt-kp-logo.is-file img")).toBeTruthy();
    expect(screen.getByTestId("rt-kp-brand").textContent).toContain("ООО «Демо Ремонт»");
    expect(screen.getByText(/Заявка на материалы/)).toBeTruthy();
    expect(screen.getByText(/№ ЗМ-021/)).toBeTruthy();
  });

  it("renders sender initials when logo is absent", () => {
    const { container } = render(
      <RepairProjectMaterialRequestSheet
        request={requestFixture({
          name: "Светлый Интерьер",
          logoUrl: null,
        })}
        projectName="Квартира"
        stageName="Чистовая"
        itemsByKey={itemsByKey}
        specialistName="Игорь"
      />,
    );
    const logo = container.querySelector(".rt-kp-logo:not(.is-file)");
    expect(logo?.textContent).toBe("СИ");
    expect(container.querySelector(".rt-kp-logo.is-file")).toBeNull();
  });
});