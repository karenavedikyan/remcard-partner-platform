/** Client mirror of navigator `prof-i-permissions.ts` (contract 2026-12-23.1). */

export const PROF_I_PERMISSIONS_CONTRACT_VERSION = "2026-12-23.1";

export type ProfIActionId =
  | "clients"
  | "appeal-branch"
  | "scan"
  | "sale"
  | "own"
  | "ledger"
  | "cash"
  | "transfer"
  | "catalog"
  | "terms"
  | "team"
  | "projects"
  | "projectsAll"
  | "orders"
  | "requests"
  | "quotes";

export type ProfIPermissionFlags = {
  canManageLeads: boolean;
  canChangeAppealBranch: boolean;
  canManageCertificates: boolean;
  canActivateCertificates: boolean;
  canViewOwnOperations: boolean;
  canViewWallet: boolean;
  canPayBonusCash: boolean;
  canPayBonusTransfer: boolean;
  canManageCatalog: boolean;
  canManagePartnerships: boolean;
  canManageEmployees: boolean;
  canManageCrossRequests: boolean;
  canCreateProjects: boolean;
  canViewAllProjects: boolean;
  canManageOrders: boolean;
  canManageRequests: boolean;
  canViewQuotes: boolean;
};

const ALL_FLAG_KEYS: (keyof ProfIPermissionFlags)[] = [
  "canManageLeads",
  "canChangeAppealBranch",
  "canManageCertificates",
  "canActivateCertificates",
  "canViewOwnOperations",
  "canViewWallet",
  "canPayBonusCash",
  "canPayBonusTransfer",
  "canManageCatalog",
  "canManagePartnerships",
  "canManageEmployees",
  "canManageCrossRequests",
  "canCreateProjects",
  "canViewAllProjects",
  "canManageOrders",
  "canManageRequests",
  "canViewQuotes",
];

export const PROF_I_ACTION_TO_FLAG: Record<ProfIActionId, keyof ProfIPermissionFlags> = {
  clients: "canManageLeads",
  "appeal-branch": "canChangeAppealBranch",
  scan: "canManageCertificates",
  sale: "canActivateCertificates",
  own: "canViewOwnOperations",
  ledger: "canViewWallet",
  cash: "canPayBonusCash",
  transfer: "canPayBonusTransfer",
  catalog: "canManageCatalog",
  terms: "canManagePartnerships",
  team: "canManageEmployees",
  projects: "canCreateProjects",
  projectsAll: "canViewAllProjects",
  orders: "canManageOrders",
  requests: "canManageRequests",
  quotes: "canViewQuotes",
};

export const PROF_I_TEMPLATE_PRESETS: Record<
  string,
  { name: string; actionIds: ProfIActionId[] }
> = {
  sales: { name: "Продажи", actionIds: ["clients", "scan", "sale", "own"] },
  cashier: { name: "Касса", actionIds: ["scan", "sale", "own"] },
  manager: {
    name: "Управление",
    actionIds: ["clients", "appeal-branch", "scan", "sale", "own", "ledger", "catalog", "terms", "team"],
  },
  finance: { name: "Бухгалтер / просмотр расчётов", actionIds: ["ledger"] },
  payout: { name: "Ответственный за выплаты", actionIds: ["ledger", "cash", "transfer"] },
  viewer: { name: "Наблюдатель", actionIds: ["own"] },
  blank: { name: "Настроить с нуля", actionIds: [] },
};

function emptyFlags(): ProfIPermissionFlags {
  return {
    canManageLeads: false,
    canChangeAppealBranch: false,
    canManageCertificates: false,
    canActivateCertificates: false,
    canViewOwnOperations: false,
    canViewWallet: false,
    canPayBonusCash: false,
    canPayBonusTransfer: false,
    canManageCatalog: false,
    canManagePartnerships: false,
    canManageEmployees: false,
    canManageCrossRequests: false,
    canCreateProjects: false,
    canViewAllProjects: false,
    canManageOrders: false,
    canManageRequests: false,
    canViewQuotes: false,
  };
}

export function flagsFromActionIds(actionIds: ProfIActionId[]): ProfIPermissionFlags {
  const flags = emptyFlags();
  for (const id of actionIds) {
    const key = PROF_I_ACTION_TO_FLAG[id];
    if (key) flags[key] = true;
  }
  return normalizePermissionFlags(flags);
}

