import "./door-calculator-vitest-mocks";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, type ReactNode } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  DOOR_WIZARD_SESSION_KEY,
  writeDoorWizardSession,
} from "@/lib/doorCalculator/wizardSession";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { useDoorWizard } from "./useDoorWizard";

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

const interModel: DoorCatalogModel = {
  id: "inter-1",
  name: "Межкомнатная модель",
  maker: "A",
  price: 1000,
  blades: null,
  section: "inter",
};

const entryModel: DoorCatalogModel = {
  id: "entry-1",
  name: "Входная модель",
  maker: "B",
  price: 2000,
  blades: null,
  section: "entry",
};

const catalog = [interModel, entryModel];

describe("useDoorWizard — тип проёма и раздел каталога", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("снимает выбор каталожной модели и цены при смене типа проёма", () => {
    const { result } = renderHook(() => useDoorWizard(catalog));

    act(() => {
      result.current.pickModel("inter-1");
    });
    expect(result.current.modelId).toBe("inter-1");

    act(() => {
      result.current.updateOpening(result.current.openings[0].id, { type: "entry" });
    });

    expect(result.current.modelId).toBeNull();
    expect(result.current.prices).toEqual({});
    expect(result.current.pricesFor ?? null).toBeNull();
    expect(result.current.manual.on).toBe(false);
  });

  it("не трогает «Вне каталога» при смене типа проёма", () => {
    const { result } = renderHook(() => useDoorWizard(catalog));

    act(() => {
      result.current.pickModel("manual");
      result.current.setManual({ on: true, name: "Своя", maker: "X" });
    });
    act(() => {
      result.current.setPrices({ blade: 500 });
    });

    act(() => {
      result.current.updateOpening(result.current.openings[0].id, { type: "entry" });
    });

    expect(result.current.manual.on).toBe(true);
    expect(result.current.modelId).toBeNull();
    expect(result.current.prices.blade).toBe(500);
  });

  it("убирает варианты сравнения с неподходящей моделью", () => {
    const interModel2: DoorCatalogModel = {
      ...interModel,
      id: "inter-2",
      name: "Другая межкомнатная",
    };
    const { result } = renderHook(() =>
      useDoorWizard([interModel, interModel2, entryModel]),
    );

    act(() => {
      result.current.pickModel("inter-1");
    });
    const v1 = result.current.snap();
    act(() => {
      result.current.pickModel("inter-2");
    });
    const v2 = result.current.snap();
    act(() => {
      result.current.setVariants([v1, v2]);
    });
    act(() => {
      result.current.updateOpening(result.current.openings[0].id, { type: "entry" });
    });

    expect(result.current.variants).toHaveLength(0);
    expect(result.current.vi).toBe(0);
  });

  it("не сбрасывает выбор, пока каталог не загружен (модель ещё не в списке)", () => {
    const opening = newOpening(1);
    const { result, rerender } = renderHook(
      ({ cat, settled }: { cat: DoorCatalogModel[]; settled: boolean }) =>
        useDoorWizard(cat, { catalogSettled: settled }),
      { initialProps: { cat: [] as DoorCatalogModel[], settled: false } },
    );

    act(() => {
      result.current.setOpenings([opening]);
      result.current.pickModel("inter-1");
    });

    rerender({ cat: [], settled: false });
    expect(result.current.modelId).toBe("inter-1");

    rerender({ cat: catalog, settled: true });
    expect(result.current.modelId).toBe("inter-1");
  });

  it("снимает межкомнатную модель из черновика при входном проёме и загруженном каталоге", () => {
    writeDoorWizardSession({
      v: 1,
      openings: [{ ...newOpening(1), type: "entry" }],
      step: 3,
      cur: 0,
      modelId: "inter-1",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 777 },
      pricesFor: "inter-1",
      disc: "",
      share: true,
      obj: { client: "", phone: "", address: "" },
      variants: [
        {
          modelId: "inter-1",
          manual: { on: false, name: "", maker: "" },
          prices: { blade: 1 },
          pricesFor: "inter-1",
          bl: {},
        },
      ],
      vi: 0,
    });

    const { result } = renderHook(() =>
      useDoorWizard(catalog, { persist: true, catalogSettled: true }),
    );

    expect(result.current.modelId).toBeNull();
    expect(result.current.prices).toEqual({});
    expect(result.current.variants).toHaveLength(0);
  });

  it("смена типа во время загрузки каталога: снятие только после ready", async () => {
    writeDoorWizardSession({
      v: 1,
      openings: [{ ...newOpening(1), type: "inter" }],
      step: 2,
      cur: 0,
      modelId: "inter-1",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 50 },
      pricesFor: "inter-1",
      disc: "",
      share: true,
      obj: { client: "", phone: "", address: "" },
      variants: [],
      vi: 0,
    });

    const user = userEvent.setup();
    const { rerender } = render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[]}
        catalogLoad={{ status: "loading" }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Входная/i }));
    let raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
    expect(raw.modelId).toBe("inter-1");
    expect(raw.openings[0].type).toBe("entry");

    rerender(
      <DoorCalculatorWizard
        context="lk"
        catalog={catalog}
        catalogLoad={{ status: "ready" }}
      />,
    );

    await waitFor(() => {
      raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
      expect(raw.modelId).toBeNull();
      expect(raw.prices).toEqual({});
    });
  });
});