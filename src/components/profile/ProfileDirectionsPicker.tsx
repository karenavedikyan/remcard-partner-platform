"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchPartnerTaxonomy } from "@/lib/partner-taxonomy";
import {
  repairPathExtraFromProfile,
  repairPathPersistedIdsFromChange,
} from "@/lib/repair-path/extra-from-profile";
import type { RepairPathChange } from "@/lib/repair-path/selection";
import type {
  OwnDirection,
  PartnerTaxonomyResponse,
  WorkingPrimaryDirection,
} from "@/lib/types";
import { DirectionsRepairPathField } from "@/components/repair-path/DirectionsRepairPathField";
import styles from "./ProfileDirectionsPicker.module.css";

type ProfileDirectionsPickerProps = {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  navigatorStageIds: string[];
  primaryDirection: WorkingPrimaryDirection;
  ownDirections?: OwnDirection[];
  disabled?: boolean;
  loadTaxonomy?: () => Promise<PartnerTaxonomyResponse>;
  catalogMode?: boolean;
  specialistMode?: boolean;
  compactSpecialistGrid?: boolean;
  tileLayout?: boolean;
  collapseAdvancedDirections?: boolean;
  catalogGroupedDetails?: boolean;
  copyFromWorkingProfileAvailable?: boolean;
  onCopyFromWorkingProfile?: () => void;
  taxonomyProposalScope?: string;
  presentationVariant?: "default" | "specialistWorkingProfile";
  omitLead?: boolean;
  businessTabbedPick?: boolean;
  leadText?: string;
  afterSelectionNote?: string;
  omitNavigatorStagesAndPrimary?: boolean;
  partnerTypeSetupPick?: boolean;
  partnerType?: string;
  testIdPrefix?: string;
  onChangeProducts: (ids: string[]) => void;
  onChangeServices: (ids: string[]) => void;
  onChangeStages: (ids: string[]) => void;
  onChangePrimary: (value: WorkingPrimaryDirection) => void;
  onChangeOwnDirections?: (own: OwnDirection[]) => void;
};

function inferPartnerType(props: ProfileDirectionsPickerProps): string {
  if (props.partnerType) return props.partnerType;
  if (props.specialistMode) return "MASTER";
  if (props.businessTabbedPick || props.catalogMode) return "STORE";
  return "STORE";
}

function primaryStillValid(
  primary: WorkingPrimaryDirection | null,
  products: string[],
  services: string[],
): boolean {
  if (!primary) return true;
  return primary.kind === "product"
    ? products.includes(primary.id)
    : services.includes(primary.id);
}

