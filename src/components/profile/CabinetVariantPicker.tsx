"use client";

import {
  cabinetVariantPickerHint,
  cabinetVariantPickerTitle,
} from "@/lib/cabinet-variants/picker-copy";
import type { CabinetVariant, CabinetVariantId } from "@/lib/cabinet-variants/types";
import styles from "./CabinetVariantPicker.module.css";

export type CabinetVariantPickerValue = CabinetVariantId | "auto";

type CabinetVariantPickerProps = {
  name: string;
  value: CabinetVariantPickerValue;
  variants: readonly CabinetVariant[];
  disabled?: boolean;
  onSelect: (value: CabinetVariantId | null) => void;
};

export function CabinetVariantPicker({
  name,
  value,
  variants,
  disabled = false,
  onSelect,
}: CabinetVariantPickerProps) {
  return (
    <fieldset className={styles.fieldset} disabled={disabled} data-testid="cabinet-variant-picker">
      <legend className="sr-only">Вид кабинета</legend>
      <label className={styles.option}>
        <input
          type="radio"
          name={name}
          value="auto"
          checked={value === "auto"}
          onChange={() => onSelect(null)}
        />
        <span>
          <strong>Автоматически</strong>
          <span className={styles.hint}>
            По специализации и типу партнёра, как в матрице вариантов
          </span>
        </span>
      </label>
      {variants.map((variant) => (
        <label key={variant.id} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={variant.id}
            checked={value === variant.id}
            onChange={() => onSelect(variant.id)}
          />
          <span>
            <strong>
              {variant.code} · {cabinetVariantPickerTitle(variant)}
            </strong>
            <span className={styles.hint}>{cabinetVariantPickerHint(variant)}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}