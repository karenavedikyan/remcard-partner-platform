import styles from "./registration-join.module.css";

const BASE_STAGES = [
  { id: "types", label: "Тип партнёра" },
  { id: "data", label: "Ваши данные" },
  { id: "auth", label: "Подтверждение" },
  { id: "done", label: "Кабинет" },
] as const;

const DIRECTIONS_STAGE = { id: "directions", label: "Категории" } as const;

export type JoinProgressStage = (typeof BASE_STAGES)[number]["id"] | typeof DIRECTIONS_STAGE.id;

export function JoinProgress({
  current,
  layout = "wizard",
  includeDirections = false,
}: {
  current: JoinProgressStage;
  /** Types registration page matches frozen prototype progress layout. */
  layout?: "wizard" | "typesRegistration";
  /** Company / store / specialist: insert «Категории» between data and confirmation. */
  includeDirections?: boolean;
}) {
  const stages = includeDirections
    ? ([
        BASE_STAGES[0],
        BASE_STAGES[1],
        DIRECTIONS_STAGE,
        BASE_STAGES[2],
        BASE_STAGES[3],
      ] as const)
    : BASE_STAGES;
  const currentIndex = stages.findIndex((s) => s.id === current);
  const listClass =
    layout === "typesRegistration"
      ? `${styles.entryProgress} ${styles.entryProgressTypesRegistration}`
      : styles.entryProgress;
  return (
    <ol
      className={listClass}
      aria-label="Этапы регистрации"
      data-stages={stages.length}
    >
      {stages.map((stage, index) => (
        <li key={stage.id} aria-current={index === currentIndex ? "step" : undefined}>
          <span>{index + 1}</span>
          {stage.label}
        </li>
      ))}
    </ol>
  );
}
