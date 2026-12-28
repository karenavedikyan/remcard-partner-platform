import type { ProfIActionId } from "./prof-i-permissions";

/** Prototype `partner/staff-rights.js` — single checklist for all staff-rights UIs. */
export type StaffRightsEmployer = "store" | "company" | "specialist";

export type StaffRightRow = {
  id: ProfIActionId;
  label: string;
  hint?: string;
  fresh?: boolean;
};

export const STAFF_RIGHT_GROUPS: ReadonlyArray<readonly [string, readonly StaffRightRow[]]> = [
  [
    "Клиенты и продажи",
    [
      { id: "clients", label: "Клиенты и сертификаты" },
      {
        id: "requests",
        label: "Заявки",
        hint: "Видеть и отвечать на заявки с сайта и на материалы",
        fresh: true,
      },
      {
        id: "orders",
        label: "Заказы",
        hint: "Переводить просчёты в заказы и отмечать выполненными. Включает «Цены и КП»",
        fresh: true,
      },
      {
        id: "quotes",
        label: "Цены и КП",
        hint: "Видеть просчёты и заказы, суммы в проектах, составлять и отправлять КП",
        fresh: true,
      },
      { id: "scan", label: "Сканирование" },
      { id: "sale", label: "Продажа и начисление" },
      { id: "own", label: "Свои операции" },
      {
        id: "appeal-branch",
        label: "Менять филиал у обращений",
        hint: "Переносить обращение на другой филиал организации в пределах своего доступа.",
      },
    ],
  ],
  [
    "Проекты",
    [
      {
        id: "projects",
        label: "Создавать проекты",
        hint: "Проект от имени компании, владелец видит его у себя",
        fresh: true,
      },
      {
        id: "projectsAll",
        label: "Все проекты компании",
        hint: "Видеть и вести чужие; без права только свои и порученные",
        fresh: true,
      },
    ],
  ],
  [
    "Расчёты с партнёрами",
    [
      { id: "ledger", label: "Просмотр взаиморасчётов" },
      { id: "cash", label: "Выдача наличных" },
      { id: "transfer", label: "Фиксация перевода" },
    ],
  ],
  [
    "Управление",
    [
      { id: "catalog", label: "Каталог" },
      { id: "terms", label: "Условия партнёрств" },
      { id: "team", label: "Доступы сотрудников" },
    ],
  ],
] as const;

export const STAFF_RIGHT_LABELS: Record<string, string> = Object.fromEntries(
  STAFF_RIGHT_GROUPS.flatMap(([, list]) => list.map((row) => [row.id, row.label])),
);

/** Server does not enforce these yet — do not offer them. Saved values are kept. */
const NOT_ENFORCED_YET = new Set<ProfIActionId>(["requests"]);

/** Stores have no project rights in the staff checklist. */
const HIDDEN_FOR_STORE = new Set<ProfIActionId>(["projects", "projectsAll"]);

/** У мастера нет просчётов дверей — право «Заказы» сотруднику не показываем. */
const HIDDEN_FOR_SPECIALIST = new Set<ProfIActionId>(["orders"]);

export function staffRightsEmployerFromPartnerType(
  partnerType?: "STORE" | "COMPANY" | "MASTER" | string | null,
): StaffRightsEmployer {
  if (partnerType === "STORE") return "store";
  if (partnerType === "MASTER") return "specialist";
  return "company";
}

export function staffRightAllowed(employer: StaffRightsEmployer, actionId: ProfIActionId): boolean {
  if (NOT_ENFORCED_YET.has(actionId)) return false;
  if (employer === "specialist" && HIDDEN_FOR_SPECIALIST.has(actionId)) return false;
  return employer !== "store" || !HIDDEN_FOR_STORE.has(actionId);
}

export type VisibleStaffRightGroup = readonly [string, readonly StaffRightRow[]];

export function visibleStaffRightGroups(employer: StaffRightsEmployer): VisibleStaffRightGroup[] {
  const out: VisibleStaffRightGroup[] = [];
  for (const [title, rows] of STAFF_RIGHT_GROUPS) {
    const visible = rows.filter((row) => staffRightAllowed(employer, row.id));
    if (visible.length) out.push([title, visible]);
  }
  return out;
}