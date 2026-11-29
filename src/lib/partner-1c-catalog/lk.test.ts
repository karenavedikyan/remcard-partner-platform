import { describe, expect, it } from "vitest";
import { optovikFixtureProducts } from "./fixtures";
import {
  activeCount,
  apply,
  blank,
  catalogSectionFilterChoices,
  copy,
  itemsFromProducts,
  matched,
} from "./lk";
import { SECTION_ORDER } from "./constants";
import { itemOf } from "./lk-items";
import type { CatalogProductRaw } from "./types";

describe("catalogSectionFilterChoices", () => {
  it("lists all sections in order without counts", () => {
    expect(catalogSectionFilterChoices().map((c) => c.value)).toEqual(SECTION_ORDER);
    expect(catalogSectionFilterChoices().every((c) => c.label === c.value)).toBe(true);
    expect(SECTION_ORDER).not.toContain("Полы");
    expect(SECTION_ORDER[4]).toBe("Напольные покрытия");
  });
});

describe("server-backed section filter", () => {
  const laminateProduct = (): CatalogProductRaw => ({
    id: "lam-test",
    cat: "hardware",
    name: "Ламинат 33 кл.",
    price: 1350,
    unit: "м²",
    imgs: ["/catalog-fixture/p004-0.webp"],
    seller: "optovik",
    avail: "in",
  });

  it("heuristic section is Фурнитура for laminate without API section", () => {
    expect(itemOf(laminateProduct()).section).toBe("Фурнитура");
  });

  it("trustServerSectionFilter shows server page rows for section query", () => {
    const item = itemOf(laminateProduct());
    const st = copy({ ...blank(), section: "Напольные покрытия" });
    expect(apply([item], st).length).toBe(0);
    expect(apply([item], st, { trustServerSectionFilter: true }).length).toBe(1);
  });

  it("uses API catalogSection when present", () => {
    const item = itemOf({ ...laminateProduct(), catalogSection: "Напольные покрытия" });
    expect(item.section).toBe("Напольные покрытия");
    const st = copy({ ...blank(), section: "Напольные покрытия" });
    expect(apply([item], st).length).toBe(1);
  });
});

describe("partner-1c-catalog lk filters", () => {
  const items = itemsFromProducts(optovikFixtureProducts());

  it("AND across facets, OR within one property", () => {
    const st = copy({
      ...blank(),
      facets: { Цвет: ["Белый", "Снежно-белый"], Материал: ["МДФ"] },
    });
    const rows = apply(items, st);
    expect(rows.length).toBeGreaterThan(0);
    rows.forEach((r) => {
      const hit = matched(r.item, st);
      expect(hit.length).toBeGreaterThan(0);
      hit.forEach((sku) => {
        expect(sku.props.Материал).toBe("МДФ");
        expect(["Белый", "Снежно-белый"]).toContain(sku.props.Цвет);
      });
    });
  });

  it("search matches model name case-insensitively", () => {
    const st = copy({ ...blank(), q: "mona-58" });
    const rows = apply(items, st);
    expect(rows.some((r) => r.item.id === "p004")).toBe(true);
  });

  it("activeCount ignores sort and search q", () => {
    const st = copy({ ...blank(), q: "test", sort: "name", brand: ["Тандор"] });
    expect(activeCount(st)).toBe(1);
  });

  it("unknown stock is not treated as zero state", () => {
    const orderItem = items.find((i) => i.id === "p006");
    expect(orderItem).toBeTruthy();
    const unknown = orderItem!.skus.filter((k) => k.stock == null);
    expect(unknown.length).toBeGreaterThan(0);
    unknown.forEach((k) => expect(k.state).toBe("unknown"));
  });
});