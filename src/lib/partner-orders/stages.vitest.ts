// @vitest-environment node
import { describe, expect, it } from "vitest";
import { partnerOrderFixtureC2, partnerOrderFixtureC5 } from "@/lib/partner-orders/fixtures";
import {
  canAdvanceStage,
  currentTodoLabel,
  lastStageIndex,
  stepState,
  waitHint,
} from "@/lib/partner-orders/stages";

describe("partner-orders stages", () => {
  it("c2: 5 шагов, c5: 4", () => {
    expect(lastStageIndex("c2")).toBe(4);
    expect(lastStageIndex("c5")).toBe(3);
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
});