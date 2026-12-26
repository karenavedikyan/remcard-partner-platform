import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import { useDoorWizard } from "./useDoorWizard";

const model: DoorCatalogModel = {
  id: "m-d7-rows",
  doorKey: "m-d7-rows-key",
  name: "М-36",
  maker: "Т",
  colors: ["Белый"],
  coat: "ЭВО ПЭТ",
  price: 10_000,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const accessories: DoorAccessoryCatalogItem[] = [
  {
    kind: "d100",
    name: "Добор 100 Белый ЭВО ПЭТ",
    price: 890,
    doorKeys: ["m-d7-rows-key"],
    lengthMm: 2100,
  },
  { kind: "hinge", name: "Петля универсальная U1", price: 175 },
  { kind: "hinge", name: "Петля врезная TD100", price: 210 },
];

describe("useDoorWizard — новые позиции после изменения проёмов", () => {
  it("подставляет d100 из каталога при увеличении толщины стены", async () => {
    const { result } = renderHook(() =>
      useDoorWizard([model], {
        accessories,
        accessoriesSettled: true,
        catalogSettled: true,
      }),
    );

    act(() => {
      result.current.pickModel("m-d7-rows");
      result.current.updateOpening(result.current.openings[0]!.id, {
        w: "900",
        h: "2050",
        depth: "70",
      });
    });

    await waitFor(() => {
      expect(result.current.modelId).toBe("m-d7-rows");
      expect(result.current.prices.blade).toBe(10_000);
    });

    expect(result.current.prices.d100).toBeUndefined();

    act(() => {
      result.current.updateOpening(result.current.openings[0]!.id, { depth: "170" });
    });

    await waitFor(() => {
      expect(result.current.prices.d100).toBe(890);
    });
    expect(result.current.accessoryPicks.d100).toContain("Добор 100");
  });

  it("не перезаписывает цену, очищенную пользователем", async () => {
    const { result } = renderHook(() =>
      useDoorWizard([model], {
        accessories,
        accessoriesSettled: true,
        catalogSettled: true,
      }),
    );

    act(() => {
      result.current.pickModel("m-d7-rows");
      result.current.updateOpening(result.current.openings[0]!.id, {
        w: "900",
        h: "2050",
        depth: "170",
      });
    });

    await waitFor(() => expect(result.current.prices.hinge).toBe(175));

    act(() => {
      result.current.setPriceKey("hinge", "");
    });

    act(() => {
      result.current.updateOpening(result.current.openings[0]!.id, { depth: "180" });
    });

    await waitFor(() => {
      expect(result.current.prices.d100).toBe(890);
    });
    expect(result.current.prices.hinge).toBe("");
  });
});
