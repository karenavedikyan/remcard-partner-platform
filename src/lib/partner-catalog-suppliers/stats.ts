import type { SupplierCatalogModel, SupplierCatalogSection } from "./types";

export type CatalogStatTile = {
  id: string;
  label: string;
  value: number;
  note: string;
};

export function catalogTilesByAddState(models: SupplierCatalogModel[]): CatalogStatTile[] {
  const total = models.length;
  const own = models.filter((m) => m.addState === "own").length;
  const free = models.filter((m) => m.addState === "free").length;
  const added = models.filter((m) => m.addState === "added").length;
  const skuTotal = models.reduce((a, m) => a + (m.variantsCount ?? m.skuCount ?? 0), 0);
  return [
    {
      id: "total",
      label: "В каталоге поставщика",
      value: total,
      note: skuTotal ? `${skuTotal} вариантов` : "модели поставщика",
    },
    {
      id: "own",
      label: "Уже есть у вас",
      value: own,
      note: "из вашей 1С — добавлять не нужно",
    },
    {
      id: "free",
      label: "Можно добавить",
      value: free,
      note: "этих моделей нет в вашем каталоге",
    },
    {
      id: "added",
      label: "Добавлено вами",
      value: added,
      note: added ? "на вашей странице — под заказ" : "пока ничего",
    },
  ];
}

export type SectionChip = SupplierCatalogSection & { selected?: boolean };

export function sectionChips(
  sections: SupplierCatalogSection[],
  selectedId: string,
): SectionChip[] {
  const allCount = sections.reduce((a, s) => a + s.count, 0);
  const head: SectionChip[] = [
    { id: "", label: "Все разделы", count: allCount, selected: selectedId === "" },
  ];
  return [
    ...head,
    ...sections.map((s) => ({
      ...s,
      selected: s.id === selectedId,
    })),
  ];
}