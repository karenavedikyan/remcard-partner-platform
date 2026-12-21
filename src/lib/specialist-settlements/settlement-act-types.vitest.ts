import { describe, expect, it } from "vitest";
import {
  assertSettlementActPayload,
  settlementActMissingOurName,
} from "@/lib/specialist-settlements/settlement-act-types";
import {
  settlementActBackendExample,
  settlementActMissingOurFixture,
  settlementActWithRequisitesFixture,
} from "@/lib/specialist-settlements/settlement-act.fixture";
import type { SettlementActPayload } from "@/lib/specialist-settlements/settlement-act-types";

function expectRowsBalanceAct(act: SettlementActPayload) {
  const sumDt = act.rows.reduce((s, r) => s + r.dt, 0);
  const sumKt = act.rows.reduce((s, r) => s + r.kt, 0);
  expect(sumDt).toBe(act.dt);
  expect(sumKt).toBe(act.kt);
  expect(act.opening + act.dt - act.kt).toBe(act.closing);
}

describe("assertSettlementActPayload", () => {
  it("принимает плоский контракт акта", () => {
    const body = structuredClone(settlementActWithRequisitesFixture());
    assertSettlementActPayload(body);
    expect(body.rows).toHaveLength(4);
    expectRowsBalanceAct(body);
  });

  it("принимает дословный пример ответа бэкенда Б18", () => {
    const body = structuredClone(settlementActBackendExample);
    assertSettlementActPayload(body);
    expect(body.partner.inn).toBe("0000000101");
    expect(body.rows[0]?.date).toBe("08.10.2026");
    expectRowsBalanceAct(body);
  });

  it("отклоняет неполный ответ", () => {
    expect(() => assertSettlementActPayload({ from: "2026-01-01" })).toThrow(
      "Некорректный акт сверки",
    );
  });
});

describe("settlementActMissingOurName", () => {
  it("true без реквизитов нашей стороны", () => {
    const act = settlementActMissingOurFixture();
    expect(settlementActMissingOurName(act)).toBe(true);
    expectRowsBalanceAct(act);
  });

  it("false когда название внесено", () => {
    expect(settlementActMissingOurName(settlementActWithRequisitesFixture())).toBe(false);
  });
});