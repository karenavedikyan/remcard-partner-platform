import type { ProfNotificationItem } from "@/lib/prof-notifications";
import type { OwnDirectionKind } from "@/lib/types";

/** Prototype `direction-options.js` — navigator explainer (store/specialist wording). */
export const OWN_DIRECTION_NAVIGATOR_EXPLANATION =
  "Клиенты в навигаторе ремонта на remcard.ru выбирают партнёров для каждого этапа. Укажите свою специализацию и этапы, на которых вы выполняете работы или предлагаете товары: так клиент сможет найти вас в нужный момент.";

/** Company wizard variant (same proto family, omits «товары» in the second clause). */
export const OWN_DIRECTION_NAVIGATOR_EXPLANATION_COMPANY =
  "Клиенты в навигаторе ремонта на remcard.ru выбирают партнёров для каждого этапа. Укажите направления и этапы, на которых вы выполняете работы: так клиент сможет найти вас в нужный момент.";

export const OWN_DIRECTION_CUSTOM_SUMMARY_PRODUCT = "Не нашли свою категорию?";
export const OWN_DIRECTION_CUSTOM_SUMMARY_SERVICE = "Не нашли свою категорию?";
export const OWN_DIRECTION_CUSTOM_SUMMARY_STAGE = "Не нашли свой этап?";

/** Prototype custom-direction hint after save (production; not the demo disclaimer). */
export const OWN_DIRECTION_CUSTOM_AFTER_SAVE_HINT =
  "Добавьте свой вариант и выберите его. После сохранения платформа автоматически добавит новое название в общий справочник, чтобы другие партнёры тоже могли его найти.";

/** Prototype `direction-options.js` — after adding a custom direction in the picker. */
export const OWN_ADDED_NOTE =
  "Добавлено. Уже видно в профиле и приглашениях. Название проверит администратор — пришлём уведомление.";

export function ownMatchedCatalogNotice(kind: OwnDirectionKind, label: string): string {
  if (kind === "PRODUCT") {
    return `Такой товар уже есть в списке: «${label}». Выбрали его.`;
  }
  return `Такая специальность уже есть в списке: «${label}». Выбрали её.`;
}

export type OwnDirectionNoticeOutcome =
  | "PENDING"
  | "APPROVED"
  | "RENAMED"
  | "MERGED"
  | "REJECTED";

export function ownDirectionGroupNoun(kind: OwnDirectionKind): string {
  return kind === "PRODUCT" ? "категория товаров" : "работа или услуга";
}

export function ownDirectionInboxTitle(outcome: OwnDirectionNoticeOutcome): string {
  switch (outcome) {
    case "PENDING":
      return "Ваш вариант на проверке";
    case "APPROVED":
      return "Вид работ подтверждён";
    case "RENAMED":
      return "Название уточнено";
    case "MERGED":
      return "Совпадение со справочником";
    case "REJECTED":
      return "Вариант не добавлен в справочник";
    default:
      return "Виды работ";
  }
}

export function ownDirectionInboxBody(input: {
  outcome: OwnDirectionNoticeOutcome;
  partnerWrittenName: string;
  catalogName?: string;
  rejectReason?: string;
}): string {
  const written = input.partnerWrittenName.trim();
  const catalog = (input.catalogName ?? written).trim();
  switch (input.outcome) {
    case "PENDING":
      return `Вариант «${written}» сохранён в профиле и отправлен администратору. Метка «на проверке» снимется после решения. ${OWN_DIRECTION_CUSTOM_AFTER_SAVE_HINT}`;
    case "APPROVED":
      return `«${catalog}» появится в общем справочнике. В профиле ничего не меняется, метка «на проверке» снимается.`;
    case "RENAMED":
      return `Администратор уточнил название: в профиле, приглашениях и сертификатах вместо «${written}» будет «${catalog}». Оно же появится в общем справочнике.`;
    case "MERGED":
      return `Такой пункт уже есть в справочнике. «${written}» в профиле заменится на «${catalog}».`;
    case "REJECTED": {
      const why = input.rejectReason?.trim();
      return why
        ? `«${written}» не добавлен в общий справочник. Причина: ${why}`
        : `«${written}» не добавлен в общий справочник. Выберите близкий вариант из списка или предложите другое название.`;
    }
    default:
      return "";
  }
}

const WORK_KIND_NOTIFICATION_TYPES = new Set([
  "work_kind",
  "WORK_KIND",
  "taxonomy_application",
  "TAXONOMY_APPLICATION",
  "own_direction",
  "OWN_DIRECTION",
]);

function metaRecord(meta: unknown): Record<string, unknown> | null {
  if (!meta || typeof meta !== "object") return null;
  return meta as Record<string, unknown>;
}

function metaString(meta: Record<string, unknown> | null, key: string): string {
  const v = meta?.[key];
  return typeof v === "string" ? v.trim() : "";
}

function normalizeOutcome(raw: string): OwnDirectionNoticeOutcome | null {
  const k = raw.toUpperCase();
  if (k === "PENDING" || k === "SUBMITTED") return "PENDING";
  if (k === "APPROVED" || k === "CONFIRMED") return "APPROVED";
  if (k === "RENAMED" || k === "CORRECTED") return "RENAMED";
  if (k === "MERGED" || k === "MERGE" || k === "DUPLICATE") return "MERGED";
  if (k === "REJECTED" || k === "DECLINED") return "REJECTED";
  return null;
}

function isOwnDirectionNotification(item: Pick<ProfNotificationItem, "type" | "meta">): boolean {
  const type = item.type?.trim() ?? "";
  if (WORK_KIND_NOTIFICATION_TYPES.has(type)) return true;
  const meta = metaRecord(item.meta);
  const kind = metaString(meta, "kind");
  if (WORK_KIND_NOTIFICATION_TYPES.has(kind)) return true;
  if (metaString(meta, "partnerWrittenName") || metaString(meta, "writtenName")) return true;
  return false;
}

/** Partner inbox copy when API leaves title/body sparse but meta carries decision fields. */
export function partnerOwnDirectionInboxCopy(
  item: Pick<ProfNotificationItem, "type" | "title" | "body" | "meta">,
): { title: string; body: string } | null {
  if (!isOwnDirectionNotification(item)) return null;
  if (item.title?.trim() && item.body?.trim()) return null;
  const meta = metaRecord(item.meta);
  const written =
    metaString(meta, "partnerWrittenName") ||
    metaString(meta, "writtenName") ||
    metaString(meta, "name");
  const catalog =
    metaString(meta, "catalogName") || metaString(meta, "resolvedName") || written;
  const outcome =
    normalizeOutcome(metaString(meta, "outcome") || metaString(meta, "decision") || metaString(meta, "status")) ??
    (item.title?.includes("отклон") ? "REJECTED" : null);

  if (!written && !outcome && item.body?.trim()) return null;

  const resolvedOutcome = outcome ?? "PENDING";
  const title = item.title?.trim() || ownDirectionInboxTitle(resolvedOutcome);
  const body =
    item.body?.trim() ||
    (written
      ? ownDirectionInboxBody({
          outcome: resolvedOutcome,
          partnerWrittenName: written,
          catalogName: catalog,
          rejectReason: metaString(meta, "rejectReason") || metaString(meta, "reason"),
        })
      : "");
  if (!body) return null;
  return { title, body };
}