import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { cabinetVariantsForPartnerType } from "@/lib/cabinet-variants/role-filter";
import { CabinetVariantPicker } from "./CabinetVariantPicker";

describe("CabinetVariantPicker", () => {
  const variants = cabinetVariantsForPartnerType("MASTER");

  it("renders automatic option and role-filtered variants", () => {
    render(
      <CabinetVariantPicker
        name="cab"
        value="auto"
        variants={variants}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/Автоматически/i)).toBeChecked();
    expect(screen.getByText(/С-1 · Объект под ключ/)).toBeInTheDocument();
    expect(screen.getByText(/С-5 · Выезды и разовые услуги/)).toBeInTheDocument();
    expect(screen.queryByText(/М-3/)).toBeNull();
  });

  it("calls onSelect when choosing a variant", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <CabinetVariantPicker name="cab" value="auto" variants={variants} onSelect={onSelect} />,
    );
    await user.click(screen.getByLabelText(/С-3 · Работы на объекте/));
    expect(onSelect).toHaveBeenCalledWith("c3");
  });

  it("calls onSelect with null when switching to automatic", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <CabinetVariantPicker name="cab" value="c3" variants={variants} onSelect={onSelect} />,
    );
    await user.click(screen.getByLabelText(/Автоматически/i));
    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it("shows work hint from CABINET_VARIANTS", () => {
    render(
      <CabinetVariantPicker
        name="cab"
        value={CABINET_VARIANTS.c1.id}
        variants={[CABINET_VARIANTS.c1]}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText(CABINET_VARIANTS.c1.list)).toBeInTheDocument();
  });
});