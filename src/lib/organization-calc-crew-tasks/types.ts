import type {
  OrganizationDoorQuotePerson,
  OrganizationDoorQuotesResponsibleBody,
  OrganizationDoorQuotesResponsibleOptionsResponse,
  OrganizationDoorQuotesResponsibleResponse,
} from "@/lib/organization-door-quotes/types";

export type OrganizationCalcCrewTasksResponsibleOptionsResponse =
  OrganizationDoorQuotesResponsibleOptionsResponse;

export type OrganizationCalcCrewTasksResponsibleBody = OrganizationDoorQuotesResponsibleBody;

export type OrganizationCalcCrewTasksResponsibleResponse = OrganizationDoorQuotesResponsibleResponse;

export type OrganizationCalcCrewTaskStatus = "new" | "work" | "done";

export type OrganizationCalcCrewTaskWorkLine = {
  name: string;
  qty: number;
  unit: string;
  price: number;
};

export type OrganizationCalcCrewTaskListItem = {
  id: string;
  quoteId: string | null;
  orderNo: number | null;
  executor: string;
  title: string;
  client: string;
  place: string;
  context: string;
  works: OrganizationCalcCrewTaskWorkLine[];
  total: number;
  status: OrganizationCalcCrewTaskStatus;
  archivedAt: string | null;
  deletedAt: string | null;
  purgeAt: string | null;
  daysLeft: number | null;
  token: string | null;
  createdAt: string;
  updatedAt: string;
  responsible: OrganizationDoorQuotePerson | null;
};

export type PublicCalcCrewTaskGetResponse = {
  title: string;
  executor: string;
  context: string;
  works: OrganizationCalcCrewTaskWorkLine[];
  total: number;
  from: string | null;
};

export type OrganizationCalcCrewTasksListResponse = {
  items: OrganizationCalcCrewTaskListItem[];
};

export type OrganizationCalcCrewTaskSaveBody = {
  quoteId?: string;
  title?: string;
  client?: string;
  place?: string;
  executor?: string;
  works: OrganizationCalcCrewTaskWorkLine[];
};

export type OrganizationCalcCrewTaskSaveResponse = {
  item: OrganizationCalcCrewTaskListItem;
};

export type OrganizationCalcCrewTaskStatusAction = "assign" | "done" | "work" | "back";

export type OrganizationCalcCrewTaskBulkAction =
  | "work"
  | "done"
  | "assign"
  | "archive"
  | "unarchive"
  | "trash"
  | "restore"
  | "purge";

export type OrganizationCalcCrewTaskBulkSkipReason = "not_found" | "forbidden" | "wrong_state";

export type OrganizationCalcCrewTaskBulkResponse = {
  done: string[];
  skipped: Array<{ id: string; reason: OrganizationCalcCrewTaskBulkSkipReason }>;
};

export type OrganizationCalcCrewTaskBulkBody = {
  action: OrganizationCalcCrewTaskBulkAction;
  ids: string[];
  executor?: string;
};

export type OrganizationCalcCrewTaskListBucket = "active" | "archive" | "trash";

export type OrganizationCalcCrewTaskStatusBody = {
  action: OrganizationCalcCrewTaskStatusAction;
  executor?: string;
};

export type OrganizationCalcCrewTaskStatusResponse = {
  item: OrganizationCalcCrewTaskListItem;
};