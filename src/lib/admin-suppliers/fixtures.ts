import type {
  SupplierApplicationDetail,
  SupplierApplicationListItem,
  SupplierApplicationStatus,
  SupplierApplicationsListResponse,
  SupplierDecisionPayload,
} from "./types";

const apps: SupplierApplicationDetail[] = [
  {
    id: "sup-app-1",
    partnerName: "Оптовик",
    publicId: "OP-733",
    partnerType: "company",
    city: "Краснодар",
    roleLabel: "Производитель",
    categories: [
      { id: "doors", label: "Двери", approved: true },
      { id: "hardware", label: "Фурнитура", approved: true },
      { id: "trim", label: "Погонаж", approved: null },
    ],
    assortment: "1С · 312 поз.",
    submittedAt: "28 окт",
    status: "PENDING",
    brands: "Tandoor",
    geography: "Юг России",
    terms: "дилерские цены после запроса · срок 3–5 дней",
    documents: [
      { key: "req", label: "Заявление", attached: true, verified: true },
      { key: "proof", label: "Документ полномочий", attached: false, verified: false },
    ],
  },
  {
    id: "sup-app-2",
    partnerName: "Тандор",
    publicId: "TN-001",
    partnerType: "company",
    city: "Краснодар",
    roleLabel: "Производитель",
    categories: [
      { id: "doors", label: "Двери", approved: true },
      { id: "hardware", label: "Фурнитура", approved: true },
    ],
    assortment: "1С · 1 240 поз.",
    submittedAt: "12 сен",
    status: "APPROVED",
    requestCount: 14,
    orderCount: 8,
    brands: "Tandoor",
    geography: "Юг России",
    terms: "дилерские цены открыты · срок 3–5 дней",
    documents: [
      { key: "req", label: "Заявление", attached: true, verified: true },
      { key: "proof", label: "Документ полномочий", attached: true, verified: true },
    ],
  },
  {
    id: "sup-app-3",
    partnerName: "Дубрава М",
    publicId: "DB-14",
    partnerType: "store",
    city: "Усть-Лабинск",
    roleLabel: "Оптовый поставщик",
    categories: [{ id: "doors", label: "Двери", approved: false }],
    assortment: "по запросу",
    submittedAt: "2 ноя",
    status: "REVISED",
    question: "Приложите договор дистрибуции",
    documents: [
      { key: "req", label: "Заявление", attached: true, verified: true },
      { key: "proof", label: "Документ полномочий", attached: true, verified: false },
    ],
  },
  {
    id: "sup-app-4",
    partnerName: "Склад Юг",
    publicId: "SK-09",
    partnerType: "company",
    city: "Ростов-на-Дону",
    roleLabel: "Дилер",
    categories: [{ id: "hardware", label: "Фурнитура", approved: false }],
    assortment: "прайс · 84 поз.",
    submittedAt: "15 окт",
    status: "REJECTED",
    rejectReason: "Нет подтверждающих документов по категории",
  },
  {
    id: "sup-app-5",
    partnerName: "Павел Нечаев",
    publicId: "PN-22",
    partnerType: "specialist",
    city: "Краснодар",
    roleLabel: "Услуги",
    categories: [{ id: "doors", label: "Двери", approved: true }],
    assortment: "услуги",
    submittedAt: "20 сен",
    status: "REVOKED",
    requestCount: 2,
    orderCount: 0,
    adminNote: "Приостановлен по запросу партнёра",
  },
];

function counts(): SupplierApplicationsListResponse["counts"] {
  const base: Record<SupplierApplicationStatus, number> = {
    PENDING: 0,
    REVISED: 0,
    APPROVED: 0,
    REVOKED: 0,
    REJECTED: 0,
  };
  for (const a of apps) base[a.status] += 1;
  return { ...base, ALL: apps.length };
}

export function fixtureListAdminSuppliers(
  status?: SupplierApplicationStatus | "ALL",
): SupplierApplicationsListResponse {
  const items = apps.filter((a) => !status || status === "ALL" || a.status === status);
  return { items, counts: counts() };
}

export function fixtureAdminSupplierDetail(id: string): SupplierApplicationDetail | null {
  return apps.find((a) => a.id === id) ?? null;
}

export function fixtureAdminSupplierAction(
  id: string,
  action: "approve" | "revise" | "reject" | "revoke" | "restore",
  payload: SupplierDecisionPayload = {},
): SupplierApplicationDetail | null {
  const row = apps.find((a) => a.id === id);
  if (!row) return null;
  if (action === "approve") {
    row.status = "APPROVED";
    if (payload.categories) {
      for (const cat of row.categories) {
        const d = payload.categories[cat.id];
        if (d === "approve") cat.approved = true;
        if (d === "reject") cat.approved = false;
      }
    } else {
      row.categories = row.categories.map((c) => ({ ...c, approved: c.approved !== false }));
    }
    row.adminNote = payload.message;
  }
  if (action === "revise") {
    row.status = "REVISED";
    row.question = payload.message || row.question;
  }
  if (action === "reject") {
    row.status = "REJECTED";
    row.rejectReason = payload.message || "Отклонено администратором";
  }
  if (action === "revoke") {
    row.status = "REVOKED";
    row.adminNote = payload.message || row.adminNote;
  }
  if (action === "restore") {
    row.status = "APPROVED";
    row.adminNote = payload.message || row.adminNote;
  }
  return row;
}