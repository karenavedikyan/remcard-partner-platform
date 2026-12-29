"use client";

import {
  DOOR_CALC_QUOTE_FROM_LABEL,
  type DoorCalcQuoteFromList,
} from "@/lib/door-calculator/quote-open-href";
import { IcChevronLeft } from "./DoorWizardIcons";

type Props = {
  from: DoorCalcQuoteFromList;
  onClick: () => void;
};

export function DoorCalculatorHubBack({ from, onClick }: Props) {
  return (
    <button type="button" className="ch-back" data-testid="ch-back" onClick={onClick}>
      <IcChevronLeft className="i" aria-hidden />
      {DOOR_CALC_QUOTE_FROM_LABEL[from]}
    </button>
  );
}