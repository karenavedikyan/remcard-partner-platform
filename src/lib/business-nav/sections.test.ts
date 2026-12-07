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
  it("lists store owner menu in prototype order", () => {
    expect(STORE_DESKTOP_NAV.map((i) => i.label)).toEqual([
      "Главная",
      "Клиенты",
      "Сертификаты",
      "Сканер",
      "Каталог",
      "Калькулятор дверей",
      "Партнёры",
      "Кошелёк",
      "Профиль",
    ]);
  });

  it("inserts projects after home and employees between wallet and profile for company", () => {
    expect(COMPANY_DESKTOP_NAV.map((i) => i.label)).toEqual([
      "Главная",
      "Проекты",
      "Клиенты",
      "Сертификаты",
      "Сканер",
      "Каталог",
      "Калькулятор дверей",
      "Партнёры",
      "Кошелёк",
      "Сотрудники",
      "Профиль",
    ]);
    expect(COMPANY_DESKTOP_NAV[9]?.href).toBe("/profile?section=team");
  });

  it("keeps store mobile bottom without projects", () => {
    expect(STORE_MOBILE_BOTTOM.map((i) => i.label)).toEqual([
      "Главная",
      "Сканер",
      "Кошелёк",
      "Профиль",
    ]);
    expect(STORE_DESKTOP_NAV.map((i) => i.label)).not.toContain("Проекты");
  });

  it("uses company mobile bottom with projects and profile in more sheet", () => {
    expect(COMPANY_MOBILE_BOTTOM.map((i) => i.label)).toEqual([
      "Главная",
      "Проекты",
      "Сканер",
      "Кошелёк",
    ]);
    expect(businessNavMoreItems(COMPANY_DESKTOP_NAV, COMPANY_MOBILE_BOTTOM).map((i) => i.label)).toEqual([
      "Клиенты",
      "Сертификаты",
      "Каталог",
      "Калькулятор дверей",
      "Партнёры",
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
