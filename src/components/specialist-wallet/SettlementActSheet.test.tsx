import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SettlementActSheet } from "@/components/specialist-wallet/SettlementActSheet";
import {
  settlementActMissingOurFixture,
  settlementActWithRequisitesFixture,
} from "@/lib/specialist-settlements/settlement-act.fixture";

describe("SettlementActSheet", () => {
  it("показывает реквизиты сторон и итог", () => {
    render(<SettlementActSheet data={settlementActWithRequisitesFixture()} />);
    expect(screen.getByTestId("settlement-act-period")).toHaveTextContent(
      "01.10.2026 — 14.10.2026",
    );
    expect(screen.getByText("ООО «Мастерская интерьера»")).toBeInTheDocument();
    expect(screen.getByText("ООО «Дом материалов Юг»")).toBeInTheDocument();
    expect(screen.getByText(/ИНН 0000000102/)).toBeInTheDocument();
    expect(screen.getByTestId("settlement-act-result")).toHaveTextContent(
      "задолженность",
    );
    expect(screen.getByText(/Сформировано в RemCard/)).toBeInTheDocument();
  });

  it("без названия нашей стороны подписывает Сторона 1 и не рисует пустое имя", () => {
    render(<SettlementActSheet data={settlementActMissingOurFixture()} />);
    expect(screen.getAllByText("Сторона 1").length).toBeGreaterThan(0);
    expect(screen.getByText(/ИНН 0000000101/)).toBeInTheDocument();
    const parties = screen.getByTestId("settlement-act-parties").children;
    expect(parties[0]?.querySelector("b")).toBeNull();
    expect(parties[0]?.textContent).not.toMatch(/ИНН/);
  });
});