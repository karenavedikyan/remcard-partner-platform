export type DoorQuotesProbe = "allowed" | "forbidden" | "missing" | "error";

export type OrganizationDoorQuotePerson = {
  userId: string;
  name: string;
};

export type OrganizationDoorQuoteStatus =
  | "draft"
  | "quote"
  | "client"
  | "peer"
  | "incoming"
  | "lost"
  | "order"
  | "done";

export type OrganizationDoorQuoteListDocs = {
  kp: boolean;
  buy: boolean;
  task: boolean;
};

export type OrganizationDoorQuoteListItem = {
  id: string;
  appealId?: string | null;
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
  author: OrganizationDoorQuotePerson | null;
  responsible: OrganizationDoorQuotePerson | null;
  docs: OrganizationDoorQuoteListDocs;
};

export type OrganizationDoorQuotesResponsibleOptionsResponse = {
  users: OrganizationDoorQuotePerson[];
};

export type OrganizationDoorQuotesResponsibleBody = {
  ids: string[];
  responsibleUserId: string | null;
};

export type OrganizationDoorQuotesResponsibleSkipped = {
  id: string;
  reason: string;
};

export type OrganizationDoorQuotesResponsibleResponse = {
  done: string[];
  skipped: OrganizationDoorQuotesResponsibleSkipped[];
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
  appealId?: string;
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