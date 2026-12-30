/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DoorColleaguePublicView } from "./DoorColleaguePublicView";
import { assertPublicDoorColleagueGetResponse } from "@/lib/organization-door-colleagues/contract";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import { writeDoorQuoteClientsFlash } from "@/lib/organization-door-quotes/copy";

const fetchPublicMock = vi.fn();
const acceptMock = vi.fn();
const routerPush = vi.fn();

vi.mock("@/lib/organization-door-colleagues/api", () => ({
  fetchPublicDoorColleague: (token: string) => fetchPublicMock(token),
  postOrganizationDoorColleagueAccept: (body: unknown) => acceptMock(body),
  postOrganizationDoorColleagueLink: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/lib/organization-door-quotes/copy", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-door-quotes/copy")>();
  return {
    ...actual,
    writeDoorQuoteClientsFlash: vi.fn(),
  };
});

function baseOffer(): OfferPayload {
  return {
    obj: { client: "", phone: "", address: "" },
    model: { name: "Шторм-2", maker: "Тандор" },
    disc: 0,
    per: [{ n: 1, room: "Кухня", type: "Межкомнатная", size: "900×2100", lines: ["Дверное полотно"] }],
    rows: [["Дверное полотно", 1, 20000]],
    goods: { sum: 20000, total: 20000, none: 0, disc: 0, discAmount: 0 },
    grandTotal: 20000,
    grandNone: 0,
  };
}

function offerWithPrices(): OfferPayload {
  return {
    ...baseOffer(),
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
  };
}

function offerWithoutPrices(): OfferPayload {
  return {
    ...baseOffer(),
    rows: [["Дверное полотно", 1, null]],
    goods: { sum: 0, total: 0, none: 0, disc: 0, discAmount: 0 },
    services: {
      rows: [
        {
          name: "Монтаж проёма",
          qty: 1,
          unit: "проём",
          qtyLabel: "1 проём",
          price: null,
          sum: 0,
          kind: "rate",
        },
      ],
      sum: 0,
      total: 0,
      none: 0,
      adjMode: "discount",
      adjPct: 0,
      adjShowSeparate: false,
      adjAmount: 0,
    },
    grandTotal: 0,
  };
}

describe("door colleague public page", () => {
  afterEach(() => {
    cleanup();
    fetchPublicMock.mockReset();
    acceptMock.mockReset();
    routerPush.mockReset();
  });

  it("с ценами показывает модель и итог", async () => {
    const payload = assertPublicDoorColleagueGetResponse({
      from: { name: "ООО Ремдвери" },
      title: "Двери и проёмы",
      meta: "2 проёма",
      total: 25000,
      showPrices: true,
      state: { v: 1 },
      offer: offerWithPrices(),
    });
    fetchPublicMock.mockResolvedValue(payload);

    render(<DoorColleaguePublicView token="tok-peer-prices" />);

    await waitFor(() =>
      expect(screen.queryByTestId("door-colleague-public-loading")).not.toBeInTheDocument(),
    );

    const page = await screen.findByTestId("door-offer-page");
    expect(within(page).getByText("Шторм-2")).toBeInTheDocument();
    expect(screen.getByTestId("door-colleague-public-meta")).toHaveTextContent("25 000");
    expect(within(page).getByText("Итого")).toBeInTheDocument();
    expect(within(page).queryByText("0 ₽")).not.toBeInTheDocument();
  });

  it("без цен показывает состав без сумм и нулей", async () => {
    const payload = assertPublicDoorColleagueGetResponse({
      from: { name: "ООО Ремдвери" },
      title: "Двери и проёмы",
      meta: "2 проёма",
      total: null,
      showPrices: false,
      state: { v: 1 },
      offer: offerWithoutPrices(),
    });
    fetchPublicMock.mockResolvedValue(payload);

    render(<DoorColleaguePublicView token="tok-peer-noprice" />);

    await waitFor(() =>
      expect(screen.queryByTestId("door-colleague-public-loading")).not.toBeInTheDocument(),
    );

    const page = await screen.findByTestId("door-offer-page");
    expect(within(page).getByText("Шторм-2")).toBeInTheDocument();
    expect(within(page).getAllByText("Дверное полотно").length).toBeGreaterThan(0);
    expect(screen.getByTestId("door-colleague-public-meta")).not.toHaveTextContent("₽");
    expect(within(page).queryByText("Итого")).not.toBeInTheDocument();
    expect(within(page).queryByText("Цена за шт.")).not.toBeInTheDocument();
    expect(within(page).queryByText("0 ₽")).not.toBeInTheDocument();
  });

  it("принимает расчёт в кабинет", async () => {
    const payload = assertPublicDoorColleagueGetResponse({
      from: { name: "ООО Ремдвери" },
      title: "Двери и проёмы",
      meta: "2 проёма",
      total: 25000,
      showPrices: true,
      state: { v: 1 },
      offer: offerWithPrices(),
    });
    fetchPublicMock.mockResolvedValue(payload);
    acceptMock.mockResolvedValue({
      item: {
        id: "dq-in",
        client: "",
        phone: "",
        title: "Двери и проёмы",
        meta: "2 проёма",
        total: 25000,
        noCalc: false,
        status: "incoming",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        archivedAt: null,
        deletedAt: null,
        purgeAt: null,
        daysLeft: null,
        author: null,
        responsible: null,
        docs: { kp: false, buy: false, task: false },
      },
    });

    const user = userEvent.setup();
    render(<DoorColleaguePublicView token="tok-peer" />);

    await waitFor(() =>
      expect(screen.queryByTestId("door-colleague-public-loading")).not.toBeInTheDocument(),
    );

    await user.click(screen.getByTestId("door-colleague-accept"));
    await waitFor(() => expect(acceptMock).toHaveBeenCalledWith({ token: "tok-peer" }));
    expect(writeDoorQuoteClientsFlash).toHaveBeenCalled();
    expect(routerPush).toHaveBeenCalledWith("/doors-calculator?tab=journal&filter=incoming");
    expect(writeDoorQuoteClientsFlash).toHaveBeenCalledWith(
      expect.objectContaining({ tab: "journal" }),
    );
  });

  it("кнопка принятия с классами публичной темы", async () => {
    const payload = assertPublicDoorColleagueGetResponse({
      from: { name: "ООО Ремдвери" },
      title: "Двери и проёмы",
      meta: "1 проём",
      total: 1000,
      showPrices: true,
      state: { v: 1 },
      offer: offerWithPrices(),
    });
    fetchPublicMock.mockResolvedValue(payload);
    render(<DoorColleaguePublicView token="tok-style" />);
    await waitFor(() =>
      expect(screen.queryByTestId("door-colleague-public-loading")).not.toBeInTheDocument(),
    );
    const btn = screen.getByTestId("door-colleague-accept");
    expect(btn).toHaveClass("btn", "primary", "door-colleague-public__accept");
    expect(screen.getByTestId("pj-public")).toBeInTheDocument();
  });
});