/**
 * @vitest-environment jsdom
 * Публичная ссылка: partner в offer; только документ и PDF, без редактирования.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DoorOfferPublicView } from "./DoorOfferPublicView";
import { assertPublicDoorOfferGetResponse } from "@/lib/organization-door-offers/contract";
import type { OfferPayload } from "@/lib/doorCalculator/types";

const fetchPublicDoorOfferMock = vi.fn();

vi.mock("@/lib/organization-door-offers/api", () => ({
  fetchPublicDoorOffer: (token: string) => fetchPublicDoorOfferMock(token),
  postOrganizationDoorQuoteOfferLink: vi.fn(),
}));

function publicOfferFromServer(): OfferPayload {
  return {
    obj: { client: "Иван", phone: "+7 900 000-00-00", address: "Москва" },
    model: { name: "Модель А", maker: "Тандор" },
    disc: 0,
    per: [
      {
        n: 1,
        room: "Кухня",
        type: "Межкомнатная",
        size: "900×2100",
        lines: ["Дверное полотно"],
      },
    ],
    rows: [["Дверное полотно", 20000, 1]],
    goods: { sum: 20000, total: 20000, none: 0, disc: 0, discAmount: 0 },
    services: {
      rows: [
        {
          name: "Монтаж проёма",
          qty: 1,
          unit: "проём",
          qtyLabel: "1 проём",
          price: 5000,
          sum: 5000,
          kind: "rate",
        },
      ],
      sum: 5000,
      total: 5000,
      none: 0,
      adjMode: "discount",
      adjPct: 0,
      adjShowSeparate: false,
      adjAmount: 0,
    },
    grandTotal: 25000,
    grandNone: 0,
    partner: {
      company: "ООО РемСтрой",
      manager: "Алексей",
      phone: "+7 495 111-22-33",
      messenger: "",
      email: "sale@remstroy.example",
      site: "remstroy.example",
      address: "Москва",
      note: "Предложение рассчитано по данным замера.",
      logo: "",
    },
  };
}

describe("door offer public page", () => {
  afterEach(() => {
    cleanup();
    fetchPublicDoorOfferMock.mockReset();
  });

  it("по ответу сервера видны компания, услуги и итог; формы редактирования нет", async () => {
    const offer = publicOfferFromServer();
    const parsed = assertPublicDoorOfferGetResponse({ offer });
    expect(parsed.offer.partner?.company).toBe("ООО РемСтрой");
    expect(parsed.offer.grandTotal).toBe(25000);

    fetchPublicDoorOfferMock.mockResolvedValue(parsed);

    render(<DoorOfferPublicView token="tok-public-test" />);

    await waitFor(() =>
      expect(screen.queryByTestId("door-offer-public-loading")).not.toBeInTheDocument(),
    );

    expect(screen.getAllByText("ООО РемСтрой").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Услуги").length).toBeGreaterThan(0);
    expect(screen.getByText("Монтаж проёма")).toBeInTheDocument();
    expect(screen.getAllByText("25 000 ₽").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Сохранить как PDF" })).toBeInTheDocument();

    expect(screen.queryByText("Профиль партнёра")).not.toBeInTheDocument();
    expect(screen.queryByText(/К калькулятору/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Название компании")).not.toBeInTheDocument();
  });
});