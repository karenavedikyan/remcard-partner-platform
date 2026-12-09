import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectMoneyStats } from "@/components/repair-projects/money/RepairProjectMoneyStats";

describe("RepairProjectMoneyStats", () => {
  it("renders stat labels from prototype copy", () => {
    render(
      <RepairProjectMoneyStats
        cards={[
          { label: "План / смета", value: "100 000 ₽" },
          { label: "Получено от заказчика", value: "10 000 ₽", hint: "осталось 90 000 ₽" },
        ]}
      />,
    );
    expect(screen.getByText("План / смета")).toBeTruthy();
    expect(screen.getByText("осталось 90 000 ₽")).toBeTruthy();
  });
});