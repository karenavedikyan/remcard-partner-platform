import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PartnerRowTerms } from "./PartnerRowTerms";
import type { Partnership } from "@/lib/types";

const incoming = {
  id: "ps-in-1",
  status: "ACTIVE",
  directionInfo: { direction: "incoming" },
  terms: [
    { category: "doors", categoryLabel: "Двери", storePercent: 12, isExcluded: false },
    { category: "flooring", categoryLabel: "Напольные покрытия", storePercent: 0, isExcluded: false },
    { category: "paint", categoryLabel: "Краска / ЛКМ", storePercent: 0, isExcluded: true },
  ],
} as unknown as Partnership;

describe("PartnerRowTerms incoming rates layout", () => {
  it("orders lead, category rows, then validity · purchases meta", () => {
    const { container } = render(
      <PartnerRowTerms
        partnership={incoming}
        restrictions={{ validityDays: 30, purchaseLimit: 2 }}
        variant="rates"
        lead="Казань · Двери, Монтаж"
      />,
    );
    const block = screen.getByTestId("partner-row-terms-block");
    const lead = screen.getByTestId("partner-row-terms-lead");
    const preview = screen.getByTestId("partner-row-terms-preview");
    const meta = screen.getByTestId("partner-row-restrictions");
    expect(lead).toHaveTextContent("Казань · Двери, Монтаж");
    expect(lead.className).toMatch(/rateLead/);
    expect(meta).toHaveTextContent("30 дней · 2 покупки");
    expect(meta.className).toMatch(/rateMeta/);

    const order = [lead, preview, meta].map((node) =>
      Array.from(block.childNodes).indexOf(node),
    );
    expect(order).toEqual([0, 1, 2]);
    expect(container.querySelector('[data-testid="partner-row-excluded"]')).toBeNull();
  });

  it("renders Не участвует for an excluded category instead of a percent", () => {
    render(
      <PartnerRowTerms
        partnership={incoming}
        variant="rates"
        lead="Москва"
      />,
    );
    const rows = screen.getAllByTestId("partner-row-category-rate");
    expect(rows.map((row) => row.querySelector("dt")?.textContent)).toEqual([
      "Двери",
      "Напольные покрытия",
      "Краска / ЛКМ",
    ]);
    expect(rows[0]).toHaveTextContent("12%");
    expect(rows[1]).toHaveTextContent("0%");
    expect(rows[1]).not.toHaveAttribute("data-excluded");
    expect(rows[2]).toHaveAttribute("data-excluded", "true");
    expect(within(rows[2]).getByTestId("partner-row-excluded-category")).toHaveTextContent(
      "Не участвует",
    );
  });

  it("keeps outgoing rates without a lead line", () => {
    const outgoing = {
      ...incoming,
      directionInfo: { direction: "outgoing" },
    } as unknown as Partnership;
    render(<PartnerRowTerms partnership={outgoing} variant="rates" />);
    expect(screen.queryByTestId("partner-row-terms-lead")).toBeNull();
    expect(screen.getAllByTestId("partner-row-category-rate")).toHaveLength(3);
  });
});
