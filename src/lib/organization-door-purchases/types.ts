import type {
  OrganizationDoorQuotePerson,
  OrganizationDoorQuotesResponsibleBody,
  OrganizationDoorQuotesResponsibleOptionsResponse,
  OrganizationDoorQuotesResponsibleResponse,
} from "@/lib/organization-door-quotes/types";

export type OrganizationDoorPurchaseStatus =
  | "draft"
  | "sent"
  | "invoiced"
  | "paid"
  | "shipped"
  | "received"
  | "off";

export type OrganizationDoorPurchaseLinePart = {
  quoteId: string;
  qty: number;
};

export type OrganizationDoorPurchaseLine = {
  k: string;
  name: string;
  unit: string;
  qty: number;
  est: number | null;
  parts?: OrganizationDoorPurchaseLinePart[];
};

export type OrganizationDoorPurchaseSellerLineGroup = {
  seller: string;
  lines: OrganizationDoorPurchaseLine[];
};

export type OrganizationDoorPurchaseAnswerAvailability = "yes" | "order" | "no";

export type OrganizationDoorPurchaseAnswer = {
  prices: Record<string, number>;
  availability: Record<string, OrganizationDoorPurchaseAnswerAvailability>;
  term: string;
};

export type OrganizationDoorPurchaseInvoice = {
  name: string;
  url: string;
  at: string;
};

export type OrganizationDoorPurchasesResponsibleOptionsResponse =
  OrganizationDoorQuotesResponsibleOptionsResponse;

export type OrganizationDoorPurchasesResponsibleBody = OrganizationDoorQuotesResponsibleBody;

export type OrganizationDoorPurchasesResponsibleResponse = OrganizationDoorQuotesResponsibleResponse;

export type OrganizationDoorPurchaseListItem = {
  id: string;
  quoteId: string | null;
  quoteIds: string[];
  orderNo: number | null;
  client: string;
  seller: string;
  status: OrganizationDoorPurchaseStatus;
  title: string;
  lines: OrganizationDoorPurchaseLine[];
  total: number | null;
  date: string;
  token: string | null;
  answer: OrganizationDoorPurchaseAnswer | null;
  invoice: OrganizationDoorPurchaseInvoice | null;
  archivedAt: string | null;
  deletedAt: string | null;
  purgeAt: string | null;
  daysLeft: number | null;
  responsible: OrganizationDoorQuotePerson | null;
};

export type OrganizationDoorPurchasesListResponse = {
  items: OrganizationDoorPurchaseListItem[];
  canDelete: boolean;
};

export type OrganizationDoorPurchaseSaveBody = {
  quoteId?: string;
  seller: string;
  lines: OrganizationDoorPurchaseLine[];
  hideMe: boolean;
  send: boolean;
  title?: string;
};

export type OrganizationDoorPurchaseFromQuotesPlanBody = {
  quoteIds: string[];
};

export type OrganizationDoorPurchaseFromQuotesPlanResponse = {
  groups: OrganizationDoorPurchaseSellerLineGroup[];
};

export type OrganizationDoorPurchaseFromQuotesBody = {
  quoteIds: string[];
  groups?: OrganizationDoorPurchaseSellerLineGroup[];
  hideMe: boolean;
  send: boolean;
};

export type OrganizationDoorPurchaseFromQuotesResponse = {
  items: OrganizationDoorPurchaseListItem[];
};

export type OrganizationDoorPurchaseSaveResponse = {
  item: OrganizationDoorPurchaseListItem;
};

export type OrganizationDoorPurchaseMergeBody = {
  ids: string[];
};

export type OrganizationDoorPurchaseMergeResponse = {
  item: OrganizationDoorPurchaseListItem;
};

export type OrganizationDoorPurchaseStatusAction =
  | "send"
  | "paid"
  | "received"
  | "cancel"
  | "restore";

export type OrganizationDoorPurchaseStatusBody = {
  action: OrganizationDoorPurchaseStatusAction;
};

export type OrganizationDoorPurchaseStatusResponse = {
  item: OrganizationDoorPurchaseListItem;
};

export type PublicDoorPurchaseLine = {
  k: string;
  name: string;
  unit: string;
  qty: number;
};

export type PublicDoorPurchaseGetResponse = {
  status: OrganizationDoorPurchaseStatus;
  title: string;
  seller: string;
  from: string | null;
  lines: PublicDoorPurchaseLine[];
  answer: OrganizationDoorPurchaseAnswer | null;
  invoice: { name: string } | null;
};