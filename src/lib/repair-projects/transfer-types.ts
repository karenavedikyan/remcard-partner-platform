/** M9 — копия, передача и загрузка проекта (контракт /api/pro/repair-projects). */

export type RepairProjectPendingTransfer = {
  id: string;
  kind: "member" | "link";
  toName: string | null;
  createdAt: string;
  expiresAt: string | null;
  token: string | null;
};

export type RepairProjectIncomingTransfer = {
  id: string;
  projectId: string;
  projectName: string;
  fromName: string;
  createdAt: string;
};

export type RepairProjectIncomingTransfersResponse = {
  items: RepairProjectIncomingTransfer[];
};

export type RepairProjectTransferLinkState =
  | "pending"
  | "expired"
  | "used"
  | "cancelled"
  | "own";

export type RepairProjectTransferLinkInfo = {
  state: RepairProjectTransferLinkState;
  projectName: string | null;
  fromName: string | null;
  expiresAt: string | null;
};

export type PostRepairProjectTransferBody =
  | { to: "member"; memberId: string }
  | { to: "link" };

export type RepairProjectCopyResponse = { id: string };

export const REPAIR_PROJECT_IMPORT_MAX_BYTES = 50 * 1024 * 1024;

export const REPAIR_PROJECT_COPY_ERROR_CODES = ["not_lead", "wrong_state"] as const;
export const REPAIR_PROJECT_IMPORT_ERROR_CODES = [
  "import_too_large",
  "import_not_zip",
  "import_no_project_json",
  "import_customer_version",
  "import_unsupported_version",
  "import_invalid",
] as const;
export const REPAIR_PROJECT_TRANSFER_ERROR_CODES = [
  "transfer_pending",
  "transfer_bad_member",
  "transfer_own",
  "transfer_wrong_partner_type",
  "transfer_unavailable",
] as const;