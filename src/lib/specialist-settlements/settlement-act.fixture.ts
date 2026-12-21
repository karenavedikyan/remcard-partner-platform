import type { SettlementActPayload } from "@/lib/specialist-settlements/settlement-act-types";

/** Пример ответа Б18; строки в сумме равны оборотам (masterSettlements/settlementAct.ts). */
export const settlementActBackendExample = {
  from: "2026-10-01",
  to: "2026-10-14",
  partnerName: "ООО «Дом материалов Юг»",
  our: {
    name: "ООО «Мастерская интерьера»",
    inn: "0000000102",
    kpp: "000000002",
  },
  partner: {
    name: "ООО «Дом материалов Юг»",
    inn: "0000000101",
    kpp: "000000001",
  },
  opening: 0,
  dt: 650000,
  kt: 850000,
  closing: -200000,
  conclusion:
    "На 14.10.2026 задолженность ООО «Мастерская интерьера» перед ООО «Дом материалов Юг» составляет 2 000,00 ₽ (Две тысячи рублей 00 копеек).",
  rows: [
    {
      date: "08.10.2026",
      doc: "Вознаграждение по заказу ЗАК-1001",
      dt: 100000,
      kt: 0,
    },
    {
      date: "10.10.2026",
      doc: "Вознаграждение по заказу ЗАК-1002",
      dt: 500000,
      kt: 0,
    },
    {
      date: "12.10.2026",
      doc: "Оплата по заказу ЗАК-1002 (безналичный расчёт)",
      dt: 0,
      kt: 850000,
    },
    {
      date: "14.10.2026",
      doc: "Оплата по заказу ЗАК-1003 (безналичный расчёт)",
      dt: 50000,
      kt: 0,
    },
  ],
} as const satisfies SettlementActPayload;

export function settlementActWithRequisitesFixture(): SettlementActPayload {
  return structuredClone(settlementActBackendExample);
}

export function settlementActMissingOurFixture(): SettlementActPayload {
  const base = settlementActWithRequisitesFixture();
  return {
    ...base,
    our: { name: "", inn: "", kpp: "" },
    conclusion:
      "На 14.10.2026 задолженность Сторона 1 перед ООО «Дом материалов Юг» составляет 2 000,00 ₽.",
  };
}