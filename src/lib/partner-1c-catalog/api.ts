import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import { remcardFetch } from "@/lib/api-client";
import { buildPartnerModels, defaultPublicationState, type PublicationState } from "./models";
import { optovikFixtureProducts } from "./fixtures";
import { isPartnerCatalogOwner } from "./gate";
import { partner1cCatalogFeatureEnabled } from "./constants";
import type { PartnerCatalogModel } from "./types";
import { demoCatalogBranches } from "./demo-branches";
import type { CatalogBranch } from "./branches";
import { catalogBranchesFromNavigator } from "./branches";
import { adaptNavigatorCabinetList } from "./navigator-adapter";
import {
  adaptNavigatorCabinetModelDetail,
  partnerCatalogModelFromFixture,
} from "./navigator-model-detail";
import type {
  NavigatorCabinetListMeta,
  NavigatorCabinetListResponse,
  NavigatorCabinetModelDetail,
  NavigatorCatalogAccessResponse,
} from "./navigator-types";
import {
  catalogUiAccessFromNavigator,
  emptyCatalogListUiAccess,
  type CatalogListUiAccess,
} from "./catalog-access";
import {
  fetchPartnerCatalogAccessUpstream,
  fetchPartnerCatalogListUpstream,
} from "./partner-catalog-server";
import {
  accessDeniedNotice,
  catalogUpstreamFailureNotice,
  demoCatalogNotice,
  emptyCatalogNotice,
  type PartnerCatalogLoadNotice,
  type PartnerCatalogSource,
} from "./snapshot-load";
import {
  defaultPartnerCatalogListQuery,
  partnerCatalogListSearchParams,
  type PartnerCatalogListQuery,
} from "./list-query";

export type PartnerCatalogListMeta = {
  totalModels: number;
  totalVariants: number | null;
  page: number;
  pageSize: number;
  hasMore: boolean;
  counts: NavigatorCabinetListMeta["counts"];
};

export type PartnerCatalogSnapshot = {
  models: PartnerCatalogModel[];
  publication: PublicationState;
  branches: CatalogBranch[];
  manage: boolean;
  priceType: string;
  access?: CatalogListUiAccess;
  source: PartnerCatalogSource;
  notice?: PartnerCatalogLoadNotice | null;
  listMeta?: PartnerCatalogListMeta | null;
  organizationId?: string | null;
  /** Legacy alias for real navigator data. */
  sourceLegacy?: "fixture" | "navigator";
};

const demoBranches = demoCatalogBranches();
const demoPublication = defaultPublicationState(demoBranches.map((b) => b.id));

function listMetaFromDto(
  dto: NavigatorCabinetListResponse,
  query: PartnerCatalogListQuery,
): PartnerCatalogListMeta {
  const meta = dto.meta;
  const modelsOnPage = dto.models?.length ?? 0;
  const totalModels = meta?.totalModels ?? modelsOnPage;
  const page = meta?.page ?? query.page;
  const pageSize = meta?.pageSize ?? query.pageSize;
  const hasMore =
    meta?.hasMore ??
    (totalModels > page * pageSize || modelsOnPage >= pageSize);
  const counts = meta?.counts ?? {
    live: 0,
    hidden: 0,
    nophoto: 0,
    noprice: 0,
    placeholder: 0,
  };
  return {
    totalModels,
    totalVariants: meta?.totalVariants ?? null,
    page,
    pageSize,
    hasMore,
    counts,
  };
}

function emptyRealSnapshot(input: {
  proContext: ProContextSnapshot | null;
  access: NavigatorCatalogAccessResponse;
  uiAccess: CatalogListUiAccess;
  notice: PartnerCatalogLoadNotice;
  branches?: CatalogBranch[];
}): PartnerCatalogSnapshot {
  const branches = input.branches ?? catalogBranchesFromNavigator([]);
  const manage = isPartnerCatalogOwner(input.proContext);
  return {
    models: [],
    publication: defaultPublicationState(branches.map((b) => b.id)),
    branches,
    manage,
    priceType: "РРЦ Тандор",
    access: input.uiAccess,
    source: "real",
    sourceLegacy: "navigator",
    notice: input.notice,
    listMeta: {
      totalModels: 0,
      totalVariants: 0,
      page: 1,
      pageSize: defaultPartnerCatalogListQuery().pageSize,
      hasMore: false,
      counts: { live: 0, hidden: 0, nophoto: 0, noprice: 0, placeholder: 0 },
    },
    organizationId: input.access.organizationId ?? null,
  };
}

