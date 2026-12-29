/**
 * @vitest-environment jsdom
 * П-2 / П-5: подбор погонажа по doorKey комплекта.
 */
import "./door-calculator-vitest-mocks";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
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

const linkedKey = "pet-white-key";

const linkedModel: DoorCatalogModel = {
  id: "m-linked",
  doorKey: linkedKey,
  name: "Линия ПЭТ",
  maker: "Тандор",
  colors: ["белый"],
  coat: "ПЭТ",
  trimType: "Телескопический погонаж",
  price: 12_500,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const linkedAccessories: DoorAccessoryCatalogItem[] = [
  {
    kind: "box",
    name: "Короб телескоп",
    price: 2100,
    doorKeys: [linkedKey],
    lengthMm: 2100,
    trimType: "Телескопический погонаж",
  },
  {
    kind: "nal",
    name: "Наличник телескоп",
    price: 620,
    doorKeys: [linkedKey],
    lengthMm: 2100,
    trimType: "Телескопический погонаж",
  },
  {
    kind: "d100",
    name: "Добор 100",
    price: 940,
    doorKeys: [linkedKey],
    lengthMm: 2100,
    trimType: "Телескопический погонаж",
  },
  {
    kind: "box",
    name: "Короб скрытого монтажа",
    price: 3200,
    doorKeys: [linkedKey],
    lengthMm: 2100,
  },
  {
    kind: "box",
    name: "Короб для другой двери",
    price: 800,
    doorKeys: ["other-key"],
    lengthMm: 2100,
  },
  { kind: "hinge", name: "Петля универсальная U1", price: 175 },
  { kind: "planka", name: "Стыковочная планка", price: 390 },
];

const freeModel: DoorCatalogModel = {
  id: "m-free",
  doorKey: "free-key",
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
    expect(queryDoorCalcStep4Ready()).toBeTruthy();
  });
}

describe("door calculator trim match (П-2 / П-5)", () => {
  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  it("дверь с doorKey — коробка, наличник и добор с ценами из комплекта", async () => {
    await mountStep4(linkedModel, linkedAccessories);

    await waitFor(() => {
      expect(screen.getByDisplayValue("2100")).toBeTruthy();
    });
    expect(screen.getByDisplayValue("620")).toBeTruthy();
    expect(screen.getByDisplayValue("940")).toBeTruthy();

    const boxRow = document.querySelector('[data-rk="box"]') as HTMLElement;
    expect(boxRow.querySelector(".pill--warn")).toBeNull();
    expect(within(boxRow).getByDisplayValue("2100")).toBeTruthy();
  });

  it("дверь без привязанного комплекта — нет цены и ручной выбор", async () => {
    const user = userEvent.setup();
    const onlyLinked: DoorAccessoryCatalogItem[] = [
      {
        kind: "box",
        name: "Короб linked",
        price: 999,
        doorKeys: [linkedKey],
        lengthMm: 2100,
      },
    ];

    await mountStep4(freeModel, onlyLinked);

    const boxRow = document.querySelector('[data-rk="box"]') as HTMLElement;
    await waitFor(() => {
      expect(within(boxRow).getByText("нет цены")).toBeTruthy();
    });

    await user.click(within(boxRow).getByTestId("acc-open"));
    const item = screen.getAllByTestId("acc-item").find((el) => el.textContent?.includes("linked"));
    expect(item).toBeTruthy();
    await user.click(item!);
    await waitFor(() => expect(screen.queryByTestId("acc-picker")).toBeNull());
    const boxRowAfter = document.querySelector('[data-rk="box"]') as HTMLElement;
    expect(
      (within(boxRowAfter).getByLabelText(/Цена за штуку: Коробка/) as HTMLInputElement).value,
    ).toBe("999");
  });
});