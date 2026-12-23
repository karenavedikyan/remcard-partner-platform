import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { partnerHomeEmptyModel } from "./cabinet-variant-partner-home";
import styles from "./SpecialistHomeDashboard.module.css";

type Props = {
  variant: CabinetVariant;
};

export function CabinetVariantHomeEmptyStart({ variant }: Props) {
  const model = partnerHomeEmptyModel(variant);
  if (!model) return null;

  const testId =
    model.kind === "today-quiet" ? "cabinet-home-today-quiet" : "cabinet-home-empty-start";

  return (
    <section className={styles.cvEmptyStart} data-testid={testId}>
      <p className={styles.cvEmptyEyebrow}>{model.eyebrow}</p>
      <h2 className={styles.cvEmptyTitle}>{model.title}</h2>
      {model.intro ? <p className={styles.cvEmptyIntro}>{model.intro}</p> : null}
      {model.steps.length > 0 ? (
        <ol className={styles.cvEmptySteps}>
          {model.steps.map((step, index) => (
            <li key={step.label} className={index === 0 ? styles.cvEmptyStepNow : undefined}>
              <div className={styles.cvEmptyStepCopy}>
                <b>{step.label}</b>
                <small>{step.hint}</small>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {model.actions.length > 0 ? (
        <div className={styles.cvEmptyActions}>
          {model.actions.map((action) => (
            <Link
              key={action.href + action.label}
              href={action.href}
              className={action.primary ? styles.cvEmptyPrimary : styles.cvEmptySecondary}
              data-testid={action.testId}
            >
              {action.label}
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}