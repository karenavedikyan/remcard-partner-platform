import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";
import type { WizardDraftWorkerLinkWire } from "@/lib/repair-projects/wizard-worker-link-logic";
import type { RepairPlanEdits } from "@/lib/repair-projects/wizard-types";
import type {
  CalculatorObjectAnswers,
  RepairProjectScope,
  WizardCustomerKind,
  WizardCustomerMode,
  WizardMember,
  WizardWorkAssignee,
} from "@/lib/repair-projects/wizard-types";

/** Хранение мастера на черновике (контракт с navigator). */
export type RepairProjectWizardSnapshot = {
  step: 1 | 2 | 3 | 4;
  answers: RepairProjectWizardAnswers;
};

export type RepairProjectWizardAnswers = {
  obj: CalculatorObjectAnswers;
  plan: RepairPlanEdits;
  name: string;
  nameTouched: boolean;
  address: string;
  start: string;
  finish: string;
  finishTouched: boolean;
  scope: RepairProjectScope;
  kind: string;
  works: string[] | null;
  custMode: WizardCustomerMode;
  custKind: WizardCustomerKind;
  clientAppealId: string;
  members: WizardMember[];
  org: string;
  workAssignees?: Record<string, WizardWorkAssignee>;
  assigneeSees?: Record<string, RepairProjectMemberSees>;
  linkMembers?: Record<string, { memberId: string; workerUrl: string }>;
};

export type RepairProjectDraftListItem = {
  id: string;
  title: string;
  offerId: string | null;
  wizard: { step: number };
  updatedAt: string;
  /** КП-номер (бэкенд drafts[]). */
  offerNumber?: string | null;
  /** draft | sent | approved | changes */
  offerStatus?: string | null;
  workerLinks?: number;
};

/** Ответ POST wizard/offer и GET drafts/:id (поле `offer` как в GET :id/offer). */
export type WizardDraftOfferWire = {
  id: string;
  number: string;
  publicToken: string | null;
  status: string;
  offerRepair: number;
  version?: number;
  documentDate?: string;
  validDays?: number;
  comment?: string | null;
  showStageSums?: boolean;
  showLogo?: boolean;
  touched?: boolean;
  updatedAt?: string;
};

export type WizardDraftSnapshotWire = {
  step: number;
  answers: Record<string, unknown>;
};

export type PostWizardOfferResponse = {
  projectId: string;
  offer: WizardDraftOfferWire;
  wizard: WizardDraftSnapshotWire;
};

export type GetWizardDraftResponse = {
  projectId: string;
  wizardDraft: boolean;
  offer: WizardDraftOfferWire | null;
  wizard: WizardDraftSnapshotWire;
  workerLinks: WizardDraftWorkerLinkWire[];
};