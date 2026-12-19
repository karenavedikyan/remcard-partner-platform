import { appConfig } from "@/lib/config";
import type {
  RepairOfferLogoSource,
  RepairOfferStatus,
  RepairProjectOfferDto,
} from "@/lib/repair-projects/offer-types";

export function offerBrandSourceLabel(logoSource: RepairOfferLogoSource): string {
  if (logoSource === "profile") return "Название и логотип — из профиля.";
  if (logoSource === "offer") return "Название — из профиля. Логотип — свой, для предложений.";
  return "Название — из профиля. Логотипа нет: на листе инициалы.";
}

export const OFFER_STATUS: Record<
  RepairOfferStatus,
  [label: string, tone: "" | "accent" | "good"]
> = {
  draft: ["Черновик", ""],
  sent: ["Отправлено на согласование", "accent"],
  approved: ["Согласовано", "good"],
  changes: ["Запрошены изменения", "accent"],
};

/** Подпись статуса КП в строке черновика (как в partner/routes.js draftRow). */
export function offerStatusListPhrase(status: string | null | undefined): string | null {
  if (!status?.trim()) return null;
  const key = status.trim().toLowerCase() as RepairOfferStatus;
  const row = OFFER_STATUS[key];
  if (!row) return null;
  return row[0].toLowerCase();
}

export const EXEC_LEGAL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "Не указывать — частное лицо" },
  { value: "самозанятый", label: "Самозанятый" },
  { value: "ИП", label: "ИП" },
  { value: "ООО", label: "ООО" },
];

export const CONTACT_KIND_LABEL: Record<string, string> = {
  phone: "Телефон",
  site: "Сайт",
  chat: "Мессенджер",
  mail: "Почта",
  page: "Страница в RemCard",
};

export const CONTACT_KIND_PLACEHOLDER: Record<string, string> = {
  phone: "+7 900 000-00-00",
  site: "site.ru",
  chat: "@имя или ссылка",
  mail: "name@mail.ru",
  page: "",
};

export function offerMade(offer: RepairProjectOfferDto): boolean {
  return offer.status !== "draft" || offer.touched;
}

/** Публичная страница КП — `/kp/:publicToken` (не внешний remcard.ru). */
export function offerPublicUrl(token: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : appConfig.appUrl.replace(/\/$/, "");
  return `${origin}/kp/${encodeURIComponent(token)}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

export function formatOfferLogTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `сегодня, ${time}`;
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
}
