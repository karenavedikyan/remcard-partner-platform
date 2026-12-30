export type DoorPurchaseNewRequestEntry =
  | {
      kind: "fromQuotes";
      quoteIds: string[];
      dialogTitle?: string;
    }
  | null;

export const DOOR_PURCHASE_BULK_SELLER_DIALOG_TITLE = "Заявка продавцу";