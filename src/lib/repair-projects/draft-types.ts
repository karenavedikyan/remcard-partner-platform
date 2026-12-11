import type { RepairPlanEdits } from "@/lib/repair-projects/wizard-types";
import type {
  CalculatorObjectAnswers,
  RepairProjectScope,
  WizardCustomerKind,
  WizardCustomerMode,
  WizardMember,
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
};

export type RepairProjectDraftListItem = {
  id: string;
  title: string;
  offerId: string;
  wizard: { step: number };
  updatedAt: string;
  offerNumber?: string | null;
  offerStatus?: string | null;
};

export type PostWizardOfferResponse = {
  projectId: string;
  offer: { id: string; number?: string; publicToken?: string | null };
  wizard: RepairProjectWizardSnapshot;
};

export type GetWizardDraftResponse = {
  projectId: string;
  title: string;
  offerId: string;
  wizard: RepairProjectWizardSnapshot;
  offerNumber?: string | null;
  offerStatus?: string | null;
};

export type PostWizardCompleteResponse = {
  projectId: string;
  name: string;
  state: string;
};