export function actionIdsFromFlags(flags: ProfIPermissionFlags): ProfIActionId[] {
  const out: ProfIActionId[] = [];
  for (const [id, key] of Object.entries(PROF_I_ACTION_TO_FLAG) as [
    ProfIActionId,
    keyof ProfIPermissionFlags,
  ][]) {
    if (flags[key]) out.push(id);
  }
  return out;
}

export function permissionLabelsFromFlags(flags: ProfIPermissionFlags): string[] {
  const labels: Record<ProfIActionId, string> = {
    clients: "Клиенты и рекомендации",
    "appeal-branch": "Менять филиал у обращений",
    scan: "Сканирование сертификатов",
    sale: "Продажа с начислением",
    own: "Свои операции",
    ledger: "Просмотр расчётов",
    cash: "Выплата наличными",
    transfer: "Выплата переводом",
    catalog: "Каталог",
    terms: "Условия партнёрств",
    team: "Управление командой",
    projects: "Создавать проекты",
    projectsAll: "Все проекты компании",
    orders: "Заказы",
    requests: "Заявки",
    quotes: "Цены и КП",
  };
  return actionIdsFromFlags(flags).map((id) => labels[id]);
}

export function permissionKeysPresentInJson(raw: unknown): Set<keyof ProfIPermissionFlags> {
  const keys = new Set<keyof ProfIPermissionFlags>();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return keys;
  const obj = raw as Record<string, unknown>;
  for (const key of ALL_FLAG_KEYS) {
    if (typeof obj[key] === "boolean") keys.add(key);
  }
  return keys;
}

export function applyClientPermissionPayload(
  existing: ProfIPermissionFlags,
  raw: unknown,
): ProfIPermissionFlags | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const present = permissionKeysPresentInJson(raw);
  if (present.size === 0) return null;
  const normalized = normalizePermissionFlags(raw as Partial<ProfIPermissionFlags>);
  const out = normalizePermissionFlags(existing);
  for (const key of ALL_FLAG_KEYS) {
    if (present.has(key)) out[key] = normalized[key];
  }
  return normalizePermissionFlags(out);
}

export function normalizePermissionFlags(
  input: Partial<ProfIPermissionFlags> | null | undefined,
): ProfIPermissionFlags {
  const base = emptyFlags();
  if (!input || typeof input !== "object") return base;
  for (const key of ALL_FLAG_KEYS) {
    if (typeof input[key] === "boolean") base[key] = input[key]!;
  }
  if (input.canViewWallet === false) {
    base.canViewWallet = false;
    base.canPayBonusCash = false;
    base.canPayBonusTransfer = false;
  } else {
    if (base.canPayBonusCash || base.canPayBonusTransfer) {
      base.canViewWallet = true;
    }
    if (!base.canViewWallet) {
      base.canPayBonusCash = false;
      base.canPayBonusTransfer = false;
    }
  }
  return base;
}

export function parsePermissionFlagsFromJson(raw: unknown): ProfIPermissionFlags | null {
  if (raw == null) return null;
  if (typeof raw !== "object") return null;
  return normalizePermissionFlags(raw as Partial<ProfIPermissionFlags>);
}

export function permissionSlice(employee: Partial<ProfIPermissionFlags>): ProfIPermissionFlags {
  return normalizePermissionFlags(employee);
}

export function flagsEqual(a: ProfIPermissionFlags, b: ProfIPermissionFlags): boolean {
  for (const key of ALL_FLAG_KEYS) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

export function toggleActionInSet(
  current: ProfIActionId[],
  actionId: ProfIActionId,
  enabled: boolean,
): ProfIActionId[] {
  const set = new Set(current);
  if (enabled) {
    set.add(actionId);
    if (actionId === "cash" || actionId === "transfer") set.add("ledger");
    if (actionId === "orders") set.add("quotes");
  } else {
    set.delete(actionId);
    if (actionId === "ledger") {
      set.delete("cash");
      set.delete("transfer");
    }
    if (actionId === "quotes") set.delete("orders");
  }
  return actionIdsFromFlags(flagsFromActionIds([...set]));
}

export type OrganizationPermissionTemplate = {
  id: string;
  name: string;
  permissions: ProfIPermissionFlags;
  createdAt: string;
};