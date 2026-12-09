import type { ReactNode } from "react";
import Link from "next/link";
import {
  RtIconCalculator,
  RtIconListChecks,
  RtIconMapPin,
  RtIconRoute,
} from "@/components/repair-projects/RepairProjectIcons";

const STEPS: Array<{ icon: ReactNode; title: string; note: string }> = [
  {
    icon: <RtIconMapPin />,
    title: "Ответьте на вопросы об объекте",
    note: "Как в калькуляторе: расчёт и срок готовы сразу",
  },
  {
    icon: <RtIconCalculator />,
    title: "Выберите свои этапы и уточните расчёт",
    note: "По калькулятору или свой расчёт",
  },
  {
    icon: <RtIconListChecks />,
    title: "Ведите этапы",
    note: "Задачи, фото, расходы и команда",
  },
];

type Props = {
  onDemo?: () => void;
};

export function RepairProjectsOnboarding({ onDemo }: Props) {
  return (
    <section className="es rt-es" data-testid="rt-empty">
      <div className="es-hero">
        <div className="es-art" aria-hidden="true">
          <span className="rt-es-ico">
            <RtIconRoute width={52} height={52} strokeWidth={1.6} />
          </span>
        </div>
        <div className="es-hero-text">
          <span className="es-kicker">Проекты</span>
          <h2 className="es-title">Ведите ремонт объекта от старта до финиша</h2>
          <p className="es-lead">
            Ответьте на несколько вопросов об объекте — получите расчёт и проект по этапам.
            Заказчик видит смету и ход работ, ваша команда получает задачи.
          </p>
          <div className="es-actions">
            <Link href="/projects/new" className="btn primary" data-testid="rt-new">
              Создать проект
            </Link>
          </div>
        </div>
      </div>
      <ol className="es-steps">
        {STEPS.map((step, index) => (
          <li key={step.title} className="es-step">
            <span className="es-num">{index + 1}</span>
            <span className="es-step-ico">{step.icon}</span>
            <div>
              <strong>{step.title}</strong>
              <small>{step.note}</small>
            </div>
          </li>
        ))}
      </ol>
      <div className="es-foot">
        <span>Раздел бесплатный и доступен сразу после регистрации.</span>
        {onDemo ? (
          <button type="button" className="linkbtn" data-testid="es-show-demo" onClick={onDemo}>
            Посмотреть на примере
          </button>
        ) : null}
      </div>
    </section>
  );
}