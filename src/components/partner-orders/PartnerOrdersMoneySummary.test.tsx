import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PartnerOrdersMoneySummary } from "./PartnerOrdersMoneySummary";

describe("PartnerOrdersMoneySummary", () => {
  afterEach(() => cleanup());

  it("строка «Получено · осталось» и бонусы с ссылкой в кошелёк", () => {
    render(<PartnerOrdersMoneySummary sumRub={108_000} paidRub={40_000} />);
    expect(screen.getByText("Деньги по заказам")).toBeInTheDocument();
    expect(screen.getByTestId("partner-orders-home-sum")).toHaveTextContent(
      "Получено 40 000 ₽ · осталось получить 68 000 ₽",
    );
    expect(screen.getByText("Бонусы RemCard · отдельная программа")).toBeInTheDocument();
    expect(screen.getByTestId("rt-home-bonus")).toHaveTextContent("Сертификатов: 0 · начислено 0 ₽");
    const links = screen.getAllByRole("link", { name: "Кошелёк" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/settlements");
  });

  it("c5: подпись «Деньги по выездам»", () => {
    render(<PartnerOrdersMoneySummary sumRub={10_000} paidRub={3_500} variantId="c5" />);
    expect(screen.getByText("Деньги по выездам")).toBeInTheDocument();
  });
});