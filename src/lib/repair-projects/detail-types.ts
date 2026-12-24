import type {
  RepairProjectProgressLink,
  RepairStageExtraWork,
} from "@/lib/repair-projects/customer-types";
import type { RepairProjectPendingTransfer } from "@/lib/repair-projects/transfer-types";
import type {
  RepairProjectMemberSees,
  RepairProjectTeamBlock,
} from "@/lib/repair-projects/team-types";
import type { RepairProjectWorkerLink } from "@/lib/repair-projects/worker-types";

/** GET /api/pro/repair-projects/:id — contract M1.3 */

export type RepairProjectStageStatus = "todo" | "active" | "review" | "done";
export type RepairProjectRouteState = "draft" | "waiting" | "active" | "done";
export type RepairProjectRouteScope = "whole" | "part";
export type RepairProjectDetailTab =
  | "overview"
  | "stages"
  | "calcs"
  | "buy"
  | "team"
  | "money"
  | "files";

export type RouteEstimate = {
  total?: number;
  min?: number;
  max?: number;
  dmin: number;
  dmax: number;
  [key: string]: unknown;
};

export type RepairProjectPlan = {
  own: Record<string, number>;
  items: Record<string, Array<{ id: string; label: string; sum: number }>>;
  conds: Record<string, { on: boolean; val: string }>;
  condsOwn: Array<{ id: string; label: string; on: boolean; val: string }>;
  exclOff: string[];
  exclOwn: Array<{ id: string; label: string }>;
};

export type RepairProjectCalculatorAnswers = {
  objectType: string;
  city: string;
  scope?: string;
  area?: number;
  rooms?: number;
  segment?: string | null;
  localityName?: string;
  localityRegion?: string;
  [key: string]: unknown;
};

export type RepairProjectRouteTask = {
  id: string;
  title: string;
  done: boolean;
  skipped: boolean;
  responsibleMemberId: string | null;
  dueDate: string | null;
  workId: string | null;
  isCustom?: boolean;
  sum: number | null;
  note: string | null;
  stepId: string | null;
  nestedSubStageId: string | null;
  navTaskId?: string | null;
};

export type RepairProjectSubStage = {
  id: string;
  title: string;
  parentStepL2Id: string | null;
  parentSubStageId: string | null;
  sortOrder: number;
};

export type RepairStagePhotoCategory = "process" | "hidden" | "result" | "defect";

export type RepairStagePhoto = {
  id: string;
  category: RepairStagePhotoCategory;
  title: string | null;
  url: string;
  showToCustomer: boolean;
  stepId: string | null;
  subStageId: string | null;
  authorName: string;
  createdAt: string;
};

export type RepairStageTimerState = "idle" | "running" | "over";

export type RepairStageTimer = {
  taskId: string;
  title: string;
  description: string;
  warningText: string;
  icon: string;
  durationHours: number;
  startedAt: string | null;
  endsAt: string | null;
  state: RepairStageTimerState;
};

export type RepairStageExpenseKind = "m" | "w";

export type RepairStageExpense = {
  id: string;
  kind: RepairStageExpenseKind;
  title: string;
  sum: number;
  date: string;
  stepId: string | null;
  subStageId: string | null;
  showToCustomer: boolean;
  hasBill: boolean;
  source: "manual" | "purchase_request";
  authorName: string;
  createdAt: string;
};

export type RepairStagePlanFactDiffKind = "left" | "over" | "save" | "none";

export type RepairStagePlanFact = {
  plan: { m: number; w: number; total: number };
  fact: { m: number; w: number; total: number; paid?: number };
  diff: { kind: RepairStagePlanFactDiffKind; value: number };
  planBy: "calcs" | "estimate" | "hand";
};

export type RepairProjectRouteStage = {
  id: string;
  stageL1Id: string;
  name: string;
  status: RepairProjectStageStatus;
  workIds: string[];
  sortOrder: number;
  startDate: string | null;
  finishDate: string | null;
  progress: number;
  subs?: RepairProjectSubStage[];
  tasks: RepairProjectRouteTask[];
  planOwn?: number | null;
  planMat?: number | null;
  pauseUntil?: string | null;
  planFact?: RepairStagePlanFact;
  photos?: RepairStagePhoto[];
  timers?: RepairStageTimer[];
  expenses?: RepairStageExpense[];
  extras?: RepairStageExtraWork[];
  reviewTarget?: string | null;
  submitComment?: string | null;
  returnComment?: string | null;
};

export type RepairProjectPlanFactTotal = {
  plan: number;
  spent: number;
};

export type RepairProjectCustomer = {
  kind: string;
  title: string | null;
  members: Array<{ name: string; main?: boolean; access?: string }>;
};

export type RepairProjectAction = {
  text: string;
  cta: string;
  act: string;
  tag?: string;
  wait?: boolean;
};

export type RepairProjectMember = {
  id: string;
  userId: string | null;
  role: string;
  status: string;
  displayName: string | null;
  roleLabel?: string | null;
  scopeLabel?: string | null;
  scopeStageL1Ids?: string[];
  access?: string;
  accessLabel?: string;
  workerLink?: RepairProjectWorkerLink | null;
  sees?: RepairProjectMemberSees | null;
};

export type TeamRights = {
  view: boolean;
  edit: boolean;
};

export type RepairProjectRoute = {
  id: string;
  name: string;
  type: "flat" | "house" | "office" | "room";
  area: number;
  address: string | null;
  city: string;
  scope: RepairProjectRouteScope;
  roomScope: "whole" | "room";
  roomType: string | null;
  state: RepairProjectRouteState;
  role: string | null;
  obj: RepairProjectCalculatorAnswers;
  estimate: RouteEstimate;
  plan: RepairProjectPlan;
  estimateTotal: number;
  start: string | null;
  finish: string | null;
  customer: RepairProjectCustomer | null;
  progressLink?: RepairProjectProgressLink | null;
  progressEventLog?: unknown[];
  stages: RepairProjectRouteStage[];
  members: RepairProjectMember[];
  team?: RepairProjectTeamBlock;
  progress: number;
  actions: RepairProjectAction[];
  planFactTotal?: RepairProjectPlanFactTotal;
  showPurchasesTab?: boolean;
  archivedAt?: string | null;
  deletedAt?: string | null;
  purgeAt?: string | null;
  /** Мастер не завершён (черновик КП); см. wizard на GET /wizard. */
  wizardIncomplete?: boolean;
  downloadForWorkers?: boolean;
  /** Только у ведущего: просмотр и правка этапов исполнителей. */
  teamRights?: TeamRights | null;
  pendingTransfer?: RepairProjectPendingTransfer | null;
};

export type RepairProjectViewer = {
  userId: string;
  memberId: string | null;
  role: "lead" | "executor" | "observer" | null;
  isLead: boolean;
  sees?: RepairProjectMemberSees | null;
  /** Вкладка «Деньги», суммы, оплаты, полная выгрузка. */
  canSeeMoney: boolean;
  /** «Расчёты и смета», КП, вид заказчика с ценами. */
  canViewQuotes: boolean;
};

export type RepairProjectDetailResponse = {
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
};