export type DoorQuotesProbe = "allowed" | "forbidden" | "missing" | "error";

export type OrganizationDoorQuoteStatus =
  | "draft"
  | "quote"
  | "client"
  | "lost"
  | "order"
  | "done";

export type OrganizationDoorQuoteListItem = {
  id: string;
  client: string;
  phone: string;
  title: string;
  meta: string;
  total: number;
  noCalc: boolean;
  status: OrganizationDoorQuoteStatus;
  orderNo: number | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  deletedAt: string | null;
  purgeAt: string | null;
  daysLeft: number | null;
};

export type OrganizationDoorQuotesListResponse = {
  items: OrganizationDoorQuoteListItem[];
  canManageOrders: boolean;
  canDelete: boolean;
};

export type OrganizationDoorQuoteDetailResponse = {
  item: OrganizationDoorQuoteListItem & { state: Record<string, unknown> };
};

export type OrganizationDoorQuoteSaveBody = {
  id?: string;
  client: string;
  title: string;
  meta: string;
  total: number;
  sent: boolean;
  draft?: boolean;
  state: Record<string, unknown>;
};

export type OrganizationDoorQuoteSaveResponse = {
  item: OrganizationDoorQuoteListItem;
  locked: boolean;
};

export type OrganizationDoorQuoteStatusAction = "order" | "lost" | "back" | "done" | "reopen";

export type OrganizationDoorQuoteStatusBody = {
  action: OrganizationDoorQuoteStatusAction;
};

export type OrganizationDoorQuoteStatusResponse = {
  item: OrganizationDoorQuoteListItem;
};

export type OrganizationDoorQuoteOrderBody = {
  client: string;
  phone: string;
  title: string;
  total: number;
};

export type OrganizationDoorQuoteOrderResponse = {
  item: OrganizationDoorQuoteListItem;
};