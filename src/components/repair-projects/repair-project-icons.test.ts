import { describe, expect, it } from "vitest";
import { RT_ICON_NAMES } from "@/components/repair-projects/RepairProjectIcons";

const WIZARD_UI_ICONS = [
  "arrow-left",
  "arrow-right",
  "check",
  "home",
  "door-open",
  "bath",
  "cooking-pot",
  "bed",
  "sofa",
  "sun",
  "baby",
  "pencil",
  "layers",
  "chevron-up",
  "chevron-down",
  "x",
  "trash-2",
  "ban",
  "trending-up",
  "sigma",
  "user-plus",
  "info",
  "zap",
  "calculator",
  "user-round",
  "users-round",
  "building-2",
  "file-text",
];

/** Иконки типов объекта (reference/calculator, шесть типов в кабинете). */
const CALCULATOR_OBJECT_ICONS = [
  "building",
  "building-2",
  "hammer",
  "house",
  "store",
  "wrench",
];

/** Типичные иконки этапов навигатора. */
const NAVIGATOR_STAGE_ICONS = [
  "search",
  "ruler",
  "paint-roller",
  "paintbrush",
  "circle-check",
  "zap",
  "brick-wall",
  "plus",
];

describe("repair project icons", () => {
  it("registers every icon used in wizard UI and references", () => {
    const required = new Set([
      ...WIZARD_UI_ICONS,
      ...CALCULATOR_OBJECT_ICONS,
      ...NAVIGATOR_STAGE_ICONS,
    ]);
  for (const name of required) {
      expect(RT_ICON_NAMES, `missing icon: ${name}`).toContain(name);
    }
  });
});