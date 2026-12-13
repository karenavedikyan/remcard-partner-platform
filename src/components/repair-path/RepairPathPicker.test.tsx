import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import type { RepairPathChange } from "@/lib/repair-path/selection";
import { RepairPathPicker } from "./RepairPathPicker";

describe("RepairPathPicker", () => {
  it("renders path picker and toggles a service chip", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RepairPathPicker
        taxonomy={QA_REPAIR_PATH_TAXONOMY}
        productCategoryIds={[]}
        serviceSpecializationIds={[]}
        ownDirections={[]}
        onChange={onChange}
      />,
    );
    expect(screen.getByTestId("rp-picker")).toBeInTheDocument();
    const blocks = screen.getAllByTestId("rp-block");
    await user.click(blocks.find((el) => el.textContent?.includes("Инженерия")) ?? blocks[0]!);
    await user.click(screen.getByTestId("rp-chip-services-electrical"));
    expect(onChange).toHaveBeenCalled();
    const last = onChange.mock.calls.at(-1)?.[0] as RepairPathChange;
    expect(last.serviceSpecializationIds).toContain("electrical");
    expect(last.navigatorStageIds).toContain("L1-7");
  });

  it("adds own direction when no taxonomy twin exists", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [change, setChange] = useState<RepairPathChange>({
        productCategoryIds: [],
        serviceSpecializationIds: [],
        navigatorStageIds: [],
        ownDirections: [],
        extra: [],
      });
      return (
        <RepairPathPicker
          taxonomy={QA_REPAIR_PATH_TAXONOMY}
          productCategoryIds={change.productCategoryIds}
          serviceSpecializationIds={change.serviceSpecializationIds}
          ownDirections={change.ownDirections}
          onChange={setChange}
        />
      );
    }
    render(<Harness />);
    await user.type(screen.getByTestId("rm-own-input"), "мастер по бассейнам");
    await user.click(screen.getByTestId("rm-own-add"));
    expect(screen.getByTestId("rm-own-tag")).toHaveTextContent(/бассейнам/);
  });

  it("shows pending own once in picked bar and counter (backend profile shape)", () => {
    const onChange = vi.fn();
    const { container } = render(
      <RepairPathPicker
        taxonomy={QA_REPAIR_PATH_TAXONOMY}
        productCategoryIds={[]}
        serviceSpecializationIds={["electrical", "own-x"]}
        ownDirections={[
          {
            id: "own-x",
            kind: "SERVICE",
            name: "Монтаж купелей",
            status: "pending",
            stageId: null,
          },
        ]}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(/^Выбрано: 2/);
    expect(screen.getByTestId("rm-own-tag")).toHaveTextContent(/Монтаж купелей/);
    expect(screen.getByTestId("rm-own-tag")).toHaveTextContent(/на проверке/);
    expect(container.textContent).not.toMatch(/own-/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows store tabs for multi-set partner types via wrapper sets prop", async () => {
    render(
      <RepairPathPicker
        taxonomy={QA_REPAIR_PATH_TAXONOMY}
        sets={["products", "services"]}
        productCategoryIds={[]}
        serviceSpecializationIds={[]}
        ownDirections={[]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("rp-tab-products")).toBeInTheDocument();
    expect(screen.getByTestId("rp-tab-services")).toBeInTheDocument();
  });
});