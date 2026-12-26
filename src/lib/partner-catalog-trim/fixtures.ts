import type {
  TrimCatalogDoorWire,
  TrimKitSaveBody,
  TrimKitSaveResponse,
  TrimKitWire,
  TrimKitsWireResponse,
} from "./types";
import type { DoorAccessoryCatalogItem } from "@/lib/doorCalculator/door-accessories";
import type { DoorCatalogModel } from "@/lib/doorCalculator/types";

export const E2E_LINKED_DOOR_KEY = "e2e-trim-linked";
export const E2E_FREE_DOOR_KEY = "e2e-trim-free";
export const E2E_TRIM_KIT_CHECK_ID = "e2e-kit-check";
export const E2E_ONEC_DOOR_KEY = "e2e-onec-trim";

const fixtureDoors: TrimCatalogDoorWire[] = [
  { key: E2E_LINKED_DOOR_KEY, name: "Деканто", color: "Белый ЭВО ПЭТ" },
  { key: E2E_FREE_DOOR_KEY, name: "Олимп", color: "Белый ЭВО ПЭТ" },
  { key: E2E_ONEC_DOOR_KEY, name: "Эра", color: "Белый ЭВО ПЭТ" },
  { key: "dek-g", name: "Деканто", color: "Серый ЭВО ПЭТ" },
];

function initialKits(): TrimKitWire[] {
  return [
    {
      id: E2E_TRIM_KIT_CHECK_ID,
      title: "БЕЛЫЙ ЭВО ПЭТ (Деканто)",
      path: [
        "Межкомнатные двери погонаж",
        "Складской погонаж",
        "Комфорт погонаж",
        "ПЭТ",
        "Белый ЭВО ПЭТ (Деканто)",
        "Стандарт",
      ],
      source: "1c",
      items: [
        { kind: "box", name: "Короб" },
        { kind: "nal", name: "Наличник" },
        { kind: "d100", name: "Добор 100" },
      ],
      doorKeys: [],
      suggestedDoorKeys: [E2E_LINKED_DOOR_KEY],
      status: "check",
      why: "Модель названа в папке, цвет совпал",
    },
    {
      id: "k-auto-gray",
      title: "СЕРЫЙ ЭВО ПЭТ (Деканто)",
      path: ["Межкомнатные двери погонаж", "ПЭТ", "Серый ЭВО ПЭТ"],
      source: "1c",
      items: [
        { kind: "box", name: "Короб" },
        { kind: "nal", name: "Наличник" },
      ],
      doorKeys: ["dek-g"],
      suggestedDoorKeys: ["dek-g"],
      status: "auto",
      why: "Модель названа в папке, цвет совпал",
    },
    {
      id: "k-confirmed-empty",
      title: "Комплект без дверей",
      path: ["Ручной ввод"],
      source: "manual",
      items: [{ kind: "box", name: "Короб" }],
      doorKeys: [],
      suggestedDoorKeys: [],
      status: "confirmed",
      why: "Подтверждено без привязки",
    },
  ];
}

const state = {
  kits: initialKits(),
};

export function resetTrimKitFixtures(): void {
  state.kits = initialKits();
}

function fixtureOnecBlock() {
  return {
    doorsTotal: 1000,
    doorsWithKit: 990,
    doors: [
      {
        key: E2E_ONEC_DOOR_KEY,
        name: "Эра",
        color: "Белый ЭВО ПЭТ",
        items: [
          { name: "Короб дверной демо 2100", price: 1000 },
          { name: "Наличник демо 2185", price: 500 },
          { name: "Добор демо 2070", price: 700 },
        ],
      },
    ],
  };
}

export function fixtureTrimKits(): TrimKitsWireResponse {
  return {
    kits: state.kits.map((k) => ({
      ...k,
      doorKeys: [...k.doorKeys],
      suggestedDoorKeys: [...k.suggestedDoorKeys],
      items: k.items.map((it) => ({ ...it })),
      path: [...k.path],
    })),
    doors: fixtureDoors.map((d) => ({ ...d })),
    oneC: fixtureOnecBlock(),
  };
}

export function fixtureSaveTrimKit(id: string, body: TrimKitSaveBody): TrimKitSaveResponse {
  const kit = state.kits.find((k) => k.id === id);
  if (!kit) throw new Error("TRIM_KIT_NOT_FOUND");
  kit.doorKeys = [...body.doorKeys];
  kit.status = "confirmed";
  return { ok: true };
}

/** Модели и комплектующие для e2e: привязка через doorKey и doorKeys. */
export function fixtureTrimE2eDoorModels(): DoorCatalogModel[] {
  return [
    {
      id: "model-linked",
      doorKey: E2E_LINKED_DOOR_KEY,
      name: "Деканто",
      maker: "Тест",
      colors: ["Белый ЭВО ПЭТ"],
      coat: "ЭВО ПЭТ",
      trimType: "Телескопический погонаж",
      price: 12_000,
      blades: [{ w: 800, from: 851, to: 940 }],
      section: "inter",
    },
    {
      id: "model-free",
      doorKey: E2E_FREE_DOOR_KEY,
      name: "Олимп",
      maker: "Тест",
      colors: ["Белый ЭВО ПЭТ"],
      coat: "ЭВО ПЭТ",
      price: 11_000,
      blades: [{ w: 800, from: 851, to: 940 }],
      section: "inter",
    },
  ];
}

export function fixtureTrimE2eAccessories(): DoorAccessoryCatalogItem[] {
  return [
    {
      kind: "box",
      name: "Короб из комплекта linked",
      price: 2_100,
      doorKeys: [E2E_LINKED_DOOR_KEY],
      lengthMm: 2100,
      trimType: "Телескопический погонаж",
    },
    {
      kind: "box",
      name: "Короб длинный linked",
      price: 1_900,
      doorKeys: [E2E_LINKED_DOOR_KEY],
      lengthMm: 2300,
      trimType: "Телескопический погонаж",
    },
    {
      kind: "nal",
      name: "Наличник linked",
      price: 580,
      doorKeys: [E2E_LINKED_DOOR_KEY],
      lengthMm: 2100,
      trimType: "Телескопический погонаж",
    },
    { kind: "hinge", name: "Петля универсальная U1", price: 175 },
    { kind: "planka", name: "Стыковочная планка", price: 390 },
  ];
}