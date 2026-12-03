import { STORE_CATEGORY_LABELS } from "@/lib/store-categories";
import type {
  PartnerSupplierListItemWire,
  SupplierCatalogModelWire,
  SupplierCatalogSection,
  SupplierConditionsWire,
} from "./types";

export type CategoryChip = {
  id: string;
  label: string;
  count: number;
};

const FALLBACK_CATEGORY_LABEL = "Другое";

/** Русское название категории из справочника; код без названия не показываем. */
export function supplierCategoryDisplayLabel(category: string): string {
  const key = (typeof category === "string" ? category : String(category ?? "")).trim();
  if (!key) return FALLBACK_CATEGORY_LABEL;
  const fromDict = STORE_CATEGORY_LABELS[key];
  if (fromDict) return fromDict;
  if (/[а-яА-ЯёЁ]/.test(key)) return key;
  return FALLBACK_CATEGORY_LABEL;
}

export function categoryChipsFromSuppliers(suppliers: PartnerSupplierListItemWire[]): CategoryChip[] {
  const counts = new Map<string, number>();
  for (const s of suppliers) {
    for (const cat of s.approvedCategories) {
      const id = cat.trim();
      if (!id) continue;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  const chips: CategoryChip[] = [{ id: "", label: "Все", count: suppliers.length }];
  for (const [id, count] of [...counts.entries()].sort((a, b) =>
    supplierCategoryDisplayLabel(a[0]).localeCompare(supplierCategoryDisplayLabel(b[0]), "ru"),
  )) {
    chips.push({ id, label: supplierCategoryDisplayLabel(id), count });
  }
  return chips;
}

export function filterSuppliersByCategory(
  suppliers: PartnerSupplierListItemWire[],
  categoryId: string,
): PartnerSupplierListItemWire[] {
  if (!categoryId) return suppliers;
  return suppliers.filter((s) => s.approvedCategories.includes(categoryId));
}

export function freeModelsCount(item: PartnerSupplierListItemWire): number {
  return Math.max(0, item.catalogModelsCount - item.alreadyYoursCount - item.addedCount);
}

export function sectionChipsFromModels(
  models: SupplierCatalogModelWire[],
  selectedSection: string,
): (SupplierCatalogSection & { selected: boolean })[] {
  const counts = new Map<string, number>();
  for (const m of models) {
    counts.set(m.section, (counts.get(m.section) ?? 0) + 1);
  }
  const sections: SupplierCatalogSection[] = [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "ru"))
    .map(([label, count]) => ({ id: label, label, count }));
  const total = models.length;
  return [
    { id: "", label: "Все разделы", count: total, selected: selectedSection === "" },
    ...sections.map((s) => ({ ...s, selected: s.id === selectedSection })),
  ];
}

export function filterCatalogModels(
  models: SupplierCatalogModelWire[],
  opts: { section?: string; freshOnly?: boolean },
): SupplierCatalogModelWire[] {
  let rows = models;
  if (opts.section) {
    rows = rows.filter((m) => m.section === opts.section);
  }
  if (opts.freshOnly) {
    rows = rows.filter((m) => m.addState !== "own");
  }
  return rows;
}

export function conditionsRows(
  conditions: SupplierConditionsWire | null | undefined,
): { key: string; value: string }[] {
  if (!conditions) return [];
  const map: [keyof SupplierConditionsWire, string][] = [
    ["geography", "География"],
    ["delivery", "Поставка"],
    ["payment", "Оплата"],
    ["minimumOrder", "Минимальный заказ"],
  ];
  return map
    .map(([k, label]) => {
      const v = conditions[k];
      return v ? { key: label, value: String(v) } : null;
    })
    .filter(Boolean) as { key: string; value: string }[];
}

/** Контакты/склад из карточки поставщика — без реквизитов. */
export function supplierContactRows(
  item: Pick<
    PartnerSupplierListItemWire,
    "contactName" | "phone" | "email" | "site" | "address" | "hours"
  >,
): { key: string; value: string }[] {
  const rows: { key: string; value: string }[] = [];
  const contact = [item.contactName, item.phone, item.email, item.site]
    .map((x) => x?.trim())
    .filter(Boolean)
    .join(" · ");
  if (contact) rows.push({ key: "Контакты", value: contact });
  if (item.address?.trim()) rows.push({ key: "Адрес", value: item.address.trim() });
  if (item.hours?.trim()) rows.push({ key: "Часы", value: item.hours.trim() });
  return rows;
}