/** Fixture snapshot — used when feature flag is off (demo only). */
export function fetchPartnerCatalogSnapshot(
  proContext: ProContextSnapshot | null,
): PartnerCatalogSnapshot {
  const products = optovikFixtureProducts();
  const models = buildPartnerModels(products);
  const manage = isPartnerCatalogOwner(proContext);
  const access = emptyCatalogListUiAccess("fixture");
  access.canSeeOwnerEconomics = manage;
  const variantCount = models.reduce((a, m) => a + m.skus.length, 0);
  return {
    models,
    publication: demoPublication,
    branches: demoBranches,
    manage,
    priceType: "РРЦ Тандор",
    access,
    source: "fixture",
    sourceLegacy: "fixture",
    notice: demoCatalogNotice(),
    listMeta: {
      totalModels: models.length,
      totalVariants: variantCount,
      page: 1,
      pageSize: models.length,
      hasMore: false,
      counts: { live: 18, hidden: 2, nophoto: 0, noprice: 0, placeholder: 0 },
    },
    organizationId: proContext?.organization?.id ?? null,
  };
}

export type FetchPartnerCatalogLiveOptions = {
  listQuery?: PartnerCatalogListQuery;
};

/** Server: navigator API — demo only when flag off; no silent fallback when flag on. */
export async function fetchPartnerCatalogSnapshotLive(
  proContext: ProContextSnapshot | null,
  cookieHeader?: string | null,
  options: FetchPartnerCatalogLiveOptions = {},
): Promise<PartnerCatalogSnapshot> {
  const query = options.listQuery ?? defaultPartnerCatalogListQuery();

  if (!partner1cCatalogFeatureEnabled()) {
    return fetchPartnerCatalogSnapshot(proContext);
  }

  const accessResult = await fetchPartnerCatalogAccessUpstream(cookieHeader);
  if (!accessResult.ok) {
    if (accessResult.status === 403) {
      let accessDto: NavigatorCatalogAccessResponse = {
        enabled: true,
        canAccess: false,
        code: "FORBIDDEN",
      };
      try {
        const parsed = JSON.parse(accessResult.message) as NavigatorCatalogAccessResponse;
        if (typeof parsed === "object" && parsed !== null) accessDto = { ...accessDto, ...parsed };
      } catch {
        accessDto.error = accessResult.message.trim() || undefined;
      }
      const uiAccess = catalogUiAccessFromNavigator(accessDto, proContext, query.branchId ?? "");
      return emptyRealSnapshot({
        proContext,
        access: accessDto,
        uiAccess,
        notice: accessDeniedNotice(accessDto),
      });
    }
    return catalogLoadErrorSnapshot(
      proContext,
      catalogUpstreamFailureNotice(accessResult),
    );
  }

  const access = accessResult.data;
  const uiAccess = catalogUiAccessFromNavigator(access, proContext, query.branchId ?? "");
  const organizationId = access.organizationId?.trim() || null;

  if (!uiAccess.canOpenWorkspace) {
    return emptyRealSnapshot({
      proContext,
      access,
      uiAccess,
      notice: accessDeniedNotice(access),
    });
  }

  const listResult = await fetchPartnerCatalogListUpstream(cookieHeader, query);
  if (!listResult.ok) {
    return catalogLoadErrorSnapshot(
      proContext,
      catalogUpstreamFailureNotice(listResult, organizationId ?? undefined),
    );
  }

  const list = listResult.data;

  try {
    if (!list.models?.length) {
      const isFiltered =
        Boolean(query.q?.trim()) ||
        Boolean(query.section) ||
        Boolean(query.group) ||
        Boolean(query.status) ||
        Boolean(query.branchId) ||
        query.lowMarkup ||
        query.page > 1;

      if (isFiltered) {
        const branches = catalogBranchesFromNavigator(list.meta?.branches ?? []);
        const snap = adaptNavigatorCabinetList(
          {
            models: [],
            meta: list.meta ?? {
              counts: { live: 0, hidden: 0, nophoto: 0, noprice: 0, placeholder: 0 },
              branches: [],
              isOwner: false,
            },
            settings: list.settings,
          },
          { proContext, access, branchFilter: query.branchId },
        );
        return snapshotForAudience({
          ...snap,
          source: "real",
          sourceLegacy: "navigator",
          notice: null,
          listMeta: listMetaFromDto(list, query),
          organizationId,
        });
      }

      return emptyRealSnapshot({
        proContext,
        access,
        uiAccess,
        notice: emptyCatalogNotice(organizationId ?? undefined),
        branches: catalogBranchesFromNavigator(list.meta?.branches ?? []),
      });
    }

    const snap = adaptNavigatorCabinetList(list, {
      proContext,
      access,
      branchFilter: query.branchId,
    });
    return snapshotForAudience({
      ...snap,
      source: "real",
      sourceLegacy: "navigator",
      notice: null,
      listMeta: listMetaFromDto(list, query),
      organizationId,
    });
  } catch {
    return catalogLoadErrorSnapshot(
      proContext,
      catalogUpstreamFailureNotice(
        { status: 500, message: "Сбой при обработке ответа каталога", configured: true },
        organizationId ?? undefined,
      ),
    );
  }
}

