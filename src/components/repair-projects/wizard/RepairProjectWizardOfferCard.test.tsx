import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectWizardOfferCard } from "@/components/repair-projects/wizard/RepairProjectWizardCreateAction";
import "@/components/repair-projects/repair-projects.global.css";

function renderInTotalBar(viewportWidth: number) {
  Object.defineProperty(window, "innerWidth", { value: viewportWidth, configurable: true });
  window.dispatchEvent(new Event("resize"));
  return render(
    <div className="rt-total-bar rt-total-bar--plan-only" style={{ width: Math.min(viewportWidth, 900) }}>
      <div className="rt-total-sum rt-plan-kpis">
        <small>Итоговая стоимость ремонта</small>
        <strong>900 000 ₽</strong>
      </div>
      <RepairProjectWizardOfferCard creating={false} disabled={false} onOpenOfferWho={vi.fn()} />
    </div>,
  );
}

describe("RepairProjectWizardOfferCard prototype markup", () => {
  it.each([
    { width: 390, label: "mobile" },
    { width: 1386, label: "desktop" },
  ])("matches rt-total-kp structure at $label ($width px)", ({ width }) => {
    renderInTotalBar(width);
    const card = screen.getByTestId("rt-offer-card");
    expect(card).toHaveClass("rt-total-kp");
    expect(card.tagName).toBe("DIV");
    expect(screen.getByText(/Коммерческое предложение — лист с вашим логотипом/)).toBeInTheDocument();
    expect(screen.getByTestId("rt-offer-open")).toHaveClass("primary");
    expect(screen.getByTestId("rt-offer-open")).toHaveTextContent("Сформировать КП");
  });
});