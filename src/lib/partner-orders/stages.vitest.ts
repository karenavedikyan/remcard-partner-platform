// @vitest-environment node
import { describe, expect, it } from "vitest";
import { partnerOrderFixtureC2, partnerOrderFixtureC3, partnerOrderFixtureC5 } from "@/lib/partner-orders/fixtures";
import {
  canAdvanceStage,
  currentTodoLabel,
  lastStageIndex,
  partnerOrderNextFoot,
  stepState,
  waitHint,
} from "@/lib/partner-orders/stages";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";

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

  it("partnerOrderNextFoot: «Дальше» с маленькой буквы", () => {
    const order = partnerOrderFixtureC2({ stageIndex: 1 });
    expect(partnerOrderNextFoot(order, CABINET_VARIANTS.c2)).toEqual({
      line: "Дальше: расчёт готов",
      actionable: true,
    });
  });
});