export function ProfileDirectionsPicker(props: ProfileDirectionsPickerProps) {
  const {
    productCategoryIds,
    serviceSpecializationIds,
    navigatorStageIds,
    primaryDirection,
    ownDirections = [],
    disabled,
    loadTaxonomy,
    catalogMode,
    specialistMode,
    omitLead = false,
    leadText,
    afterSelectionNote,
    omitNavigatorStagesAndPrimary = false,
    catalogGroupedDetails,
    copyFromWorkingProfileAvailable,
    onCopyFromWorkingProfile,
    presentationVariant = "default",
    tileLayout,
    testIdPrefix,
    onChangeProducts,
    onChangeServices,
    onChangeStages,
    onChangePrimary,
    onChangeOwnDirections,
  } = props;

  const partnerType = inferPartnerType(props);
  const [taxonomy, setTaxonomy] = useState<PartnerTaxonomyResponse | null>(null);
  const loadGenerationRef = useRef(0);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [loadError, setLoadError] = useState("");

  const loadTaxonomyRef = useRef(loadTaxonomy);
  loadTaxonomyRef.current = loadTaxonomy;

  const load = useCallback(async () => {
    const gen = ++loadGenerationRef.current;
    setLoadState("loading");
    setLoadError("");
    try {
      const data = await (loadTaxonomyRef.current ?? fetchPartnerTaxonomy)();
      if (gen !== loadGenerationRef.current) return;
      setTaxonomy(data);
      setLoadState("ready");
    } catch (caught) {
      if (gen !== loadGenerationRef.current) return;
      setLoadState("error");
      setLoadError(
        caught instanceof RemcardApiError
          ? caught.message
          : "Не удалось загрузить справочник направлений.",
      );
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const split = useMemo(
    () =>
      taxonomy
        ? repairPathExtraFromProfile(taxonomy, {
            productCategoryIds: specialistMode ? [] : productCategoryIds,
            serviceSpecializationIds,
            ownDirections,
          })
        : null,
    [ownDirections, productCategoryIds, serviceSpecializationIds, specialistMode, taxonomy],
  );

  const labelByKey = useMemo(() => {
    const map = new Map<string, string>();
    if (!taxonomy) return map;
    for (const p of taxonomy.products) map.set(`product:${p.id}`, p.label);
    for (const s of taxonomy.services) map.set(`service:${s.id}`, s.label);
    return map;
  }, [taxonomy]);

  const primaryOptions = useMemo(() => {
    if (!split) return [];
    const persisted = repairPathPersistedIdsFromChange({
      productCategoryIds: specialistMode ? [] : split.productCategoryIds,
      serviceSpecializationIds: split.serviceSpecializationIds,
      extra: split.extra,
    });
    const opts: { value: string; label: string; direction: WorkingPrimaryDirection }[] = [];
    for (const id of persisted.productCategoryIds) {
      opts.push({
        value: `product:${id}`,
        label: labelByKey.get(`product:${id}`) ?? id,
        direction: { kind: "product", id },
      });
    }
    for (const id of persisted.serviceSpecializationIds) {
      opts.push({
        value: `service:${id}`,
        label: labelByKey.get(`service:${id}`) ?? id,
        direction: { kind: "service", id },
      });
    }
    return opts;
  }, [labelByKey, specialistMode, split]);

  const primaryValue = primaryDirection
    ? `${primaryDirection.kind}:${primaryDirection.id}`
    : "";

  const handleRepairPathChange = useCallback(
    (change: RepairPathChange) => {
      const persisted = repairPathPersistedIdsFromChange(change);
      onChangeProducts(specialistMode ? [] : persisted.productCategoryIds);
      onChangeServices(persisted.serviceSpecializationIds);
      onChangeStages(change.navigatorStageIds);
      onChangeOwnDirections?.(change.ownDirections);
      if (!primaryStillValid(primaryDirection, persisted.productCategoryIds, persisted.serviceSpecializationIds)) {
        onChangePrimary(null);
      }
    },
    [
      onChangeOwnDirections,
      onChangePrimary,
      onChangeProducts,
      onChangeServices,
      onChangeStages,
      primaryDirection,
      specialistMode,
    ],
  );

  function handlePrimaryChange(value: string) {
    if (!value) {
      onChangePrimary(null);
      return;
    }
    const found = primaryOptions.find((o) => o.value === value);
    onChangePrimary(found?.direction ?? null);
  }

  const wrapClassName = [
    styles.wrap,
    specialistMode ? styles.specialistCompact : "",
    presentationVariant === "specialistWorkingProfile" ? styles.specialistWorkingProfile : "",
    styles.businessWizardPick,
  ]
    .filter(Boolean)
    .join(" ");

  if (loadState === "loading" || loadState === "idle") {
    return <p className={styles.hint}>Загружаем справочник направлений…</p>;
  }
  if (loadState === "error" || !taxonomy || !split) {
    return (
      <p className={styles.hint} role="alert">
        {loadError || "Справочник направлений недоступен."}{" "}
        <button type="button" className={styles.focusSearchLink} onClick={() => void load()}>
          Повторить
        </button>
      </p>
    );
  }

  return (
    <div
      className={wrapClassName}
      data-direction-picker-layout={tileLayout ? "tiles" : "default"}
      data-direction-picker-variant={presentationVariant}
    >
      {!omitLead ? (
        <p className={styles.lead}>
          {leadText ??
            (catalogGroupedDetails
              ? "Выберите работы и услуги, которые выполняете. Можно отметить несколько специализаций."
              : specialistMode
                ? "Выберите работы, которые выполняете. Можно несколько."
                : "Выберите товары, которые продаёте, и работы или услуги, которые выполняете. Можно указать одно направление или оба.")}
        </p>
      ) : null}

      {afterSelectionNote ? <p className={styles.hint}>{afterSelectionNote}</p> : null}

      {catalogGroupedDetails ? (
        <button
          type="button"
          className={`${styles.chip} ${styles.copyFromProfile}`}
          disabled={disabled || !copyFromWorkingProfileAvailable}
          data-catalog-action="copy-directions"
          onClick={() => onCopyFromWorkingProfile?.()}
        >
          Повторно взять из профиля
        </button>
      ) : null}

      <DirectionsRepairPathField
        taxonomy={taxonomy}
        partnerType={partnerType}
        productCategoryIds={split.productCategoryIds}
        serviceSpecializationIds={split.serviceSpecializationIds}
        navigatorStageIds={navigatorStageIds}
        ownDirections={ownDirections}
        extra={split.extra}
        disabled={disabled}
        testIdPrefix={testIdPrefix ?? (catalogMode ? "cat-dirs" : "pw-dirs")}
        onChange={handleRepairPathChange}
      />

      {!catalogMode && !omitNavigatorStagesAndPrimary && primaryOptions.length > 0 ? (
        <label className={styles.primaryField}>
          <span>Основное направление</span>
          <select
            value={primaryValue}
            disabled={disabled}
            aria-label="Основное направление"
            onChange={(e) => handlePrimaryChange(e.target.value)}
          >
            <option value="">Не выбрано</option>
            {primaryOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}