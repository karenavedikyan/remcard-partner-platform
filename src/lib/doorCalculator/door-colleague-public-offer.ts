import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import { parseDoorWizardSessionState } from "@/lib/organization-door-quotes/wizard-state";
import type { PublicDoorColleagueGetResponse } from "@/lib/organization-door-colleagues/types";

function modelForOpening(
  catalog: DoorCatalogModel[],
  modelId: string | null | undefined,
): DoorCatalogModel | null {
  if (!modelId) return null;
  return catalog.find((m) => m.id === modelId) ?? null;
}

/** КП для просмотра коллегой по сохранённому state (без закупки и прибыли). */
export function doorColleaguePublicOfferPayload(
  data: Pick<PublicDoorColleagueGetResponse, "state" | "showPrices" | "total">,
  catalog: DoorCatalogModel[],
): OfferPayload | null {
  const session = parseDoorWizardSessionState(data.state);
  if (!session) return null;

  const installOnly = session.calcMode === "install_only";
  const installIncluded = session.calcMode !== "doors_only";
  const services = session.services;
  const primaryModel = modelForOpening(catalog, session.modelId);

  const obj = data.showPrices
    ? session.obj
    : { client: "", phone: "", address: session.obj.address ?? "" };

  const payload = buildOfferPayload(
    session.openings,
    primaryModel,
    session.prices ?? {},
    session.disc ?? "",
    Boolean(session.share),
    obj,
    session.accessoryPicks ?? {},
    session.calcMode === "doors_and_install",
    installOnly,
    [],
    installIncluded && services
      ? {
          addons: services.addons ?? {},
          customLines: services.customLines ?? [],
          overrides: services.priceOverrides ?? {},
          adjMode: services.adjMode ?? "discount",
          adjPct: services.adjPct ?? "",
          adjShowSeparate: Boolean(services.adjShowSeparate),
        }
      : null,
  );

  if (!data.showPrices) {
    const goodsBase = payload.goods ?? { sum: 0, total: 0, none: 0, disc: 0, discAmount: 0 };
    const zeroServices = payload.services
      ? {
          ...payload.services,
          rows: payload.services.rows.map((row) => ({
            ...row,
            price: null,
            sum: 0,
          })),
          total: 0,
          sum: 0,
          adjAmount: 0,
        }
      : payload.services;
    return {
      ...payload,
      rows: payload.rows.map((row) => [row[0], row[1], null] as [string, number, number | null]),
      goods: {
        ...goodsBase,
        total: 0,
        sum: 0,
        disc: 0,
        discAmount: 0,
      },
      services: zeroServices,
      grandTotal: data.total ?? 0,
    };
  }

  if (data.total != null && Number.isFinite(data.total)) {
    return { ...payload, grandTotal: data.total };
  }
  return payload;
}