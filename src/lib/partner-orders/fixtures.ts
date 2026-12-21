import type { PartnerOrderWire } from "@/lib/partner-orders/types";

const base = {
  ownerUserId: "owner-fixture",
  sumRub: 54_000,
  paidRub: 20_000,
  waitingCustomer: false,
  closedAt: null as string | null,
  createdAt: "2026-12-20T09:00:00.000Z",
  updatedAt: "2026-12-20T09:00:00.000Z",
};

export function partnerOrderFixtureC2(overrides: Partial<PartnerOrderWire> = {}): PartnerOrderWire {
  return {
    id: "po-c2-1",
    variantId: "c2",
    number: 12,
    title: "Монтаж трёх окон",
    clientName: "Ирина Соколова",
    clientPhone: "+7 918 111 22 33",
    address: "Краснодар, ул. Красная, 120",
    stageIndex: 1,
    visitAt: "2026-12-21T10:00:00.000Z",
    ...base,
    ...overrides,
  };
}

export function partnerOrderFixtureC3(overrides: Partial<PartnerOrderWire> = {}): PartnerOrderWire {
  return {
    id: "po-c3-1",
    variantId: "c3",
    number: 5,
    title: "Отделка комнаты",
    clientName: "Пётр В.",
    clientPhone: "+7 918 200 30 40",
    address: "Краснодар, ул. Северная, 44",
    stageIndex: 1,
    visitAt: "2026-12-21T11:00:00.000Z",
    ...base,
    sumRub: 120_000,
    paidRub: 40_000,
    ...overrides,
  };
}

export function partnerOrderFixtureC4(overrides: Partial<PartnerOrderWire> = {}): PartnerOrderWire {
  return {
    id: "po-c4-1",
    variantId: "c4",
    number: 3,
    title: "Проект перепланировки",
    clientName: "Алексей М.",
    clientPhone: "+7 900 555 12 12",
    address: "Сочи, ул. Горького, 8",
    stageIndex: 2,
    visitAt: null,
    ...base,
    sumRub: 28_000,
    paidRub: 0,
    ...overrides,
  };
}

export function partnerOrderFixtureC5(overrides: Partial<PartnerOrderWire> = {}): PartnerOrderWire {
  return {
    id: "po-c5-1",
    variantId: "c5",
    number: 7,
    title: "Диагностика кондиционера",
    clientName: "Мария К.",
    clientPhone: "+7 918 400 00 11",
    address: "Краснодар, ст. Октябрьская, 5",
    stageIndex: 0,
    visitAt: "2026-12-22T14:00:00.000Z",
    ...base,
    sumRub: 3_500,
    paidRub: 3_500,
    ...overrides,
  };
}