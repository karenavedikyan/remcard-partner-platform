"use client";

import Link from "next/link";
import {
  DOORS_CALCULATOR_HREF,
  storeCategoriesFromProContext,
} from "@/lib/door-calculator/access";
import { doorCalculatorCabinetSectionTitle } from "@/lib/door-calculator/cabinet-section-title";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { IconArrowRight } from "@/components/layout/ThemeIcons";
import styles from "./SpecialistHomeDashboard.module.css";

export function BusinessHomeDoorCalculatorEntry() {
  const presentation = useCabinetPresentation();
  const title = doorCalculatorCabinetSectionTitle(
    storeCategoriesFromProContext(presentation?.proContext),
  );
  return (
    <Link
      href={DOORS_CALCULATOR_HREF}
      className={styles.actionLine}
      aria-label={`Открыть ${title.toLowerCase()}`}
      data-testid="business-home-door-calculator"
    >
      <div>
        <h3>{title}</h3>
        <small>Расчёт заказа для клиента: проёмы, модель, сравнение, предложение</small>
      </div>
      <span className={styles.iconBtn} aria-hidden="true">
        <IconArrowRight width={20} height={20} />
      </span>
    </Link>
  );
}