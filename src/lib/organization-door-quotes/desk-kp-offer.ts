import type { BuildOfferServicesInput } from "@/lib/doorCalculator/offer";
import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import {
  activeDoorGroups,
  groupHasPick,
  normalizeMainPicks,
  primaryLegacyModelFromMain,
  resolveCatalogModelForGroupPick,
  resolveCatalogModelForOpening,
  splitDoorGroupPick,
  type DoorMainPicks,
  type DoorOpeningPicks,
} from "@/lib/doorCalculator/door-main-picks";
import {
  shouldUsePerOpeningModelResolver,
} from "@/lib/doorCalculator/door-opening-models";
import type { DoorRateItem } from "@/lib/doorCalculator/partner-door-rates";
import type { DoorCatalogModel, DoorOpening, OfferPayload } from "@/lib/doorCalculator/types";
import { normalizeDoorOpening } from "@/lib/doorCalculator/install";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import { parseDoorWizardSessionState } from "@/lib/organization-door-quotes/wizard-state";

export const DOOR_QUOTE_DESK_KP_NO_CALC_MESSAGE =
  "Нет расчёта — документ собрать нельзя.";

export const DOOR_QUOTE_DESK_KP_BAD_STATE_MESSAGE =
  "Данные расчёта повреждены — документ собрать нельзя.";

function resolveMainPicks(
  session: DoorWizardSessionPayload,
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
): DoorMainPicks {
  if (session.main?.inter || session.main?.entry) return session.main;
  return normalizeMainPicks(
    null,
    {
      modelId: session.modelId,
      catalogColor: session.catalogColor,
      manual: session.manual,
    },
    openings,
    catalog,
  );
}

function resolveLegacyManual(
  main: DoorMainPicks,
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
  session: DoorWizardSessionPayload,
) {
  if (session.main?.inter || session.main?.entry) {
    return primaryLegacyModelFromMain(main, openings, catalog).manual;
  }
  return session.manual ?? { on: false, name: "", maker: "" };
}

function resolveCurModel(
  openings: DoorOpening[],
  main: DoorMainPicks,
  manual: { on: boolean; name: string; maker: string },
  modelId: string | null,
  catalogColor: string | null,
  catalog: DoorCatalogModel[],
): DoorCatalogModel | null {
  if (splitDoorGroupPick(openings)) {
    const g = activeDoorGroups(openings).find((key) => groupHasPick(main[key]));
    if (!g) return null;
    return resolveCatalogModelForGroupPick(main[g], catalog, g);
  }
  if (manual.on) {
    return {
      id: "manual",
      manual: true,
      name: manual.name || "Модель вне каталога",
      maker: manual.maker || "Производитель не указан",
      price: 0,
      blades: null,
    };
  }
  const base = catalog.find((x) => x.id === modelId) ?? null;
  if (!base) return null;
  if (catalogColor) return { ...base, color: catalogColor };
  return base;
}

function servicesInputFromSession(
  session: DoorWizardSessionPayload,
  installIncluded: boolean,
  rateItems: DoorRateItem[],
): BuildOfferServicesInput | null {
  const svc = session.services;
  if (!installIncluded || !rateItems.length || !svc) return null;
  return {
    addons: svc.addons,
    customLines: svc.customLines,
    overrides: svc.priceOverrides,
    adjMode: svc.adjMode,
    adjPct: svc.adjPct,
    adjShowSeparate: svc.adjShowSeparate,
  };
}

export function buildDoorQuoteDeskKpOfferPayload(input: {
  state: Record<string, unknown>;
  catalog: DoorCatalogModel[];
  rateItems: DoorRateItem[];
  client?: { client: string; phone: string; address: string };
}): OfferPayload | null {
  const session = parseDoorWizardSessionState(input.state);
  if (!session?.openings?.length) return null;

  const openings = session.openings.map(normalizeDoorOpening);
  const catalog = input.catalog;
  const main = resolveMainPicks(session, openings, catalog);
  const legacy = primaryLegacyModelFromMain(main, openings, catalog);
  const manual = resolveLegacyManual(main, openings, catalog, session);
  const modelId = legacy.modelId;
  const catalogColor = legacy.catalogColor;
  const openingPicks: DoorOpeningPicks = { ...(session.openingPicks ?? {}) };

  const curModel = resolveCurModel(
    openings,
    main,
    manual,
    modelId,
    catalogColor,
    catalog,
  );
  const calcMode = session.calcMode ?? "doors_only";
  const installOnly = calcMode === "install_only";
  const doorsAndInstallGoods = calcMode === "doors_and_install";
  const installIncluded = calcMode !== "doors_only";
  const perOpeningResolve = shouldUsePerOpeningModelResolver(openings, openingPicks);

  if (splitDoorGroupPick(openings)) {
    if (!activeDoorGroups(openings).some((key) => groupHasPick(main[key]))) {
      return null;
    }
  } else if (!curModel && !manual.on) {
    return null;
  }

  const modelForOpening = (o: DoorOpening) =>
    resolveCatalogModelForOpening(o, openings, catalog, main, curModel, openingPicks);

  const obj = input.client
    ? { ...input.client }
    : { ...session.obj };

  return buildOfferPayload(
    openings,
    curModel,
    session.prices,
    session.disc ?? "",
    session.share ?? true,
    obj,
    session.accessoryPicks ?? {},
    doorsAndInstallGoods,
    installOnly,
    input.rateItems,
    servicesInputFromSession(session, installIncluded, input.rateItems),
    undefined,
    perOpeningResolve ? modelForOpening : undefined,
  );
}