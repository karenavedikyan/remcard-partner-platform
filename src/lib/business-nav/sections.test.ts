import { describe, expect, it } from "vitest";
import {
  businessNavMoreItems,
  businessPageTitleWithSection,
  COMPANY_DESKTOP_NAV,
  COMPANY_MOBILE_BOTTOM,
  STORE_DESKTOP_NAV,
  STORE_MOBILE_BOTTOM,
} from "./sections";

describe("business nav sections", () => {
  it("lists store owner menu: main block then secondary (lead desk order)", () => {
    expect(STORE_DESKTOP_NAV.map((i) => i.label)).toEqual([
      "Главная",
      "Клиенты",
      "Каталог",
      "Кошелёк",
      "Сканер",
      "Сертификаты",
      "Партнёры",
      "Калькулятор дверей",
      "Профиль",
    ]);
    expect(STORE_DESKTOP_NAV[4]?.navSectionStart).toBe(true);
  });

  it("inserts projects in main block and employees in more for company", () => {
    expect(COMPANY_DESKTOP_NAV.map((i) => i.label)).toEqual([
      "Главная",
      "Проекты",
      "Клиенты",
      "Каталог",
      "Кошелёк",
      "Сканер",
      "Сертификаты",
      "Партнёры",
      "Калькулятор дверей",
      "Сотрудники",
      "Профиль",
    ]);
    expect(COMPANY_DESKTOP_NAV[5]?.navSectionStart).toBe(true);
    expect(COMPANY_DESKTOP_NAV[9]?.href).toBe("/profile?section=team");
  });

  it("keeps store mobile bottom as first four main items", () => {
    expect(STORE_MOBILE_BOTTOM.map((i) => i.label)).toEqual([
      "Главная",
      "Клиенты",
      "Каталог",
      "Кошелёк",
    ]);
    expect(STORE_DESKTOP_NAV.map((i) => i.label)).not.toContain("Проекты");
  });

  it("uses company mobile bottom with four main items; rest in more sheet", () => {
    expect(COMPANY_MOBILE_BOTTOM.map((i) => i.label)).toEqual([
      "Главная",
      "Проекты",
      "Клиенты",
      "Каталог",
    ]);
    expect(businessNavMoreItems(COMPANY_DESKTOP_NAV, COMPANY_MOBILE_BOTTOM).map((i) => i.label)).toEqual([
      "Кошелёк",
      "Сканер",
      "Сертификаты",
      "Партнёры",
      "Калькулятор дверей",
      "Сотрудники",
      "Профиль",
    ]);
  });

  it("titles team deep link as Сотрудники", () => {
    expect(businessPageTitleWithSection("/profile", "team", COMPANY_DESKTOP_NAV)).toBe(
      "Сотрудники",
    );
    expect(businessPageTitleWithSection("/recommendations", null, STORE_DESKTOP_NAV)).toBe(
      "Сертификаты",
    );
  });
});