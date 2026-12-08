export type PurchaseSource = "calc" | "own" | "memo";

export type PurchaseRow = {
  key: string;
  id: string | null;
  source: PurchaseSource;
  calcId: string | null;
  calcTitle: string | null;
  lineKey: string | null;
  memoMaterialId: string | null;
  title: string;
  unit: string | null;
  qty: string | null;
  qtyNumber: number | null;
  priceHint: number | null;
  bought: boolean;
  boughtAt: string | null;
  editable: boolean;
};

export type StagePurchasesSummary = {
  total: number;
  bought: number;
  todo: number;
  calcMaterialSum: number;
};

export type StagePurchasesPayload = {
  items: PurchaseRow[];
  summary: StagePurchasesSummary;
  locked: boolean;
  memo: Array<{ id: string; name: string; unit: string; hint: string | null; inList: boolean }>;
};

export type StagePurchasesResponse = {
  purchases: StagePurchasesPayload;
  materialRequest: MaterialRequestDto | null;
};

export type MaterialRequestLine = {
  key: string;
  qty: string | null;
  qtyNumber: number | null;
};

export type MaterialRequestStatus =
  | "draft"
  | "sent"
  | "replied"
  | "chosen"
  | "bought"
  | "cancelled";

export type MaterialRequestDto = {
  id: string;
  number: string;
  status: MaterialRequestStatus;
  fulfillment: "delivery" | "pickup";
  needDate: string | null;
  comment: string | null;
  lines: MaterialRequestLine[];
  touched: boolean;
  sentAt: string | null;
  publicToken: string | null;
  linkRevoked: boolean;
};

export type MaterialRequestScreenResponse = {
  request: MaterialRequestDto;
  purchases: StagePurchasesPayload;
};

export type PurchaseBoardGroup = {
  projectId: string;
  projectName: string;
  projectState: string;
  stageId: string;
  stageL1Id: string;
  stageName: string;
  stageStatus: string;
  summary: StagePurchasesSummary;
  items: PurchaseRow[];
  materialRequest: MaterialRequestDto | null;
  defaultOpen: boolean;
};

export type PurchaseBoardPayload = {
  show: "todo" | "done";
  summary: { todo: number; done: number; calcTodoSum: number };
  groups: PurchaseBoardGroup[];
};

export type RepairProjectPurchasesBoardResponse = {
  board: PurchaseBoardPayload;
  purchasesTodoCount?: number;
  showPurchasesTab?: boolean;
};

export type PostMaterialRequestSendResponse = {
  request: MaterialRequestDto;
  publicUrl: string;
  pdfUrl: string;
};