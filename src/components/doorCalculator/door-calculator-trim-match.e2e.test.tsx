/**
 * @vitest-environment jsdom
 * П-2: подбор погонажа по color/coating и ручной выбор без пары.
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement, type ReactNode } from "react";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
} from "@/lib/doorCalculator/wizardSession";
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

const petWhiteModel: DoorCatalogModel = {
  id: "m-pet-white",
  name: "Линия ПЭТ",
  maker: "Тандор",
  colors: ["белый"],
  coat: "ПЭТ",
  trimType: "Телескопический погонаж",
  price: 12_500,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const petWhiteAccessories: DoorAccessoryCatalogItem[] = [
  {
    kind: "box",
    name: "Короб телескоп",
    price: 2100,
    color: "белый",
    coating: "ПЭТ",
    trimType: "Телескопический погонаж",
  },
  {
    kind: "nal",
    name: "Наличник телескоп",
    price: 620,
    color: "белый",
    coating: "ПЭТ",
    trimType: "Телескопический погонаж",
  },
  {
    kind: "d100",
    name: "Добор 100",
    price: 940,
    color: "белый",
    coating: "ПЭТ",
    trimType: "Телескопический погонаж",
  },
  {
    kind: "box",
    name: "Короб скрытого монтажа",
    price: 3200,
    color: "белый",
    coating: "ПЭТ",
  },
  {
    kind: "box",
    name: "Короб серый",
    price: 800,
    color: "серый",
    coating: "ПЭТ",
  },
  { kind: "hinge", name: "Петля универсальная U1", price: 175 },
  { kind: "planka", name: "Стыковочная планка", price: 390 },
];

const noPairModel: DoorCatalogModel = {
  id: "m-no-pair",
  name: "Особая",
  maker: "Т",
  colors: ["графит"],
  coat: "эмаль",
  price: 15_000,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

async function mountStep4(
  model: DoorCatalogModel,
  accessories: DoorAccessoryCatalogItem[],
  depth = "170",
) {
  cleanup();
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2050", depth }],
    step: 4,
    cur: 0,
    modelId: model.id,
    manual: { on: false, name: "", maker: "" },
    prices: {},
    pricesFor: null,
    accessoryPicks: {},
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    variants: [],
    vi: 0,
  });

  render(
    <DoorCalculatorWizard
      context="lk"
      catalog={[model]}
      catalogLoad={{ status: "ready" }}
      accessories={accessories}
      accessoriesLoad={{ status: "ready" }}
    />,
  );

  await waitFor(() => {
    expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy();
  });
}

describe("door calculator trim match (П-2)", () => {
  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  it("дверь ПЭТ, белый — коробка, наличник и добор с ценами", async () => {
    await mountStep4(petWhiteModel, petWhiteAccessories);

    await waitFor(() => {
      expect(screen.getByDisplayValue("2100")).toBeTruthy();
    });
    expect(screen.getByDisplayValue("620")).toBeTruthy();
    expect(screen.getByDisplayValue("940")).toBeTruthy();

    const boxRow = document.querySelector('[data-rk="box"]') as HTMLElement;
    expect(boxRow.querySelector(".pill--warn")).toBeNull();
    expect(within(boxRow).getByDisplayValue("2100")).toBeTruthy();
  });

  it("дверь без пары — нет цены и ручной выбор", async () => {
    const user = userEvent.setup();
    const onlyWhiteBox: DoorAccessoryCatalogItem[] = [
      {
        kind: "box",
        name: "Короб белый ПЭТ",
        price: 999,
        color: "белый",
        coating: "ПЭТ",
      },
    ];

    await mountStep4(noPairModel, onlyWhiteBox);

    const boxRow = document.querySelector('[data-rk="box"]') as HTMLElement;
    await waitFor(() => {
      expect(within(boxRow).getByText("нет цены")).toBeTruthy();
    });

    const select = within(boxRow).getByLabelText("Выбрать позицию из каталога");
    await user.selectOptions(select, "box\u001fКороб белый ПЭТ");
    expect((within(boxRow).getByLabelText(/Цена за штуку: Коробка/) as HTMLInputElement).value).toBe(
      "999",
    );
  });
});