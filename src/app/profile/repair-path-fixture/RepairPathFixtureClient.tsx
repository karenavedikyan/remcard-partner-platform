"use client";

import { useMemo, useState } from "react";
import { DirectionsRepairPathField } from "@/components/repair-path/DirectionsRepairPathField";
import {
  OWN_DIRECTION_CUSTOM_AFTER_SAVE_HINT,
  OWN_DIRECTION_NAVIGATOR_EXPLANATION,
  OWN_DIRECTION_NAVIGATOR_EXPLANATION_COMPANY,
} from "@/lib/own-direction-notices";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import { repairPathPersistedIdsFromChange } from "@/lib/repair-path/extra-from-profile";
import type { RepairPathChange } from "@/lib/repair-path/selection";
import type { OwnDirection } from "@/lib/types";
export type RepairPathFixtureWho = "specialist" | "store" | "company";

const PARTNER_TYPE: Record<RepairPathFixtureWho, string> = {
  specialist: "MASTER",
  store: "STORE",
  company: "COMPANY",
};

const LABEL: Record<RepairPathFixtureWho, string> = {
  specialist: "Специалист",
  store: "Магазин",
  company: "Компания",
};

export function RepairPathFixtureClient({ who }: { who: RepairPathFixtureWho }) {
  const [productCategoryIds, setProductCategoryIds] = useState<string[]>([]);
  const [serviceSpecializationIds, setServiceSpecializationIds] = useState<string[]>([]);
  const [navigatorStageIds, setNavigatorStageIds] = useState<string[]>([]);
  const [ownDirections, setOwnDirections] = useState<OwnDirection[]>([]);

  const navigatorNote = useMemo(
    () =>
      who === "company"
        ? OWN_DIRECTION_NAVIGATOR_EXPLANATION_COMPANY
        : OWN_DIRECTION_NAVIGATOR_EXPLANATION,
    [who],
  );

  function onChange(change: RepairPathChange) {
    const ids = repairPathPersistedIdsFromChange(change);
    setProductCategoryIds(ids.productCategoryIds);
    setServiceSpecializationIds(ids.serviceSpecializationIds);
    setNavigatorStageIds(change.navigatorStageIds);
    setOwnDirections(change.ownDirections);
  }

  return (
    <div data-testid={`repair-path-fixture-${who}`}>
      <h1 style={{ fontSize: "1.25rem", marginBottom: 8 }}>Путь ремонта · {LABEL[who]}</h1>
      <p style={{ marginBottom: 12, color: "var(--muted, #68716e)" }}>{navigatorNote}</p>
      <p style={{ marginBottom: 16, fontSize: "0.875rem", color: "var(--muted, #68716e)" }}>
        {OWN_DIRECTION_CUSTOM_AFTER_SAVE_HINT}
      </p>
      <DirectionsRepairPathField
        taxonomy={QA_REPAIR_PATH_TAXONOMY}
        partnerType={PARTNER_TYPE[who]}
        productCategoryIds={productCategoryIds}
        serviceSpecializationIds={serviceSpecializationIds}
        navigatorStageIds={navigatorStageIds}
        ownDirections={ownDirections}
        onChange={onChange}
        testIdPrefix={`fixture-${who}`}
      />
    </div>
  );
}