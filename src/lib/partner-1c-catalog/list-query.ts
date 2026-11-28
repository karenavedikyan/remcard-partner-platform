import type { ModelStatusCode } from "./types";

export const PARTNER_CATALOG_DEFAULT_PAGE_SIZE = 40;

export type PartnerCatalogListQuery = {
  page: number;
  pageSize: number;
  q?: string;
  section?: string;
  group?: string;
  status?: ModelStatusCode | "";
  branchId?: string;
  lowMarkup?: boolean;
  sort?: string;
};

export function defaultPartnerCatalogListQuery(): PartnerCatalogListQuery {
  return {
    page: 1,
    pageSize: PARTNER_CATALOG_DEFAULT_PAGE_SIZE,
    q: "",
    section: "",
    group: "",
    status: "",
    branchId: "",
    lowMarkup: false,
    sort: "",
  };
}

/** Query params for GET /api/pro/organization/partner-products (navigator contract). */
export function partnerCatalogListSearchParams(
  query: PartnerCatalogListQuery,
): Record<string, string> {
  const out: Record<string, string> = {
    page: String(query.page),
    pageSize: String(query.pageSize),
  };
  const q = query.q?.trim();
  if (q) out.q = q;
  if (query.section?.trim()) out.section = query.section.trim();
  if (query.group?.trim()) out.group = query.group.trim();
  if (query.status) out.status = query.status;
  if (query.branchId?.trim()) out.branchId = query.branchId.trim();
  if (query.lowMarkup) out.lowMarkup = "1";
  if (query.sort?.trim()) out.sort = query.sort.trim();
  return out;
}

export function listQueryFromItemsUi(input: {
  q: string;
  sectionPath: string;
  status: ModelStatusCode | "";
  branch: string;
  low: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
}): PartnerCatalogListQuery {
  const [section, group = ""] = String(input.sectionPath || "").split("/");
  return {
    page: input.page ?? 1,
    pageSize: input.pageSize ?? PARTNER_CATALOG_DEFAULT_PAGE_SIZE,
    q: input.q,
    section,
    group,
    status: input.status,
    branchId: input.branch,
    lowMarkup: input.low,
    sort: input.sort ?? "",
  };
}