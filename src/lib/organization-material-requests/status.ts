import type { OrganizationMaterialRequestSellerStatus } from "@/lib/organization-material-requests/types";

const LABELS: Record<OrganizationMaterialRequestSellerStatus, string> = {
  new: "Новая",
  replied: "Ответ отправлен",
  chosen: "Вас выбрали",
  done: "Выполнена",
  declined: "Отказ",
};

const TONE: Record<OrganizationMaterialRequestSellerStatus, string> = {
  new: "accent",
  replied: "",
  chosen: "good",
  done: "good",
  declined: "",
};

export function organizationMaterialRequestStatusLabel(
  status: OrganizationMaterialRequestSellerStatus,
): string {
  return LABELS[status];
}

export function organizationMaterialRequestStatusTone(
  status: OrganizationMaterialRequestSellerStatus,
): string {
  return TONE[status];
}

export function organizationMaterialRequestReceiveLabel(
  fulfillment: "delivery" | "pickup",
  needDate?: string | null,
): string {
  const mode = fulfillment === "delivery" ? "Доставка на объект" : "Самовывоз";
  if (!needDate?.trim()) return mode;
  return `${mode} · нужно к ${needDate}`;
}