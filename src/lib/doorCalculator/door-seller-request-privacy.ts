export type DoorSellerRequestPrivacy = {
  showCustomer: boolean;
  showPartner: boolean;
};

const KEY_PREFIX = "remcard.door-seller-request-privacy.v1:";

export function doorSellerRequestPrivacyKey(quoteId: string): string {
  return `${KEY_PREFIX}${quoteId.trim()}`;
}

export function readDoorSellerRequestPrivacy(quoteId: string): DoorSellerRequestPrivacy | null {
  if (typeof sessionStorage === "undefined") return null;
  const id = quoteId.trim();
  if (!id) return null;
  try {
    const raw = sessionStorage.getItem(doorSellerRequestPrivacyKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DoorSellerRequestPrivacy;
    if (typeof parsed.showCustomer !== "boolean" || typeof parsed.showPartner !== "boolean") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeDoorSellerRequestPrivacy(
  quoteId: string,
  value: DoorSellerRequestPrivacy,
): void {
  if (typeof sessionStorage === "undefined") return;
  const id = quoteId.trim();
  if (!id) return;
  try {
    sessionStorage.setItem(doorSellerRequestPrivacyKey(id), JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/** hideMe в API заявки — скрыты «Ваши данные» в документе. */
export function hideMeFromSellerRequestPrivacy(
  privacy: DoorSellerRequestPrivacy | null,
): boolean {
  if (!privacy) return false;
  return !privacy.showPartner;
}

export const DEFAULT_DOOR_SELLER_REQUEST_PRIVACY: DoorSellerRequestPrivacy = {
  showCustomer: true,
  showPartner: true,
};