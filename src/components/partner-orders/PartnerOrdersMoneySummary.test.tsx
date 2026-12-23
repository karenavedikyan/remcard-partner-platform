import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PARTNER_ORDER_VARIANT_IDS } from "@/lib/partner-orders/types";
import { PartnerOrdersMoneySummary } from "./PartnerOrdersMoneySummary";

describe("PartnerOrdersMoneySummary", () => {
  afterEach(() => cleanup());

  it.each(PARTNER_ORDER_VARIANT_IDS)("вариант %s: одна ячейка денег и кошелёк", (variantId) => {
    render(<PartnerOrdersMoneySummary sumRub={100_000} paidRub={25_000} variantId={variantId} />);
    const label = variantId === "c5" ? "Деньги по выездам" : "Деньги по заказам";
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByTestId("partner-orders-home-sum")).toHaveTextContent(
      "Получено 25 000 ₽ · осталось получить 75 000 ₽",
    );
    expect(screen.queryByText(/Бонусы RemCard/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Сертификатов:/)).not.toBeInTheDocument();
    expect(screen.queryByTestId("rt-home-bonus")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Кошелёк" })).toHaveAttribute("href", "/settlements");
  });
});