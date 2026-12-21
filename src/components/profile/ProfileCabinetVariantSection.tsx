"use client";

import { useEffect, useId } from "react";
import { Panel } from "@/components/ui/Panel";
import { useCabinetVariant } from "@/lib/cabinet-variants/useCabinetVariant";
import type { ProProfileResponse } from "@/lib/types";
import {
  CabinetVariantPicker,
  type CabinetVariantPickerValue,
} from "./CabinetVariantPicker";
import styles from "./ProfileCabinetVariantSection.module.css";

type ProfileCabinetVariantSectionProps = {
  profile: ProProfileResponse;
  onProfileUpdated: (next: ProProfileResponse) => void;
};

export function ProfileCabinetVariantSection({
  profile,
  onProfileUpdated,
}: ProfileCabinetVariantSectionProps) {
  const radioName = useId();
  const {
    override,
    availableVariants,
    saving,
    error,
    syncFromProfile,
    saveOverride,
    effectiveVariant,
  } = useCabinetVariant();

  useEffect(() => {
    syncFromProfile({
      partnerType: profile.user.partnerType,
      specializations: profile.user.specializations,
      cabinetVariantOverride: profile.user.cabinetVariantOverride ?? null,
    });
  }, [
    profile.user.partnerType,
    profile.user.specializations,
    profile.user.cabinetVariantOverride,
    syncFromProfile,
  ]);

  if (availableVariants.length === 0) return null;

  const pickerValue: CabinetVariantPickerValue = override ?? "auto";

  async function handleSelect(next: Parameters<typeof saveOverride>[0]) {
    if (saving) return;
    if ((next === null && override === null) || next === override) return;
    const saved = await saveOverride(next);
    if (saved === false) return;
    onProfileUpdated({
      ...profile,
      user: {
        ...profile.user,
        cabinetVariantOverride: saved,
      },
    });
  }

  return (
    <Panel title="Вид кабинета" data-testid="profile-cabinet-variant-section">
      <p className={styles.intro}>
        Выберите, какой нарисованный вариант кабинета использовать. При выборе «Автоматически»
        подставится вариант по вашей специализации.
      </p>
      {override === null && effectiveVariant ? (
        <p className={styles.effective} role="status" data-testid="cabinet-variant-effective">
          Сейчас автоматически: {effectiveVariant.code} · {effectiveVariant.format}
        </p>
      ) : null}
      <CabinetVariantPicker
        name={radioName}
        value={pickerValue}
        variants={availableVariants}
        disabled={saving}
        onSelect={handleSelect}
      />
      {saving ? (
        <p className={styles.status} role="status">
          Сохранение…
        </p>
      ) : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </Panel>
  );
}