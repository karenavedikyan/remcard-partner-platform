// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import {
  partnerOrderFixtureC2,
  partnerOrderFixtureC3,
  partnerOrderFixtureC4,
  partnerOrderFixtureC5,
  partnerOrderFixtureK2,
  partnerOrderFixtureK3,
  partnerOrderFixtureM3,
} from "@/lib/partner-orders/fixtures";
import { PARTNER_ORDER_VARIANT_IDS } from "@/lib/partner-orders/types";
import {
  canAdvanceStage,
  currentTodoLabel,
  lastStageIndex,
  partnerOrderNextActionLabel,
  partnerOrderNextFoot,
  stepState,
  waitHint,
} from "@/lib/partner-orders/stages";

const fixtureFor = {
  c2: partnerOrderFixtureC2,
  c3: partnerOrderFixtureC3,
  c4: partnerOrderFixtureC4,
  c5: partnerOrderFixtureC5,
  m3: partnerOrderFixtureM3,
  k2: partnerOrderFixtureK2,
  k3: partnerOrderFixtureK3,
} as const;

/** Открытый заказ на втором шаге пути (index 1), где шаг ещё можно закрыть. */
const stageIndexForVariant: Record<(typeof PARTNER_ORDER_VARIANT_IDS)[number], number> = {
  c2: 1,
  c3: 1,
  c4: 1,
  c5: 1,
  m3: 1,
  k2: 1,
  k3: 1,
};

const expectedNextFootLine: Record<(typeof PARTNER_ORDER_VARIANT_IDS)[number], string> = {
  c2: "Дальше: сделать расчёт",
  c3: "Дальше: отправить КП заказчику",
  c4: "Дальше: отправить договор",
  c5: "Дальше: выезд",
  m3: "Дальше: заказ поставщику",
  k2: "Дальше: монтаж",
  k3: "Дальше: производство",
};

describe("partner-orders stages", () => {
  it("c2: 5 шагов, c3: 5, c5: 4; m3/k3: 5, k2: 4", () => {
    expect(lastStageIndex("c2")).toBe(4);
    expect(lastStageIndex("c3")).toBe(4);
    expect(lastStageIndex("c5")).toBe(3);
    expect(lastStageIndex("m3")).toBe(4);
    expect(lastStageIndex("k2")).toBe(3);
    expect(lastStageIndex("k3")).toBe(4);
  });

  it("todo и wait совпадают с прототипом c3", () => {
    const kp = partnerOrderFixtureC3({ stageIndex: 1, waitingCustomer: true });
    expect(currentTodoLabel(kp)).toBe("Отправить КП заказчику");
    expect(waitHint(kp)).toBe("Заказчик смотрит КП");

    const mat = partnerOrderFixtureC3({ stageIndex: 2, waitingCustomer: true });
    expect(currentTodoLabel(mat)).toBe("Отправить заявку на материалы");
    expect(waitHint(mat)).toBe("Магазин готовит ответ по материалам");
  });

  it("todo и wait совпадают с прототипом c2", () => {
    const order = partnerOrderFixtureC2({ stageIndex: 2, waitingCustomer: true });
    expect(currentTodoLabel(order)).toBe("Отправить КП клиенту");
    expect(waitHint(order)).toBe("Клиент смотрит КП");
    expect(stepState(order, 1)).toBe("done");
    expect(stepState(order, 2)).toBe("current");
  });

  it("canAdvance учитывает закрытие", () => {
    const open = partnerOrderFixtureC5({ stageIndex: 3 });
    expect(canAdvanceStage(open)).toBe(false);
    const closed = partnerOrderFixtureC5({ closedAt: new Date().toISOString() });
    expect(canAdvanceStage(closed)).toBe(false);
  });

  it("m3 этап 0: «Дальше: КП» — аббревиатуру не понижаем", () => {
    const order = partnerOrderFixtureM3({ stageIndex: 0 });
    expect(partnerOrderNextFoot(order, CABINET_VARIANTS.m3)).toEqual({
      line: "Дальше: КП",
      actionable: true,
    });
  });

  it.each(PARTNER_ORDER_VARIANT_IDS)(
    "partnerOrderNextFoot %s: todo или следующий этап пути",
    (variantId) => {
      const variant = CABINET_VARIANTS[variantId];
      const stageIndex = stageIndexForVariant[variantId];
      const order = fixtureFor[variantId]({ stageIndex });
      expect(partnerOrderNextActionLabel(order, variant)).toBe(
        variant.todo?.[stageIndex] ?? variant.path[stageIndex + 1] ?? "",
      );
      expect(partnerOrderNextFoot(order, variant)).toEqual({
        line: expectedNextFootLine[variantId],
        actionable: true,
      });
    },
  );
});