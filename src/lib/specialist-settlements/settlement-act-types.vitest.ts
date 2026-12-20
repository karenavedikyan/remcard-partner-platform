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

describe("assertSettlementActPayload", () => {
  it("принимает плоский контракт акта", () => {
    const body = structuredClone(settlementActWithRequisitesFixture());
    assertSettlementActPayload(body);
    expect(body.rows).toHaveLength(2);
  });

  it("принимает дословный пример ответа бэкенда Б18", () => {
    const body = structuredClone(settlementActBackendExample);
    assertSettlementActPayload(body);
    expect(body.partner.inn).toBe("0000000101");
    expect(body.rows[0]?.date).toBe("08.10.2026");
  });

  it("отклоняет неполный ответ", () => {
    expect(() => assertSettlementActPayload({ from: "2026-01-01" })).toThrow(
      "Некорректный акт сверки",
    );
  });
});

describe("settlementActMissingOurName", () => {
  it("true без реквизитов нашей стороны", () => {
    expect(settlementActMissingOurName(settlementActMissingOurFixture())).toBe(true);
  });

  it("false когда название внесено", () => {
    expect(settlementActMissingOurName(settlementActWithRequisitesFixture())).toBe(false);
  });
});