import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import {
  cabinetVariantMainActionHref,
  cabinetVariantNavItem,
} from "@/lib/cabinet-variants";
import { partnerHomeEmptyModel } from "./cabinet-variant-partner-home";
import styles from "./SpecialistHomeDashboard.module.css";

type Props = {
  variant: CabinetVariant;
};

export function CabinetVariantHomeEmptyStart({ variant }: Props) {
  const model = partnerHomeEmptyModel(variant);
  if (!model) return null;

  const mainHref = cabinetVariantMainActionHref(variant);
  const [, mainLabel] = variant.main;

  return (
    <section className={styles.cvEmptyStart} data-testid="cabinet-home-empty-start">
      <p className={styles.cvEmptyEyebrow}>{model.eyebrow}</p>
      <h2 className={styles.cvEmptyTitle}>{model.title}</h2>
      <p className={styles.cvEmptyIntro}>{model.intro}</p>
      {model.steps.length > 0 ? (
        <ol className={styles.cvEmptySteps}>
          {model.steps.map((step, index) => {
            const href = step.navKey
              ? cabinetVariantNavItem(step.navKey, variant).href
              : mainHref;
            return (
              <li key={step.label} className={index === 0 ? styles.cvEmptyStepNow : undefined}>
                <Link href={href} className={styles.cvEmptyStepLink}>
                  <b>{step.label}</b>
                  {step.hint ? <small>{step.hint}</small> : null}
                </Link>
              </li>
            );
          })}
        </ol>
      ) : null}
      <div className={styles.cvEmptyActions}>
        <Link
          href={mainHref}
          className={styles.cvEmptyPrimary}
          data-testid="cabinet-home-empty-main"
        >
          {mainLabel}
        </Link>
      </div>
    </section>
  );
}

export function partnerHomeEmptySkippedLabels(variant: CabinetVariant): string[] {
  return partnerHomeEmptyModel(variant)?.skippedStepLabels ?? [];
}