import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DoorAccessoryPriceField } from "./DoorAccessorySpecRow";

const hinges = [
  { kind: "hinge" as const, name: "Петля универсальная U1", price: 175 },
  { kind: "hinge" as const, name: "Петля врезная TD100", price: 210 },
];

describe("DoorAccessoryPriceField — шаг 3", () => {
  it("открывает каталог по кнопке, не по названию", async () => {
    const user = userEvent.setup();
    const onPriceChange = vi.fn();
    const onOpenPicker = vi.fn();

    const { container, rerender } = render(
      <DoorAccessoryPriceField
        pk="hinge"
        label="Петля"
        price=""
        items={hinges}
        formatRub={(n) => `${n} ₽`}
        onOpenPicker={onOpenPicker}
        onPriceChange={onPriceChange}
      />,
    );

    await user.click(screen.getByTestId("acc-open"));
    expect(onOpenPicker).toHaveBeenCalledWith("hinge");

    rerender(
      <DoorAccessoryPriceField
        pk="hinge"
        label="Петля"
        pickName="Петля врезная TD100"
        price={210}
        items={hinges}
        formatRub={(n) => `${n} ₽`}
        onOpenPicker={onOpenPicker}
        onPriceChange={onPriceChange}
      />,
    );

    const pickLine = container.querySelector(".srow__pick")!;
    expect(within(pickLine as HTMLElement).getByText(/врезная TD100/)).toBeTruthy();
    await user.click(within(pickLine as HTMLElement).getByText(/врезная TD100/));
    expect(onOpenPicker).toHaveBeenCalledTimes(1);
  });

  it("у полотна нет строки каталога", () => {
    const { container } = render(
      <DoorAccessoryPriceField
        pk="blade"
        label="Полотно"
        price={10_000}
        items={[]}
        formatRub={(n) => `${n} ₽`}
        onOpenPicker={vi.fn()}
        onPriceChange={vi.fn()}
      />,
    );
    expect(container.querySelector(".srow__pick")).toBeNull();
    expect(screen.queryByText(/Нет в каталоге/i)).toBeNull();
  });
});