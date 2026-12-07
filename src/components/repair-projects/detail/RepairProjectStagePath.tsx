import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { StagePathStep } from "@/lib/repair-projects/project-route-logic";

type Props = {
  at: number;
  fillPercent: number;
  steps: StagePathStep[];
};

export function RepairProjectStagePath({ at, fillPercent, steps }: Props) {
  return (
    <ol className="rt-path" data-testid="rt-path" data-rt-at={at} aria-label="Путь этапа">
      {steps.map((step, k) => {
        const cls = k < at ? "is-ok" : k === at ? "is-now" : "";
        const style =
          k === 0 && fillPercent
            ? ({ ["--fill" as string]: `${fillPercent}%` } as const)
            : undefined;
        return (
          <li
            key={step.title}
            className={cls}
            aria-current={k === at ? "step" : undefined}
            style={style}
          >
            <span className="rt-path-dot">
              {k < at ? <RtIconByName name="check" /> : k + 1}
            </span>
            <span className="rt-path-text">
              <b>{step.title}</b>
              <small>{step.subtitle}</small>
            </span>
          </li>
        );
      })}
    </ol>
  );
}