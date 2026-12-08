import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectPurchaseRow } from "@/components/repair-projects/purchases/RepairProjectPurchaseRow";
import type { PurchaseRow } from "@/lib/repair-projects/purchase-types";
import "@/components/repair-projects/repair-projects.global.css";

const row: PurchaseRow = {
  key: "own:1",
  id: "p1",
  source: "own",
  calcId: null,
  calcTitle: null,
  lineKey: null,
  memoMaterialId: null,
  title: "Грунтовка",
  unit: "л",
  qty: "2",
  qtyNumber: 2,
  priceHint: null,
  bought: false,
  boughtAt: null,
  editable: true,
};

describe("RepairProjectPurchaseRow", () => {
  it("renders rt-buy-row and toggles bought", () => {
    const onToggle = vi.fn();
    render(
      <RepairProjectPurchaseRow
        row={row}
        locked={false}
        canMutate
        onToggleBought={onToggle}
      />,
    );
    expect(screen.getByTestId("rt-buy-row")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(onToggle).toHaveBeenCalledWith("own:1", true);
  });
});