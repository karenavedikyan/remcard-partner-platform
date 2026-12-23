import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { PARTNER_STAGE_ORDERS_NEW_HREF } from "@/lib/cabinet-variants/routes";
import { REPAIR_PROJECTS_RATES_HREF } from "@/lib/repair-projects/routes";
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

export function partnerHomeTodayCount(
  variant: CabinetVariant,
  items: readonly PartnerOrderWire[],
  reference: Date,
): number {
  if (!isPartnerOrderCabinetHome(variant)) return 0;
  return partnerHomeVisitsOnDay(items, reference).length;
}

export function partnerHomeTodayMuted(variant: CabinetVariant, count: number): string {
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
  hint: string;
};

export type PartnerHomeEmptyAction = {
  label: string;
  href: string;
  primary?: boolean;
  testId?: string;
};

export type PartnerHomeEmptyKind = "start" | "today-quiet" | "intro-only";

export type PartnerHomeEmptyModel = {
  kind: PartnerHomeEmptyKind;
  eyebrow: string;
  title: string;
  intro?: string;
  steps: PartnerHomeEmptyStep[];
  actions: PartnerHomeEmptyAction[];
  skippedStepLabels: string[];
};

export function partnerHomeEmptyModel(variant: CabinetVariant): PartnerHomeEmptyModel | null {
  if (!isPartnerOrderCabinetHome(variant)) return null;

  switch (variant.id) {
    case "c2":
      return {
        kind: "start",
        eyebrow: "С чего начать",
        title: "Добавьте первый заказ",
        intro:
          "Заказ — это клиент, адрес и дата. Остальное допишете позже: замер, расчёт, оплату.",
        steps: [
          {
            label: "Добавьте заказ",
            hint: "Он появится в календаре, а накануне вы увидите его на главной.",
          },
          {
            label: "Впишите свои цены на установку",
            hint: "Один раз. Дальше расчёт собирается сам по замеру.",
          },
          {
            label: "Найдите магазины-партнёров",
            hint: "Они смогут поручать вам заказы, а расчёты с ними будут в кошельке.",
          },
        ],
        actions: [
          {
            label: "Добавить заказ",
            href: PARTNER_STAGE_ORDERS_NEW_HREF,
            primary: true,
            testId: "cabinet-home-empty-new",
          },
          {
            label: "Мои цены",
            href: REPAIR_PROJECTS_RATES_HREF,
            testId: "cabinet-home-empty-rates",
          },
          {
            label: "Найти магазины",
            href: "/partners",
            testId: "cabinet-home-empty-partners",
          },
        ],
        skippedStepLabels: [],
      };
    case "c3":
      return {
        kind: "today-quiet",
        eyebrow: "Сегодня",
        title: "Срочных дел нет",
        intro: "Можно принять новый заказ.",
        steps: [],
        actions: [],
        skippedStepLabels: [],
      };
    case "c4":
      return {
        kind: "intro-only",
        eyebrow: "С чего начать",
        title: "Добавьте первое обращение",
        intro: "Замер, КП, договор, помещения и согласования будут в одном проекте.",
        steps: [],
        actions: [],
        skippedStepLabels: [],
      };
    case "c5":
      return {
        kind: "today-quiet",
        eyebrow: "Сегодня",
        title: "Срочных дел нет",
        intro: "Можно принять новый выезд.",
        steps: [],
        actions: [],
        skippedStepLabels: [],
      };
    case "m3":
    case "k2":
    case "k3":
      return {
        kind: "start",
        eyebrow: "С чего начать",
        title: "Настройте службу сервиса",
        intro:
          "Три шага, и заказы на установку можно вести здесь: от расчёта до оплаты исполнителю.",
        steps: [
          {
            label: "Впишите цены на услуги",
            hint: "Один раз. Дальше расчёт собирается сам по замеру.",
          },
          {
            label: "Добавьте исполнителей",
            hint: "Своих сотрудников и партнёров-монтажников.",
          },
          {
            label: "Создайте первый заказ",
            hint: "Клиент, адрес и дата. Потом расчёт и поручение исполнителю.",
          },
        ],
        actions: [
          {
            label: "Добавить заказ",
            href: PARTNER_STAGE_ORDERS_NEW_HREF,
            primary: true,
            testId: "cabinet-home-empty-new",
          },
        ],
        skippedStepLabels: [
          "Впишите цены на услуги",
          "Добавьте исполнителей",
        ],
      };
    default:
      return null;
  }
}

export const PIN_ACTION_LABELS = {
  calc: "Расчёт",
  cert: "Создать сертификат",
  scan: "Принять сертификат",
  client: "Добавить клиента",
  partner: "Найти партнёра",
  new: "Новый заказ",
  mat: "Заявка на материалы",
} as const;