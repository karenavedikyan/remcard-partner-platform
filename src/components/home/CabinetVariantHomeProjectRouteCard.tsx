import Link from "next/link";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RtRing } from "@/components/repair-projects/RtRing";
import {
  repairProjectRoleLine,
  repairProjectShowsYourMove,
  repairProjectStageLine,
  repairProjectStatePill,
  repairProjectCardLifecyclePill,
} from "@/lib/repair-projects/card-copy";
import { repairProjectPath } from "@/lib/repair-projects/routes";
import type { RepairProjectCard } from "@/lib/repair-projects/types";

type Props = {
  project: RepairProjectCard;
};

export function CabinetVariantHomeProjectRouteCard({ project }: Props) {
  const lifecyclePill = repairProjectCardLifecyclePill(project);
  const showMove = !lifecyclePill && repairProjectShowsYourMove(project);
  const statePill = lifecyclePill ?? repairProjectStatePill(project);
  const href = repairProjectPath(project.id);

  return (
    <Link
      href={href}
      className="rt-home-route"
      data-testid="cabinet-variant-home-project-card"
      aria-label={`Открыть проект ${project.name}`}
    >
      <div className="rt-home-route-top">
        <RtRing
          compact
          percent={project.progress}
          ariaLabel={`Готовность ${project.progress}%`}
        />
        <div>
          <strong>{project.name}</strong>
          <small>{repairProjectRoleLine(project)}</small>
        </div>
        {showMove ? (
          <RtPill tone="accent">Ваш ход · {project.myMoves}</RtPill>
        ) : (
          <RtPill tone={statePill.tone}>{statePill.label}</RtPill>
        )}
      </div>
      <p className="rt-home-route-stage">
        <RtIconByName name="route" />
        <span>{repairProjectStageLine(project)}</span>
      </p>
    </Link>
  );
}