import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
    cleanup();
    vi.clearAllMocks();
  });

  it("c2: блок Сегодня, лента недели и список из трёх карточек", () => {
    const variant = CABINET_VARIANTS.c2;
    const items = [
      partnerOrderFixtureC2({ id: "1", visitAt: "2026-12-21T10:00:00.000Z", stageIndex: 0 }),
      partnerOrderFixtureC2({ id: "2", visitAt: "2026-12-22T10:00:00.000Z", number: 13, title: "Балкон" }),
    ];
    render(<CabinetVariantHomeOrders variant={variant} variantId="c2" previewItems={items} />);

    expect(screen.getByTestId("cabinet-home-today")).toBeInTheDocument();
    expect(screen.getByTestId("partner-orders-week-strip")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: variant.list })).toBeInTheDocument();
    expect(screen.getAllByTestId("partner-order-home-card")).toHaveLength(2);
    expect(screen.getByTestId("partner-orders-home-sum")).toHaveTextContent(
      "Получено 40 000 ₽ · осталось получить 68 000 ₽",
    );
  });

  it("c3: список «Заказы и объекты», без ленты недели", () => {
    const variant = CABINET_VARIANTS.c3;
    render(
      <CabinetVariantHomeOrders
        variant={variant}
        variantId="c3"
        previewItems={[partnerOrderFixtureC3({ visitAt: "2026-12-21T11:00:00.000Z" })]}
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
        previewItems={[partnerOrderFixtureM3({ visitAt: "2026-12-21T09:30:00.000Z" })]}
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
        previewItems={[partnerOrderFixtureK2()]}
      />,
    );
    expect(screen.getByRole("heading", { name: variant.list })).toBeInTheDocument();
  });

  it("k3: путь из пяти этапов в карточке", () => {
    render(
      <CabinetVariantHomeOrders
        variant={CABINET_VARIANTS.k3}
        variantId="k3"
        previewItems={[partnerOrderFixtureK3({ stageIndex: 0 })]}
      />,
    );
    const path = screen.getByTestId("partner-order-card-path");
    expect(path).toBeInTheDocument();
    expect(path.querySelector("li")).toHaveTextContent("Замер");
  });

  it("c5: закрывает шаг в превью", () => {
    const order = partnerOrderFixtureC5({ stageIndex: 0, visitAt: "2026-12-21T14:00:00.000Z" });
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
    vi.mocked(fetchPartnerOrders).mockResolvedValue({
      items: [partnerOrderFixtureC2()],
    });
    render(<CabinetVariantHomeOrders variant={CABINET_VARIANTS.c2} variantId="c2" />);
    await waitFor(() => {
      expect(fetchPartnerOrders).toHaveBeenCalledWith({ filter: "open" });
      expect(screen.getByTestId("partner-order-home-card")).toBeInTheDocument();
    });
  });
});