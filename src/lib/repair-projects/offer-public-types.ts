import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";

/** GET `/api/public/repair-offers/:token` — `buildOfferSheetData` (navigator). */
export type PublicRepairOfferSheet = RepairProjectOfferSheet & {
  projectTitle: string;
  objectSummary: string;
  segmentLabel: string;
  durationLabel: string;
  stageCount: number;
  executorSubtitle: string;
  partnerProfileHref: string;
};

export type PublicRepairOfferResponse = {
  sheet: PublicRepairOfferSheet;
};

export type PostPublicRepairOfferAnswerBody = {
  answer: "approve" | "changes";
  changesText?: string;
};