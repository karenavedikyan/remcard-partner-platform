"use client";

import type { OwnDirection, PartnerTaxonomyResponse } from "@/lib/types";
import {
  repairPathSetsForPartnerType,
  type RepairPathChange,
  type RepairPathExtraItem,
} from "@/lib/repair-path/selection";
import { RepairPathPicker } from "./RepairPathPicker";

export type DirectionsRepairPathFieldProps = {
  taxonomy: PartnerTaxonomyResponse;
  partnerType: string;
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  navigatorStageIds: string[];
  ownDirections?: OwnDirection[];
  extra?: RepairPathExtraItem[];
  disabled?: boolean;
  offStageIds?: string[];
  onChange: (change: RepairPathChange) => void;
  testIdPrefix?: string;
};

/**
 * Profile/registration field wrapper: maps working-profile direction ids + ownDirections
 * through RepairPathPicker (navigator stages are derived server-side in PATCH).
 */
export function DirectionsRepairPathField({
  taxonomy,
  partnerType,
  productCategoryIds,
  serviceSpecializationIds,
  navigatorStageIds: _navigatorStageIds,
  ownDirections = [],
  extra,
  disabled,
  offStageIds,
  onChange,
  testIdPrefix,
}: DirectionsRepairPathFieldProps) {
  const sets = repairPathSetsForPartnerType(partnerType);
  return (
    <div className="wm wm--path">
    <RepairPathPicker
      taxonomy={taxonomy}
      sets={sets}
      productCategoryIds={productCategoryIds}
      serviceSpecializationIds={serviceSpecializationIds}
      ownDirections={ownDirections}
      extra={extra}
      disabled={disabled}
      offStageIds={offStageIds}
      onChange={onChange}
      testIdPrefix={testIdPrefix}
    />
    </div>
  );
}