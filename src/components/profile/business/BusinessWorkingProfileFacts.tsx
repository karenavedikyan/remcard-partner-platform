import {
  businessDirectionChipLabel,
  businessWorkingProfileFactRows,
  type BusinessFactRow,
} from "@/lib/business-profile/wizard-facts";
import type { BusinessWizardCopy } from "@/lib/business-profile/wizard-copy";
import {
  proProfileForDirectionOverview,
  workingDirectionOverviewEntries,
} from "@/lib/repair-path/direction-overview-labels";
import type { ProfileDraft } from "@/lib/profile-save";
import type { PartnerTaxonomyResponse, ProProfileResponse } from "@/lib/types";
import styles from "../agent/AgentProfileWizard.module.css";
import stepStyles from "../specialist/SpecialistWorkingProfileWizard.module.css";

type Props = {
  draft: ProfileDraft;
  copy: BusinessWizardCopy;
  profile: ProProfileResponse;
  taxonomy: PartnerTaxonomyResponse | null;
  labelByKey?: Map<string, string>;
  areasText?: string;
  directionsHeading?: string;
  testId?: string;
};

export function BusinessWorkingProfileFacts({
  draft,
  copy,
  profile,
  taxonomy,
  labelByKey,
  areasText,
  directionsHeading,
  testId = "business-review-facts",
}: Props) {
  const rows: BusinessFactRow[] = businessWorkingProfileFactRows(draft, copy, {
    labelByKey,
    areasText,
  });
  const overviewProfile = proProfileForDirectionOverview(profile, {
    productCategoryIds: draft.productCategoryIds,
    serviceSpecializationIds: draft.serviceSpecializationIds,
    ownDirections: draft.ownDirections,
  });
  const productServiceEntries = taxonomy
    ? workingDirectionOverviewEntries(overviewProfile, taxonomy)
    : [];
  const stageEntries = draft.navigatorStageIds.map((id) => ({
    id: `stage:${id}`,
    label: businessDirectionChipLabel("stage", id, labelByKey),
  }));
  const directionEntries = [...productServiceEntries, ...stageEntries];

  return (
    <>
      <dl className={stepStyles.reviewFacts} data-testid={testId}>
        {rows.map((row) => (
          <div key={row.term}>
            <dt>{row.term}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className={stepStyles.reviewDirections}>
        <strong>{directionsHeading ?? copy.steps[1]}</strong>
        <div className={stepStyles.reviewChipRow}>
          {directionEntries.length ? (
            directionEntries.map((entry) => (
              <span key={entry.id} className={stepStyles.reviewChip}>
                {entry.label}
              </span>
            ))
          ) : (
            <span className={styles.intro}>Можно добавить позже</span>
          )}
        </div>
      </div>
    </>
  );
}
