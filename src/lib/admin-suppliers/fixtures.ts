import type {
  AdminApproveBody,
  AdminRejectBody,
  AdminReviseBody,
  AdminRevokeBody,
  AdminSupplierDetailWire,
  AdminSupplierListItemWire,
  SupplierApplicationStatus,
} from "./types";

const list: AdminSupplierListItemWire[] = [
  {
    organizationId: "org-optovik",
    name: "Оптовик",
    supplierDisplayName: null,
    status: "PENDING",
    applicationSubmittedAt: "2026-10-28T10:12:00Z",
    isBootstrapSupplier: false,
    supplierRole: "regional",
    supplierRoleLabel: "Региональный поставщик",
    supplierGeo: "south",
    categories: [
      { category: "doors", categoryLabel: "Двери", approved: false },
      { category: "hardware", categoryLabel: "Фурнитура", approved: false },
    ],
  },
  {
    organizationId: "tandoor",
    name: "Оптовик",
    supplierDisplayName: "Тандор",
    status: "APPROVED",
    applicationSubmittedAt: "2026-09-12T08:00:00Z",
    isBootstrapSupplier: true,
    supplierRole: "maker",
    supplierRoleLabel: "Производитель",
    supplierGeo: "south",
    categories: [
      { category: "doors", categoryLabel: "Двери", approved: true },
      { category: "hardware", categoryLabel: "Фурнитура", approved: true },
      { category: "trim", categoryLabel: "Погонаж", approved: true },
    ],
  },
  {
    organizationId: "org-dubrava",
    name: "Дубрава М",
    status: "REVISED",
    applicationSubmittedAt: "2026-11-02T16:40:00Z",
    isBootstrapSupplier: false,
    supplierRole: "maker",
    supplierRoleLabel: "Производитель",
    supplierGeo: "south",
    categories: [{ category: "doors", categoryLabel: "Двери", approved: false }],
  },
  {
    organizationId: "org-sk",
    name: "Склад Юг",
    status: "REJECTED",
    applicationSubmittedAt: "2026-10-15T12:00:00Z",
    isBootstrapSupplier: false,
    supplierRole: "official",
    supplierRoleLabel: "Официальный дилер",
    supplierGeo: "ru",
    categories: [{ category: "hardware", categoryLabel: "Фурнитура", approved: false }],
  },
  {
    organizationId: "org-pn",
    name: "Павел Нечаев",
    status: "REVOKED",
    applicationSubmittedAt: "2026-09-20T09:30:00Z",
    isBootstrapSupplier: false,
    supplierRole: "service",
    supplierRoleLabel: "Услуги",
    supplierGeo: "city",
    categories: [{ category: "doors", categoryLabel: "Двери", approved: true }],
  },
];

const details = new Map<string, AdminSupplierDetailWire>(
  list.map((row) => [
    row.organizationId,
    {
      profile: {
        name: row.name,
        supplierDisplayName: row.supplierDisplayName ?? null,
        supplierRoleLabel: row.supplierRoleLabel,
        supplierRole: row.supplierRole,
        city: row.supplierGeo ?? null,
        description: "Демо-заявка из фикстуры.",
        brands: row.organizationId === "tandoor" ? "Tandoor" : null,
        geography: row.supplierGeo ?? null,
        terms: "оплата по счёту",
        question:
          row.status === "REVISED" ? "Приложите договор дистрибуции" : null,
        rejectReason:
          row.status === "REJECTED" ? "Нет подтверждающих документов" : null,
      },
      categories: Array.isArray(row.categories)
        ? row.categories.map((c) =>
            typeof c === "string"
              ? { category: c, categoryLabel: c, approved: false }
              : c,
          )
        : [],
      org: {
        organizationId: row.organizationId,
        publicId: row.organizationId.toUpperCase(),
        name: row.name,
        city: row.supplierGeo ?? null,
      },
      thresholds: {},
      audit: [{ at: row.applicationSubmittedAt, action: "submitted", actor: row.name }],
    },
  ]),
);

export function fixtureListAdminSuppliers(
  status?: SupplierApplicationStatus | "ALL",
): AdminSupplierListItemWire[] {
  if (!status || status === "ALL") return [...list];
  if (status === "APPROVED") {
    return list.filter((r) => r.status === "APPROVED" || r.status === "REVOKED");
  }
  return list.filter((r) => r.status === status);
}

export function fixtureAdminSupplierDetail(id: string): AdminSupplierDetailWire | null {
  return details.get(id) ?? null;
}

export function fixtureAdminSupplierAction(
  id: string,
  action: "approve" | "revise" | "reject" | "revoke" | "restore",
  payload?: AdminApproveBody | AdminReviseBody | AdminRejectBody | AdminRevokeBody,
): AdminSupplierDetailWire | null {
  const row = list.find((r) => r.organizationId === id);
  const detail = details.get(id);
  if (!row || !detail) return null;
  if (action === "approve") {
    row.status = "APPROVED";
    const body = payload as AdminApproveBody | undefined;
    detail.categories = detail.categories.map((c) => ({
      ...c,
      approved: body?.categories.some((x) => x.category === c.category && x.approved) ?? c.approved,
    }));
  }
  if (action === "revise") {
    row.status = "REVISED";
    detail.profile.question = (payload as AdminReviseBody).reason;
  }
  if (action === "reject") {
    row.status = "REJECTED";
    detail.profile.rejectReason = (payload as AdminRejectBody).reason;
  }
  if (action === "revoke") {
    row.status = "REVOKED";
    detail.profile.revokeReason = (payload as AdminRevokeBody).revokeReason;
  }
  if (action === "restore") {
    row.status = "APPROVED";
  }
  return detail;
}