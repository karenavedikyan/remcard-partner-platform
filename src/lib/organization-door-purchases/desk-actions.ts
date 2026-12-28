import type {
  OrganizationDoorPurchaseStatus,
  OrganizationDoorPurchaseStatusAction,
} from "@/lib/organization-door-purchases/types";

export type DoorPurchaseDeskActionUi = {
  action: OrganizationDoorPurchaseStatusAction;
  label: string;
  primary?: boolean;
};

export function doorPurchaseDeskPrimaryAction(
  status: OrganizationDoorPurchaseStatus,
): DoorPurchaseDeskActionUi | null {
  switch (status) {
    case "draft":
      return { action: "send", label: "Отправить", primary: true };
    case "invoiced":
      return { action: "paid", label: "Оплачена", primary: true };
    case "shipped":
      return { action: "received", label: "Получена", primary: true };
    case "off":
      return { action: "restore", label: "Вернуть", primary: true };
    default:
      return null;
  }
}

export function doorPurchaseDeskRowActions(
  status: OrganizationDoorPurchaseStatus,
): DoorPurchaseDeskActionUi[] {
  const out: DoorPurchaseDeskActionUi[] = [];
  const primary = doorPurchaseDeskPrimaryAction(status);
  if (primary) out.push(primary);
  if (status === "draft" || status === "sent" || status === "invoiced") {
    out.push({ action: "cancel", label: "Отменить" });
  }
  return out;
}

export function doorPurchaseDeskStatusHint(status: OrganizationDoorPurchaseStatus): string | null {
  switch (status) {
    case "sent":
      return "Ждём ответ продавца по ссылке: цены, наличие и счёт.";
    case "invoiced":
      return "Оплатите по счёту продавца и отметьте оплату.";
    case "paid":
      return "Оплата отмечена. Ждём отгрузку от продавца.";
    case "shipped":
      return "Продавец отгрузил товар. Отметьте получение.";
    default:
      return null;
  }
}

export function doorPurchaseDeskShowCopyLink(status: OrganizationDoorPurchaseStatus): boolean {
  return status === "sent" || status === "invoiced" || status === "paid";
}