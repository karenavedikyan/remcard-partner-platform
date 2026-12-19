"use client";

import {
  SpecialistWorkingProfileWizard,
  type SpecialistOverviewCardProps,
} from "./SpecialistWorkingProfileWizard";
import type { ProProfileResponse } from "@/lib/types";

type Props = {
  onWorkingProfileSaved?: (next: ProProfileResponse) => void;
  onDirtyChange?: (dirty: boolean) => void;
  /** Overview CTA already showed empty intro — open wizard directly on basics. */
  initialWizardRevealed?: boolean;
  overviewCard?: SpecialistOverviewCardProps;
  forceEditing?: boolean;
  forceStep?: number;
};

export function SpecialistProfileSection({
  onWorkingProfileSaved,
  onDirtyChange,
  initialWizardRevealed = false,
  overviewCard,
  forceEditing,
  forceStep,
}: Props) {
  return (
    <SpecialistWorkingProfileWizard
      onWorkingProfileSaved={onWorkingProfileSaved}
      onDirtyChange={onDirtyChange}
      initialWizardRevealed={initialWizardRevealed || forceEditing === true}
      overviewCard={overviewCard}
      forceEditing={forceEditing}
      forceStep={forceStep}
    />
  );
}
