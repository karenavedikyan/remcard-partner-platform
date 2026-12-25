import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DoorAccessoryPriceField } from "./DoorAccessorySpecRow";

const hinges = [
  { kind: "hinge" as const, name: "Петля универсальная U1", price: 175 },
  { kind: "hinge" as const, name: "Петля врезная TD100", price: 210 },
];

describe("DoorAccessoryPriceField — шаг 3", () => {
  it("тап по названию не выбирает вариант из каталога", async () => {
    const user = userEvent.setup();
    const onPriceChange = vi.fn();
    const onPick = vi.fn();

    const { container, rerender } = render(
      <DoorAccessoryPriceField
        pk="hinge"
        label="Петля"
        price=""
        items={hinges}
        formatRub={(n) => `${n} ₽`}
        onPick={onPick}
        onPriceChange={onPriceChange}
      />,
    );

    const select = screen.getByLabelText("Выбрать позицию из каталога");
    await user.selectOptions(select, "hinge\u001fПетля врезная TD100");
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ price: 210 }));

    rerender(
      <DoorAccessoryPriceField
        pk="hinge"
        label="Петля"
        pickName="Петля врезная TD100"
        price={210}
        items={hinges}
        formatRub={(n) => `${n} ₽`}
        onPick={onPick}
        onPriceChange={onPriceChange}
      />,
    );

    const pickName = container.querySelector(".srow__pick-name");
    expect(pickName?.textContent).toMatch(/врезная TD100/);
    await user.click(pickName!);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("у полотна нет строки каталога", () => {
    const { container } = render(
      <DoorAccessoryPriceField
        pk="blade"
        label="Полотно"
        price={10_000}
        items={[]}
        formatRub={(n) => `${n} ₽`}
        onPick={vi.fn()}
        onPriceChange={vi.fn()}
      />,
    );
    expect(container.querySelector(".srow__pick")).toBeNull();
    expect(screen.queryByText(/Нет в каталоге/i)).toBeNull();
  });
});