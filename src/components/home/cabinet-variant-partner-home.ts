import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import type { CabinetVariantNavKey } from "@/lib/cabinet-variants";
import { isPartnerOrderVariantId, type PartnerOrderVariantId, type PartnerOrderWire } from "@/lib/partner-orders/types";
import { openPartnerOrders } from "@/lib/partner-orders/home-select";
import { isSameVisitDay } from "@/lib/partner-orders/calendar";

export function isPartnerOrderCabinetHome(variant: CabinetVariant): variant is CabinetVariant & {
  id: PartnerOrderVariantId;
} {
  return isPartnerOrderVariantId(variant.id);
}

export function cabinetVariantHomeTodayTitle(reference: Date): string {
  const datePart = reference.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  return `Сегодня, ${datePart}`;
}

function visitOnDay(order: PartnerOrderWire, day: Date): boolean {
  if (!order.visitAt) return false;
  const visit = new Date(order.visitAt);
  if (Number.isNaN(visit.getTime())) return false;
  return isSameVisitDay(visit, day);
}

/** Заказы с выездом / визитом в выбранный день (для строки «сегодня» и карточки ближайшего). */
export function partnerHomeVisitsOnDay(
  items: readonly PartnerOrderWire[],
  reference: Date,
): PartnerOrderWire[] {
  const open = openPartnerOrders(items);
  const rows = open.filter((row) => visitOnDay(row, reference));
  rows.sort((a, b) => {
    const ta = a.visitAt ? Date.parse(a.visitAt) : 0;
    const tb = b.visitAt ? Date.parse(b.visitAt) : 0;
    return ta - tb;
  });
  return rows;
}

export function partnerHomeTodayCount(variant: CabinetVariant, items: readonly PartnerOrderWire[], reference: Date): number {
  if (!isPartnerOrderCabinetHome(variant)) return 0;
  return partnerHomeVisitsOnDay(items, reference).length;
}

export function partnerHomeTodayMuted(
  variant: CabinetVariant,
  count: number,
): string {
  if (count > 0) {
    return variant.id === "c5" ? `Выездов сегодня: ${count}` : `Заказов сегодня: ${count}`;
  }
  return variant.id === "c5" ? "На сегодня выездов нет." : "На сегодня заказов нет.";
}

export function formatPartnerOrderVisitTime(visitAt: string | null): string {
  if (!visitAt) return "";
  const d = new Date(visitAt);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function partnerOrderTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "tel:";
}

export function partnerOrderMapHref(address: string): string {
  return `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`;
}

export function stripKrasnodarPrefix(address: string): string {
  return address.replace(/^Краснодар,\s*/i, "");
}

export type PartnerHomeEmptyStep = {
  label: string;
  hint?: string;
  navKey?: CabinetVariantNavKey;
};

export type PartnerHomeEmptyModel = {
  eyebrow: string;
  title: string;
  intro: string;
  steps: PartnerHomeEmptyStep[];
  /** Шаги из прототипа без отдельного экрана в кабинете (для отчёта). */
  skippedStepLabels: string[];
};

const PATH_STEP_NAV: Partial<Record<string, CabinetVariantNavKey>> = {
  Замер: "new",
  Заявка: "new",
  Заказ: "new",
  "Новый заказ": "new",
  Расчёт: "calc",
  КП: "routes",
  Материалы: "mat",
  Монтаж: "routes",
  Установка: "routes",
  Выезд: "routes",
  Отчёт: "routes",
  Оплата: "wallet",
  Задание: "new",
  Договор: "routes",
  Документ: "routes",
  Правки: "routes",
  Сдача: "routes",
  Исполнитель: "routes",
  "Оплата исполнителю": "wallet",
};

function stepsFromPath(
  labels: readonly string[],
  take: number,
): { steps: PartnerHomeEmptyStep[]; skipped: string[] } {
  const steps: PartnerHomeEmptyStep[] = [];
  const skipped: string[] = [];
  for (const label of labels.slice(0, take)) {
    const navKey = PATH_STEP_NAV[label];
    if (navKey) {
      steps.push({ label, navKey });
    } else {
      skipped.push(label);
    }
  }
  for (const label of labels.slice(take)) {
    skipped.push(label);
  }
  return { steps, skipped };
}

export function partnerHomeEmptyModel(variant: CabinetVariant): PartnerHomeEmptyModel | null {
  if (!isPartnerOrderCabinetHome(variant)) return null;

  switch (variant.id) {
    case "c2":
      return {
        eyebrow: "С чего начать",
        title: "Добавьте первый заказ",
        intro:
          "Заказ начинается с замера. Дальше расчёт, монтаж и оплата: каждый шаг подсказывает следующий.",
        steps: [
          {
            label: "Замер",
            hint: "Проёмы и размеры по каждому.",
            navKey: "new",
          },
          {
            label: "Расчёт",
            hint: "Только услуги или двери вместе с установкой. Клиент получает КП одной ссылкой.",
            navKey: "calc",
          },
          {
            label: "Монтаж",
            hint: "Дата в календаре, лист установщика, фото.",
            navKey: "routes",
          },
        ],
        skippedStepLabels: ["Оплата"],
      };
    case "c3": {
      const { steps, skipped } = stepsFromPath(variant.path, 3);
      return {
        eyebrow: "С чего начать",
        title: "Добавьте первый заказ",
        intro:
          "Заказ — это клиент, адрес и дата. Остальное допишете позже: замер, расчёт, оплату.",
        steps:
          steps.length >= 3
            ? steps.slice(0, 3)
            : [
                { label: "Расчёт", navKey: "calc" as const },
                { label: "КП", navKey: "routes" as const },
                { label: "Материалы", navKey: "mat" as const },
              ],
        skippedStepLabels: skipped,
      };
    }
    case "c4":
      return {
        eyebrow: "С чего начать",
        title: "Создайте первый заказ",
        intro:
          "Задание, договор, помещения и согласование с заказчиком будут в одном месте.",
        steps: [
          { label: "Задание", navKey: "new" },
          { label: "Договор", navKey: "routes" },
          { label: "Документ", navKey: "routes" },
        ],
        skippedStepLabels: ["Правки", "Сдача"],
      };
    case "c5": {
      const { steps, skipped } = stepsFromPath(variant.path, 3);
      const tail = variant.path.slice(3);
      const skippedStepLabels = [...skipped, ...tail.filter((label) => !skipped.includes(label))];
      return {
        eyebrow: "С чего начать",
        title: "Добавьте первый заказ",
        intro:
          "Заказ — это клиент, адрес и дата. Остальное допишете позже: замер, расчёт, оплату.",
        steps: steps.length ? steps : [{ label: "Новый выезд", navKey: "new" }],
        skippedStepLabels,
      };
    }
    case "m3":
    case "k2":
    case "k3": {
      const labels = variant.path.slice(0, 3);
      const { steps, skipped } = stepsFromPath(labels, 3);
      return {
        eyebrow: "С чего начать",
        title: "Добавьте первый заказ",
        intro: "Каждый шаг подсказывает следующий.",
        steps,
        skippedStepLabels: skipped.concat(variant.path.slice(3)),
      };
    }
    default:
      return null;
  }
}

/** Подписи быстрых плиток как в прототипе `ACTIONS`. */
export const PIN_ACTION_LABELS: Partial<Record<CabinetVariantNavKey, string>> = {
  calc: "Расчёт",
  cert: "Создать сертификат",
  scan: "Принять сертификат",
  client: "Добавить клиента",
  partner: "Найти партнёра",
  new: "Новый заказ",
  mat: "Заявка на материалы",
};