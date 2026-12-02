import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  PRODUCT_QUESTION_DEMO_LIST_ROWS,
} from "@/lib/clients-parity/product-question-demo-fixtures";
import { ReceivingAppealsList } from "./ReceivingAppealsList";

describe("Receiving list — product question rows", () => {
  it("shows site client source, dash amount, and status pills", () => {
    render(
      <ReceivingAppealsList
        data={{
          appeals: PRODUCT_QUESTION_DEMO_LIST_ROWS,
          readOnly: false,
          kpis: { inWork: 0, paid: 0, shipped: 0, conv: "0%" },
        }}
        stageLabelById={() => "Этап"}
        onOpenAppeal={vi.fn()}
        onNavigateAnalytics={vi.fn()}
      />,
    );
    expect(screen.getByRole("option", { name: "Вопрос по товару" })).toBeInTheDocument();
    const row = screen.getByRole("button", { name: /Ольга/ });
    expect(within(row).getByText("Клиент с сайта")).toBeInTheDocument();
    expect(within(row).getByTestId("ca-pq-list-status")).toHaveTextContent("Новый вопрос");
    expect(within(row).getByText("—", { selector: ".ca-row-amount" })).toBeInTheDocument();
  });
});