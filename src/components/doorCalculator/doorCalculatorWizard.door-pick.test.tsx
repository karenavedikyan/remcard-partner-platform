import "./door-calculator-vitest-mocks";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, type ReactNode } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => createElement("a", { href, ...rest }, children),
}));

const catalogModelA: DoorCatalogModel = {
  id: "m-pick-1",
  name: "Скандинавия",
  maker: "Тандор",
  color: "Снежно-белый",
  colors: ["Снежно-белый"],
  photoUrl: null,
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const catalogModelAMultiColor: DoorCatalogModel = {
  ...catalogModelA,
  colors: ["Снежно-белый", "Графит"],
};

const catalogModelB: DoorCatalogModel = {
  id: "m-pick-2",
  name: "Линия",
  maker: "Тандор",
  color: "Дуб натуральный",
  colors: ["Дуб натуральный"],
  photoUrl: null,
  price: 11200,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

async function fillTwoOpenings(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "2" }));
  await user.click(screen.getByRole("button", { name: /Далее: размеры/i }));

  await user.clear(screen.getByPlaceholderText("900"));
  await user.type(screen.getByPlaceholderText("900"), "900");
  await user.click(screen.getByRole("button", { name: /Далее: проём 2/i }));

  const w2 = screen.getAllByPlaceholderText("900")[1] ?? screen.getByPlaceholderText("900");
  await user.clear(w2);
  await user.type(w2, "900");
  await user.click(screen.getByRole("button", { name: /Далее: модель/i }));
}

describe("DoorCalculatorWizard — выбор двери одним нажатием", () => {
  it("«Выбрать» на карточке переводит на шаг 4 с выбранной моделью", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[catalogModelA, catalogModelB]}
        catalogLoad={{ status: "ready" }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Далее: размеры/i }));
    await user.clear(screen.getByPlaceholderText("900"));
    await user.type(screen.getByPlaceholderText("900"), "900");
    await user.click(screen.getByRole("button", { name: /Далее: модель/i }));

    expect(screen.getByTestId("door-picker")).toBeTruthy();
    await user.click(screen.getByTestId(`pc-pick-${catalogModelA.id}`));

    expect(
      await screen.findByRole("progressbar", { name: "Шаг 4 из 4" }),
    ).toBeTruthy();
    const step4Head = await screen.findByTestId("door-calc-step4-head");
    expect(within(step4Head).getByText(/Скандинавия/)).toBeTruthy();

    await user.click(
      screen.getByRole("button", { name: /Добавить вариант для сравнения/i }),
    );
    await user.click(screen.getByTestId(`pc-pick-${catalogModelB.id}`));
    await user.click(screen.getByRole("button", { name: /Добавить к сравнению/i }));
    const names = Array.from(document.querySelectorAll(".vcard__t b")).map((n) => n.textContent);
    expect(names).toContain("Скандинавия");
    expect(names).toContain("Линия");
  });

  it("два проёма: сравнение хранит две модели с разными цветами", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[catalogModelAMultiColor, catalogModelB]}
        catalogLoad={{ status: "ready" }}
      />,
    );

    await fillTwoOpenings(user);
    expect(screen.getByText("Модель на весь объект")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Графит" }));

    await screen.findByRole("progressbar", { name: "Шаг 4 из 4" });
    await user.click(
      screen.getByRole("button", { name: /Добавить вариант для сравнения/i }),
    );
    await user.click(screen.getByTestId(`pc-pick-${catalogModelB.id}`));
    await user.click(screen.getByRole("button", { name: /Добавить к сравнению/i }));

    expect(screen.getByText("Сравнение моделей")).toBeTruthy();
    const cards = document.querySelectorAll(".vcard__t");
    expect(cards.length).toBeGreaterThanOrEqual(2);
    const labels = Array.from(cards).map((c) => c.textContent ?? "");
    expect(labels.some((t) => t.includes("Скандинавия") && t.includes("Графит"))).toBe(true);
    expect(labels.some((t) => t.includes("Линия") && t.includes("Дуб натуральный"))).toBe(
      true,
    );
  });
});