// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "./variants";
import {
  cabinetVariantLinkHrefs,
  cabinetVariantMainActionHref,
  cabinetVariantNavItem,
} from "./nav-keys";
import { DOORS_CALCULATOR_HREF } from "@/lib/door-calculator/access";
import { pathnameHasAppPage } from "./app-page-routes";
import { PARTNER_LEADS_HREF, PARTNER_STAGE_ORDERS_NEW_HREF } from "./routes";

describe("cabinet variant nav hrefs", () => {
  it.each(DRAWN_CABINET_VARIANT_IDS)(
    "%s: main, menu, pins and more links resolve to app pages",
    (id) => {
      const variant = CABINET_VARIANTS[id];
      for (const href of cabinetVariantLinkHrefs(variant)) {
        expect(pathnameHasAppPage(href), `missing page for ${href} (${id})`).toBe(true);
      }
    },
  );

  it("c1 routes → projects; c2–c5 routes → orders", () => {
    expect(cabinetVariantNavItem("routes", CABINET_VARIANTS.c1).href).toBe("/projects");
    expect(cabinetVariantNavItem("routes", CABINET_VARIANTS.c2).href).toBe("/orders");
    expect(cabinetVariantNavItem("routes", CABINET_VARIANTS.c5).href).toBe("/orders");
  });

  it("lead → clients requests desk", () => {
    expect(cabinetVariantNavItem("lead", CABINET_VARIANTS.m3).href).toBe(PARTNER_LEADS_HREF);
    expect(PARTNER_LEADS_HREF).toBe("/clients?desk=requests");
  });

  it.each(["m3", "k2"] as const)(
    "%s calc nav label matches prototype (href stays doors calculator)",
    (id) => {
      const calc = cabinetVariantNavItem("calc", CABINET_VARIANTS[id]);
      expect(calc.label).toBe("Калькулятор дверей");
      expect(calc.href).toBe(DOORS_CALCULATOR_HREF);
    },
  );

  it("calc label and icons match prototype", () => {
    const calc = cabinetVariantNavItem("calc", CABINET_VARIANTS.c2);
    expect(calc.label).toBe("Калькулятор");
    expect(calc.icon).toBe("calculator");
    expect(cabinetVariantNavItem("routes", CABINET_VARIANTS.c2).icon).toBe("clipboardList");
    expect(cabinetVariantNavItem("routes", CABINET_VARIANTS.c5).icon).toBe("mapPin");
    expect(cabinetVariantNavItem("routes", CABINET_VARIANTS.c1).icon).toBe("route");
  });

  it("c3 pin new and main new-order actions → /orders/new", () => {
    expect(cabinetVariantNavItem("new", CABINET_VARIANTS.c3).href).toBe(
      PARTNER_STAGE_ORDERS_NEW_HREF,
    );
    expect(cabinetVariantMainActionHref(CABINET_VARIANTS.c2)).toBe(PARTNER_STAGE_ORDERS_NEW_HREF);
  });

  it("/orders/new is registered as an app page", () => {
    expect(pathnameHasAppPage(PARTNER_STAGE_ORDERS_NEW_HREF)).toBe(true);
  });
});