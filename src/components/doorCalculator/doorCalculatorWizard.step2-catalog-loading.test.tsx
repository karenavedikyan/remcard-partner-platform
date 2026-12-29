import "./door-calculator-vitest-mocks";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { waitForDoorCalcStep4 } from "./door-calculator-test-helpers";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

const catalogModel: DoorCatalogModel = {
  id: "m-load-pick",
  name: "Скандинавия",
  maker: "Тандор",
  color: "Снежно-белый",
  colors: ["Снежно-белый"],
  photoUrl: null,
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

describe("DoorCalculatorWizard — шаг 2 при загрузке каталога", () => {
  it("после «Далее: модель» и «Выбрать» открывает шаг 4, если каталог догружается", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[]}
        catalogLoad={{ status: "loading" }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Далее: размеры/i }));
    await user.clear(screen.getByPlaceholderText("900"));
    await user.type(screen.getByPlaceholderText("900"), "900");
    await user.click(screen.getByRole("button", { name: /Далее: модель/i }));

    await screen.findByTestId("door-picker");

    rerender(
      <DoorCalculatorWizard
        context="lk"
        catalog={[catalogModel]}
        catalogLoad={{ status: "ready" }}
      />,
    );

    await user.click(screen.getByTestId(`pc-pick-${catalogModel.id}`));
    await waitForDoorCalcStep4();
    expect(
      await screen.findByRole("progressbar", { name: "Шаг 4 из 4" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Рассчитать/i })).toBeNull();
  });
});