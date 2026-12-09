import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectRatesImportPreview } from "@/components/repair-projects/rates/RepairProjectRatesImportPreview";

describe("RepairProjectRatesImportPreview", () => {
  it("shows apply action when rows can be imported", () => {
    const onApply = vi.fn();
    render(
      <RepairProjectRatesImportPreview
        fileName="rates.xlsx"
        rows={[
          {
            name: "Укладка",
            unit: "м²",
            price: 100,
            workId: null,
            workName: null,
            status: "new",
            message: "",
          },
        ]}
        expanded={false}
        onToggleExpanded={() => {}}
        onCancel={() => {}}
        onApply={onApply}
      />,
    );
    fireEvent.click(screen.getByTestId("rt-rate-import-apply"));
    expect(onApply).toHaveBeenCalled();
  });
});