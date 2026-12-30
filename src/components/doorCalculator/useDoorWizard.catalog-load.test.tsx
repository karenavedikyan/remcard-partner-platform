import "./door-calculator-vitest-mocks";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  DOOR_WIZARD_SESSION_KEY,
  writeDoorWizardSession,
} from "@/lib/doorCalculator/wizardSession";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { useDoorWizard } from "./useDoorWizard";

const catalogModel: DoorCatalogModel = {
  id: "m1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  blades: null,
  section: "inter",
};

function seedSession(pricesBlade = 12345) {
  writeDoorWizardSession({
    v: 1,
    openings: [newOpening(1)],
    step: 4,
    cur: 0,
    modelId: "m1",
    manual: { on: false, name: "", maker: "" },
    prices: { blade: pricesBlade },
    pricesFor: "m1",
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    variants: [],
    vi: 0,
  });
}

const entryModelMixed: DoorCatalogModel = {
  id: "entry-m",
  name: "Входная",
  maker: "B",
  price: 20_000,
  blades: null,
  section: "entry",
};

const interModelMixed: DoorCatalogModel = {
  id: "inter-m",
  name: "Межкомнатная",
  maker: "A",
  price: 10_000,
  blades: null,
  section: "inter",
};

describe("useDoorWizard — каталог догружается", () => {
  beforeEach(() => {
    sessionStorage.clear();
    seedSession();
  });

  it("сохраняет prices и pricesFor, пока модель ещё не в каталоге", async () => {
    const { result, rerender } = renderHook(
      ({ catalog }: { catalog: DoorCatalogModel[] }) => useDoorWizard(catalog, { persist: true }),
      { initialProps: { catalog: [] as DoorCatalogModel[] } },
    );

    expect(result.current.prices.blade).toBe(12345);

    rerender({ catalog: [] });
    await waitFor(() => {
      expect(result.current.prices.blade).toBe(12345);
    });

    rerender({ catalog: [catalogModel] });
    await waitFor(() => {
      expect(result.current.prices.blade).toBe(12345);
    });

    const raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
    expect(raw.prices.blade).toBe(12345);
    expect(raw.pricesFor).toBe("m1");
  });

  it("смешанные проёмы: повторное открытие не затирает цены из-за смены pricesFor", async () => {
    writeDoorWizardSession({
      v: 1,
      openings: [
        { ...newOpening(1, "Кухня"), type: "inter", w: "800", h: "2000" },
        { ...newOpening(2, "Холл"), type: "entry", w: "900", h: "2100" },
      ],
      step: 4,
      cur: 0,
      modelId: "entry-m",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 11_111, entry: 22_222 },
      pricesFor: "entry-m",
      disc: "",
      share: true,
      obj: { client: "", phone: "", address: "" },
      variants: [],
      vi: 0,
    });

    const catalog = [interModelMixed, entryModelMixed];
    const { result, rerender } = renderHook(
      ({ cat, settled }: { cat: DoorCatalogModel[]; settled: boolean }) =>
        useDoorWizard(cat, { persist: true, catalogSettled: settled }),
      { initialProps: { cat: [] as DoorCatalogModel[], settled: false } },
    );

    expect(result.current.prices.entry).toBe(22_222);

    rerender({ cat: catalog, settled: true });
    await waitFor(() => {
      expect(result.current.mainPicks.entry?.modelId).toBe("entry-m");
    });
    await waitFor(() => {
      expect(result.current.prices.blade).toBe(11_111);
      expect(result.current.prices.entry).toBe(22_222);
    });
  });
});

describe("DoorCalculatorWizard — загрузка и ошибка каталога", () => {
  beforeEach(() => {
    sessionStorage.clear();
    seedSession();
  });

  it("не подменяет цены при loading и после появления модели", async () => {
    const { rerender } = render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[]}
        catalogLoad={{ status: "loading" }}
      />,
    );

    await waitFor(() => {
      const raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
      expect(raw.prices.blade).toBe(12345);
      expect(raw.pricesFor).toBe("m1");
    });

    rerender(
      <DoorCalculatorWizard
        context="lk"
        catalog={[catalogModel]}
        catalogLoad={{ status: "ready" }}
      />,
    );

    await waitFor(() => {
      const raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
      expect(raw.prices.blade).toBe(12345);
    });
  });

  it("сохраняет цены при ошибке каталога на шаге расчёта", async () => {
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[]}
        catalogLoad={{
          status: "error",
          errorMessage: "Сбой сети",
          onRetry: () => {},
        }}
      />,
    );

    await waitFor(() => {
      const raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
      expect(raw.prices.blade).toBe(12345);
      expect(raw.pricesFor).toBe("m1");
    });
  });

  it("после «Повторить» на шаге модели цены сессии не меняются", async () => {
    writeDoorWizardSession({
      v: 1,
      openings: [newOpening(1)],
      step: 3,
      cur: 0,
      modelId: "m1",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 12345 },
      pricesFor: "m1",
      disc: "",
      share: true,
      obj: { client: "", phone: "", address: "" },
      variants: [],
      vi: 0,
    });

    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[]}
        catalogLoad={{
          status: "error",
          errorMessage: "Сбой сети",
          onRetry,
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Повторить" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    const raw = JSON.parse(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)!);
    expect(raw.prices.blade).toBe(12345);
    expect(raw.pricesFor).toBe("m1");
  });
});