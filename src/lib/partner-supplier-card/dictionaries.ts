import { STORE_CATEGORY_CHIP_KEYS, STORE_CATEGORY_LABELS } from "@/lib/store-categories";
import type { SupplierRoleCode } from "./types";

export const SUPPLIER_ROLES: {
  id: SupplierRoleCode;
  label: string;
  hint: string;
  proof: boolean;
}[] = [
  { id: "maker", label: "Производитель", hint: "Собственное производство", proof: true },
  {
    id: "official",
    label: "Официальный дистрибьютор бренда",
    hint: "Есть договор дистрибуции с производителем",
    proof: true,
  },
  {
    id: "regional",
    label: "Региональный дистрибьютор",
    hint: "Поставляете в регионе от нескольких производителей",
    proof: false,
  },
  {
    id: "wholesale",
    label: "Оптовый поставщик или дилер",
    hint: "Закупаете партиями и продаёте партнёрам",
    proof: false,
  },
  {
    id: "service",
    label: "Услуги для партнёров",
    hint: "Монтаж, доставка, замеры для клиентов партнёров",
    proof: false,
  },
];

export const SUPPLIER_FLAGS: [string, string][] = [
  ["stock", "Есть склад"],
  ["order", "Работаю под заказ"],
  ["delivery", "Доставка по региону"],
  ["install", "Монтаж и услуги"],
];

export const SUPPLIER_GEO: [string, string][] = [
  ["city", "Только мой город"],
  ["region", "Край или область"],
  ["south", "Юг России"],
  ["ru", "Вся Россия"],
];

export const SUPPLIER_DELIVERY: [string, string][] = [
  ["pickup", "Самовывоз со склада"],
  ["city", "Доставка по городу"],
  ["tk", "Транспортной компанией"],
];

export const SUPPLIER_PAYMENT: [string, string][] = [
  ["invoice", "Оплата по счёту"],
  ["prepay", "Предоплата"],
  ["defer", "Отсрочка по договору"],
];

export const SUPPLIER_SOURCE: [string, string][] = [
  ["1c", "Каталог из 1С в RemCard"],
  ["manual", "Загружу прайс вручную"],
  ["none", "Каталога пока нет, работаю по запросу"],
];

export const SUPPLIER_SERVICE_CATEGORIES: [string, string][] = [
  ["svc:tiles", "Плитка"],
  ["svc:flooring", "Напольные покрытия"],
  ["svc:doors", "Двери"],
  ["svc:plumbing", "Сантехника"],
  ["svc:electrical", "Электрика"],
  ["svc:painting", "Покраска и штукатурка"],
  ["svc:design", "Дизайн интерьера"],
];

export const SUPPLIER_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Черновик",
  PENDING: "На модерации",
  APPROVED: "Одобрен",
  REVISED: "Нужны уточнения",
  REJECTED: "Отклонён",
  REVOKED: "Статус отозван",
};

export function supplierRoleRequiresProof(role: string | null | undefined): boolean {
  return role === "maker" || role === "official";
}

export function categoriesForRole(role: string | null | undefined): { id: string; label: string }[] {
  if (role === "service") {
    return SUPPLIER_SERVICE_CATEGORIES.map(([id, label]) => ({ id, label }));
  }
  return STORE_CATEGORY_CHIP_KEYS.map((id) => ({
    id,
    label: STORE_CATEGORY_LABELS[id] ?? id,
  }));
}

export function labelOf(list: [string, string][], id: string): string {
  return list.find((x) => x[0] === id)?.[1] ?? id;
}

export function roleLabel(id: string): string {
  return SUPPLIER_ROLES.find((r) => r.id === id)?.label ?? id;
}
