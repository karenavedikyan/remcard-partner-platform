import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { partnerOrderFixtureC2 } from "@/lib/partner-orders/fixtures";
import { PartnerOrdersWorkspace } from "@/components/partner-orders/PartnerOrdersWorkspace";

vi.mock("@/lib/partner-orders/api", () => ({
  fetchPartnerOrders: vi.fn(),
  createPartnerOrder: vi.fn(),
  patchPartnerOrder: vi.fn(),
}));

const variant = CABINET_VARIANTS.c2;
const items = [partnerOrderFixtureC2(), partnerOrderFixtureC2({ id: "po-2", number: 2, title: "Двери" })];

describe("PartnerOrdersWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("показывает список и открывает карточку сверху", async () => {
    render(<PartnerOrdersWorkspace variant={variant} variantId="c2" previewItems={items} />);
    expect(screen.getByTestId("partner-orders-list")).toBeInTheDocument();
    expect(screen.getAllByTestId("partner-order-card")).toHaveLength(2);
    fireEvent.click(screen.getAllByTestId("partner-order-card")[0]!);
    await waitFor(() => {
      expect(screen.getByTestId("partner-order-detail")).toBeInTheDocument();
    });
    expect(screen.getByTestId("partner-order-detail-title")).toHaveTextContent("Монтаж трёх окон");
    expect(screen.getByTestId("partner-order-sum")).toHaveTextContent("54 000");
    expect(screen.getByTestId("partner-order-paid")).toHaveTextContent("20 000");
  });

  it("переводит на следующий шаг в превью-режиме", async () => {
    render(
      <PartnerOrdersWorkspace
        variant={variant}
        variantId="c2"
        previewItems={[partnerOrderFixtureC2({ stageIndex: 0 })]}
      />,
    );
    fireEvent.click(screen.getByTestId("partner-order-card"));
    await screen.findByTestId("partner-order-advance");
    fireEvent.click(screen.getByTestId("partner-order-advance"));
    expect(screen.getByTestId("partner-order-stepper")).toBeInTheDocument();
  });

  it("открывает форму создания с initialScreen=create", () => {
    render(
      <PartnerOrdersWorkspace
        variant={variant}
        variantId="c2"
        previewItems={[]}
        initialScreen="create"
      />,
    );
    expect(screen.getByTestId("partner-order-create")).toBeInTheDocument();
  });

  it("создаёт заказ из формы (превью)", async () => {
    render(<PartnerOrdersWorkspace variant={variant} variantId="c2" previewItems={[]} />);
    fireEvent.click(screen.getByTestId("partner-orders-create"));
    await screen.findByTestId("partner-order-create");
    fireEvent.change(screen.getByTestId("partner-order-create-title"), {
      target: { value: "Новый монтаж" },
    });
    fireEvent.change(screen.getByTestId("partner-order-create-client"), {
      target: { value: "Пётр" },
    });
    fireEvent.change(screen.getByTestId("partner-order-create-phone"), {
      target: { value: "+7 900 000 00 00" },
    });
    fireEvent.change(screen.getByTestId("partner-order-create-address"), {
      target: { value: "Краснодар" },
    });
    fireEvent.click(screen.getByTestId("partner-order-create-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("partner-order-detail")).toBeInTheDocument();
    });
  });
});