function catalogLoadErrorSnapshot(
  proContext: ProContextSnapshot | null,
  notice: PartnerCatalogLoadNotice,
): PartnerCatalogSnapshot {
  const manage = isPartnerCatalogOwner(proContext);
  return {
    models: [],
    publication: defaultPublicationState(demoBranches.map((b) => b.id)),
    branches: demoBranches,
    manage,
    priceType: "РРЦ Тандор",
    access: emptyCatalogListUiAccess("error"),
    source: "real",
    sourceLegacy: "navigator",
    notice,
    listMeta: null,
    organizationId: proContext?.organization?.id ?? null,
  };
}

/** Employee / public views must not receive cost fields. */
export function stripCostFromModels(models: PartnerCatalogModel[]): PartnerCatalogModel[] {
  return models.map((m) => ({ ...m, cost: null }));
}

export function snapshotForAudience(
  snap: PartnerCatalogSnapshot,
): PartnerCatalogSnapshot {
  if (snap.manage) return snap;
  return {
    ...snap,
    models: stripCostFromModels(snap.models),
    access: snap.access
      ? { ...snap.access, canSeeOwnerEconomics: false }
      : emptyCatalogListUiAccess("fixture"),
  };
}

/** Client/server: model detail from navigator; fixture only when flag off or request fails. */
export async function fetchPartnerCatalogModelDetail(
  modelId: string,
  manage: boolean,
): Promise<PartnerCatalogModel | null> {
  if (!partner1cCatalogFeatureEnabled()) {
    return partnerCatalogModelFromFixture(modelId);
  }
  try {
    const dto = await remcardFetch<NavigatorCabinetModelDetail>(
      `/api/pro/organization/partner-products/models/${encodeURIComponent(modelId)}`,
    );
    return adaptNavigatorCabinetModelDetail(dto, { manage });
  } catch {
    return null;
  }
}

const OWNER_ONLY_JSON_KEYS = new Set([
  "purchasePrice",
  "markup",
  "internalPrices",
  "cost",
  "owner",
]);

/** Guard: employee snapshots/responses must not contain owner economics fields. */
export function assertNoOwnerEconomicsInValue(value: unknown, path = ""): void {
  if (value == null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((child, i) => assertNoOwnerEconomicsInValue(child, `${path}[${i}]`));
    return;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (
      OWNER_ONLY_JSON_KEYS.has(key) &&
      child !== null &&
      child !== undefined &&
      child !== false
    ) {
      throw new Error(`Forbidden field "${key}" at ${path || "root"}`);
    }
    assertNoOwnerEconomicsInValue(child, path ? `${path}.${key}` : key);
  }
}

/** Browser: reload catalog list with server-side filters. */
export async function fetchPartnerCatalogListClient(
  query: PartnerCatalogListQuery,
  audience: { manage: boolean },
): Promise<PartnerCatalogSnapshot> {
  const access = await remcardFetch<NavigatorCatalogAccessResponse>(
    "/api/pro/organization/partner-products/access",
  );
  const uiAccess = catalogUiAccessFromNavigator(access, null, query.branchId ?? "");
  const organizationId = access.organizationId?.trim() || null;

  if (!uiAccess.canOpenWorkspace) {
    const branches = catalogBranchesFromNavigator([]);
    return {
      models: [],
      publication: defaultPublicationState(branches.map((b) => b.id)),
      branches,
      manage: Boolean(access.isOwner),
      priceType: "РРЦ Тандор",
      access: uiAccess,
      source: "real",
      sourceLegacy: "navigator",
      notice: accessDeniedNotice(access),
      listMeta: null,
      organizationId,
    };
  }

  const list = await remcardFetch<NavigatorCabinetListResponse>(
    "/api/pro/organization/partner-products",
    { searchParams: partnerCatalogListSearchParams(query) },
  );

  let snap = adaptNavigatorCabinetList(list, {
    proContext: null,
    access,
    branchFilter: query.branchId,
  });
  snap = { ...snap, manage: audience.manage || Boolean(access.isOwner) };

  return snapshotForAudience({
    ...snap,
    source: "real",
    sourceLegacy: "navigator",
    notice: null,
    listMeta: listMetaFromDto(list, query),
    organizationId,
  });
}