import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import { WorkModePicker } from "./WorkModePicker";

const taxonomy: PartnerTaxonomyResponse = {
  products: [],
  services: [
    { kind: "service", id: "renovation", label: "🏠 Ремонт под ключ" },
    { kind: "service", id: "doors", label: "🚪 Двери" },
    { kind: "service", id: "tiles", label: "🧱 Плитка" },
    { kind: "service", id: "demolition", label: "🔨 Демонтаж" },
    { kind: "service", id: "rough", label: "🔨 Черновые работы" },
    { kind: "service", id: "engineering", label: "⚙️ Инженерные работы" },
    { kind: "service", id: "electrical", label: "⚡ Электрика" },
    { kind: "service", id: "plumbing", label: "🚿 Сантехника" },
    { kind: "service", id: "flooring", label: "🪵 Напольные покрытия" },
    { kind: "service", id: "painting", label: "🎨 Покраска и штукатурка" },
    { kind: "service", id: "ceilings", label: "✨ Потолки" },
    { kind: "service", id: "finishing", label: "🎨 Чистовая отделка" },
  ],
  stages: [
    { kind: "stage", id: "L1-0", label: "🔍 Диагностика" },
    { kind: "stage", id: "L1-1", label: "📐 Планирование" },
    { kind: "stage", id: "L1-4", label: "🏚 Демонтаж" },
    { kind: "stage", id: "L1-5", label: "🧱 Конструктив" },
    { kind: "stage", id: "L1-7", label: "⚡ Инженерия" },
    { kind: "stage", id: "L1-8", label: "🔨 Черновая" },
    { kind: "stage", id: "L1-9", label: "🎨 Чистовая" },
    { kind: "stage", id: "L1-10", label: "🔧 Оборудование" },
    { kind: "stage", id: "L1-11", label: "✅ Приёмка" },
  ],
};

describe("WorkModePicker", () => {
  it("renders turnkey and separate-works options with stable structure", () => {
    render(
      <WorkModePicker
        taxonomy={taxonomy}
        serviceSpecializationIds={[]}
        onChange={vi.fn()}
        testIdPrefix="t"
      />,
    );
    expect(screen.getByTestId("t-picker")).toBeInTheDocument();
    expect(screen.getByTestId("t-turnkey")).toBeInTheDocument();
    expect(screen.getByTestId("t-kinds")).toBeInTheDocument();
    expect(screen.getByTestId("t-auto-fold")).toBeInTheDocument();
    expect(screen.getByTestId("t-kinds-fold")).toBeInTheDocument();
  });

  it("expands turnkey block and calls onChange with renovation id", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <WorkModePicker taxonomy={taxonomy} serviceSpecializationIds={[]} onChange={onChange} />,
    );
    await user.click(screen.getByTestId("wm-turnkey"));
    expect(onChange).toHaveBeenCalledWith(["renovation"]);
    expect(screen.getByTestId("wm-auto")).toBeVisible();
  });

  it("shows prototype validation errors when showValidation is set", () => {
    render(
      <WorkModePicker
        taxonomy={taxonomy}
        serviceSpecializationIds={[]}
        onChange={vi.fn()}
        showValidation
      />,
    );
    expect(screen.getByTestId("wm-error")).toHaveTextContent("Выберите хотя бы один вариант.");
  });

  it("keeps kinds section open when parent mirrors onChange ids (registration harness)", async () => {
    const user = userEvent.setup();
    function RegistrationLikeParent() {
      const [ids, setIds] = useState<string[]>([]);
      return (
        <WorkModePicker taxonomy={taxonomy} serviceSpecializationIds={ids} onChange={setIds} />
      );
    }
    render(<RegistrationLikeParent />);
    await user.click(screen.getByTestId("wm-kinds"));
    expect(screen.getByTestId("wm-kinds")).toBeChecked();
    expect(screen.getByTestId("wm-kinds-fold")).toHaveAttribute("data-open");
    expect(screen.getByTestId("wm-list")).toBeVisible();
  });
});