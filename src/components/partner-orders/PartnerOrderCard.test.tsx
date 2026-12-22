import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { partnerOrderFixtureC2 } from "@/lib/partner-orders/fixtures";
import { PartnerOrderCard } from "./PartnerOrderCard";

const ref = new Date(2026, 11, 22, 12, 0, 0);
const variant = CABINET_VARIANTS.c2;

describe("PartnerOrderCard", () => {
  afterEach(() => cleanup());

  it.each([
    [0, "Дальше: замер сделан"],
    [1, "Дальше: расчёт готов"],
    [2, "Дальше: кП принято"],
    [3, "Дальше: монтаж выполнен"],
  ] as const)("этап %i: подписи пути и «Дальше»", (stageIndex, nextLine) => {
    render(
      <PartnerOrderCard
        order={partnerOrderFixtureC2({ stageIndex, visitAt: "2026-12-24T09:00:00" })}
        variant={variant}
        reference={ref}
      />,
    );
    expect(screen.getByText(variant.path[stageIndex]!)).toBeInTheDocument();
    expect(screen.getByTestId("partner-order-card-next")).toHaveTextContent(nextLine);
  });

  it("последний этап: без кнопки «Дальше»", () => {
    render(
      <PartnerOrderCard
        order={partnerOrderFixtureC2({ stageIndex: 4 })}
        variant={variant}
        reference={ref}
      />,
    );
    expect(screen.getByTestId("partner-order-card-next")).toHaveTextContent("Закрыт");
  });

  it("название и сумма в шапке, клиент и адрес одной строкой", () => {
    render(
      <PartnerOrderCard
        order={partnerOrderFixtureC2({ sumRub: 54_000, visitAt: "2026-12-24T09:00:00" })}
        variant={variant}
        reference={ref}
      />,
    );
    expect(screen.getByText("Монтаж трёх окон")).toBeInTheDocument();
    expect(screen.getByText("54 000 ₽")).toBeInTheDocument();
    expect(screen.getByText(/Ирина Соколова · ул\. Красная, 120/)).toBeInTheDocument();
    expect(screen.getByTestId("partner-order-card-visit")).toHaveTextContent("чт, 24 декабря");
  });

  it("ожидание заказчика: без «Дальше»", () => {
    render(
      <PartnerOrderCard
        order={partnerOrderFixtureC2({ stageIndex: 2, waitingCustomer: true })}
        variant={variant}
        reference={ref}
      />,
    );
    expect(screen.getByTestId("partner-order-card-next")).toHaveTextContent("Клиент смотрит КП");
  });
});