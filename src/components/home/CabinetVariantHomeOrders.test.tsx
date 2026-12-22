import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import {
  partnerOrderFixtureC2,
  partnerOrderFixtureC3,
  partnerOrderFixtureC4,
  partnerOrderFixtureC5,
  partnerOrderFixtureK2,
  partnerOrderFixtureK3,
  partnerOrderFixtureM3,
} from "@/lib/partner-orders/fixtures";
import { CabinetVariantHomeOrders } from "./CabinetVariantHomeOrders";

vi.mock("@/lib/partner-orders/api", () => ({
  fetchPartnerOrders: vi.fn(),
  patchPartnerOrder: vi.fn(),
}));

const { fetchPartnerOrders } = await import("@/lib/partner-orders/api");

describe("CabinetVariantHomeOrders", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00.000Z"));
    cleanup();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("c2: заказ на сегодня — шапка, ближайший заказ, список и деньги", () => {
    const variant = CABINET_VARIANTS.c2;
    const items = [
      partnerOrderFixtureC2({
        id: "1",
        visitAt: "2026-12-22T10:00:00.000Z",
        stageIndex: 0,
        title: "Монтаж трёх окон",
      }),
      partnerOrderFixtureC2({
        id: "2",
        visitAt: "2026-12-23T10:00:00.000Z",
        number: 13,
        title: "Балкон",
      }),
    ];
    render(<CabinetVariantHomeOrders variant={variant} variantId="c2" previewItems={items} />);

    expect(screen.getByTestId("cabinet-home-head")).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-home-today-muted")).toHaveTextContent("Заказов сегодня: 1");
    expect(screen.getByTestId("cabinet-variant-home-main")).toHaveTextContent(variant.main[1]);
    expect(screen.getByTestId("cabinet-home-nearest-order")).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-home-nearest-open")).toBeInTheDocument();
    expect(screen.getByTestId("partner-orders-week-strip")).toBeInTheDocument();
    expect(screen.getAllByTestId("partner-order-home-card")).toHaveLength(2);
    expect(screen.getByTestId("partner-orders-home-sum")).toHaveTextContent(
      "Получено 40 000 ₽ · осталось получить 68 000 ₽",
    );
    expect(screen.getByTestId("cabinet-variant-home-quick")).toBeInTheDocument();
    expect(screen.queryByTestId("cabinet-home-empty-start")).not.toBeInTheDocument();
    expect(screen.queryByTestId("cabinet-home-today")).not.toBeInTheDocument();
  });

  it("c2: без заказов — тексты прототипа, главная кнопка, без сумм и списков", () => {
    const variant = CABINET_VARIANTS.c2;
    render(<CabinetVariantHomeOrders variant={variant} variantId="c2" previewItems={[]} />);

    expect(screen.getByTestId("cabinet-home-today-muted")).toHaveTextContent("На сегодня заказов нет.");
    expect(screen.getByTestId("cabinet-home-empty-start")).toBeInTheDocument();
    expect(screen.getByText("С чего начать")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Добавьте первый заказ" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Заказ — это клиент, адрес и дата. Остальное допишете позже: замер, расчёт, оплату.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Добавьте заказ")).toBeInTheDocument();
    expect(
      screen.getByText("Он появится в календаре, а накануне вы увидите его на главной."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-variant-home-main")).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-home-empty-new")).toHaveAttribute("href", "/orders/new");
    expect(screen.getByTestId("cabinet-home-empty-rates")).toHaveAttribute("href", "/projects/rates");
    expect(screen.getByTestId("cabinet-home-empty-partners")).toHaveAttribute("href", "/partners");
    expect(screen.queryByTestId("partner-orders-home-sum")).not.toBeInTheDocument();
    expect(screen.queryByTestId("cabinet-home-main-list")).not.toBeInTheDocument();
    expect(screen.queryByTestId("cabinet-home-nearest-order")).not.toBeInTheDocument();
    expect(screen.getByTestId("cabinet-variant-home-quick")).toBeInTheDocument();
  });

  it("c3: без заказов — «Срочных дел нет», без шагов", () => {
    render(<CabinetVariantHomeOrders variant={CABINET_VARIANTS.c3} variantId="c3" previewItems={[]} />);
    expect(screen.getByTestId("cabinet-home-today-quiet")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Срочных дел нет" })).toBeInTheDocument();
    expect(screen.getByText("Можно принять новый заказ.")).toBeInTheDocument();
    expect(screen.queryByTestId("cabinet-home-empty-start")).not.toBeInTheDocument();
    expect(screen.getByTestId("cabinet-variant-home-main")).toBeInTheDocument();
  });

  it("c5: строка «Выездов сегодня» и подпись пустого дня", () => {
    const variant = CABINET_VARIANTS.c5;
    render(
      <CabinetVariantHomeOrders
        variant={variant}
        variantId="c5"
        previewItems={[
          partnerOrderFixtureC5({ visitAt: "2026-12-22T14:00:00.000Z", title: "Диагностика" }),
        ]}
      />,
    );
    expect(screen.getByTestId("cabinet-home-today-muted")).toHaveTextContent("Выездов сегодня: 1");
    expect(screen.getByText(/Ближайший выезд · сегодня/)).toBeInTheDocument();
  });

  it("c5: при нуле выездов — «На сегодня выездов нет.»", () => {
    render(
      <CabinetVariantHomeOrders
        variant={CABINET_VARIANTS.c5}
        variantId="c5"
        previewItems={[partnerOrderFixtureC5({ visitAt: "2026-12-25T14:00:00.000Z" })]}
      />,
    );
    expect(screen.getByTestId("cabinet-home-today-muted")).toHaveTextContent("На сегодня выездов нет.");
    expect(screen.queryByTestId("cabinet-home-nearest-order")).not.toBeInTheDocument();
  });

  it("c3: список «Заказы и объекты», без ленты недели", () => {
    const variant = CABINET_VARIANTS.c3;
    render(
      <CabinetVariantHomeOrders
        variant={variant}
        variantId="c3"
        previewItems={[partnerOrderFixtureC3({ visitAt: "2026-12-22T11:00:00.000Z" })]}
      />,
    );
    expect(screen.queryByTestId("partner-orders-week-strip")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Заказы и объекты" })).toBeInTheDocument();
    expect(screen.getByTestId("partner-order-home-card")).toBeInTheDocument();
  });

  it("c4: без ленты недели", () => {
    const variant = CABINET_VARIANTS.c4;
    render(
      <CabinetVariantHomeOrders
        variant={variant}
        variantId="c4"
        previewItems={[partnerOrderFixtureC4()]}
      />,
    );
    expect(screen.queryByTestId("partner-orders-week-strip")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Заказы" })).toBeInTheDocument();
  });

  it("m3: заголовок списка и лента недели", () => {
    const variant = CABINET_VARIANTS.m3;
    render(
      <CabinetVariantHomeOrders
        variant={variant}
        variantId="m3"
        previewItems={[partnerOrderFixtureM3({ visitAt: "2026-12-22T09:30:00.000Z" })]}
      />,
    );
    expect(screen.getByTestId("partner-orders-week-strip")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Заказы по стадиям" })).toBeInTheDocument();
    expect(screen.getByTestId("partner-order-home-card")).toBeInTheDocument();
  });

  it("k2: заголовок списка из CABINET_VARIANTS", () => {
    const variant = CABINET_VARIANTS.k2;
    render(
      <CabinetVariantHomeOrders
        variant={variant}
        variantId="k2"
        previewItems={[partnerOrderFixtureK2({ visitAt: "2026-12-22T09:00:00.000Z" })]}
      />,
    );
    expect(screen.getByRole("heading", { name: variant.list })).toBeInTheDocument();
  });

  it("k3: путь из пяти этапов в карточке", () => {
    render(
      <CabinetVariantHomeOrders
        variant={CABINET_VARIANTS.k3}
        variantId="k3"
        previewItems={[partnerOrderFixtureK3({ stageIndex: 0, visitAt: "2026-12-22T10:00:00.000Z" })]}
      />,
    );
    const path = screen.getByTestId("partner-order-card-path");
    expect(path).toBeInTheDocument();
    expect(path.querySelector("li")).toHaveTextContent("Замер");
  });

  it("c5: закрывает шаг в превью", () => {
    const order = partnerOrderFixtureC5({ stageIndex: 0, visitAt: "2026-12-22T14:00:00.000Z" });
    render(
      <CabinetVariantHomeOrders
        variant={CABINET_VARIANTS.c5}
        variantId="c5"
        previewItems={[order]}
      />,
    );
    fireEvent.click(screen.getByTestId("partner-order-home-advance"));
    expect(screen.getByTestId("partner-order-card-next")).toHaveTextContent("Дальше:");
  });

  it("загружает заказы из API", async () => {
    vi.useRealTimers();
    vi.mocked(fetchPartnerOrders).mockResolvedValue({
      items: [partnerOrderFixtureC2({ visitAt: "2026-12-22T10:00:00.000Z" })],
    });
    render(<CabinetVariantHomeOrders variant={CABINET_VARIANTS.c2} variantId="c2" />);
    await waitFor(() => {
      expect(fetchPartnerOrders).toHaveBeenCalledWith({ filter: "open" });
      expect(screen.getByTestId("partner-order-home-card")).toBeInTheDocument();
    });
  });
});