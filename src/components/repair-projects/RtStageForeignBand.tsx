"use client";

import { useRouter } from "next/navigation";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtStageForeignBandMarkup } from "@/components/repair-projects/RtStageForeignBandMarkup";
import type {
  RepairProjectDetailResponse,
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { patchRepairProjectRights } from "@/lib/repair-projects/api";
import { repairProjectPath } from "@/lib/repair-projects/routes";
import { stageOwnExecutorNames, stageDelegatedWhoLine } from "@/lib/repair-projects/ownership";
import type { TeamMode } from "@/lib/repair-projects/team-rights-logic";

type Props = {
  projectId: string;
  r: RepairProjectRoute;
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  mode: TeamMode;
  leadMemberId: string | null;
  busy?: boolean;
  onEnableView?: () => void;
  onBusy?: (busy: boolean) => void;
  onDetailChange?: (next: RepairProjectDetailResponse) => void;
  onSay?: (message: string | null) => void;
};

export function RtStageForeignBand({
  projectId,
  r,
  stage,
  viewer,
  mode,
  leadMemberId,
  busy,
  onEnableView,
  onBusy,
  onDetailChange,
  onSay,
}: Props) {
  const router = useRouter();
  const executors = stageOwnExecutorNames(
    stage,
    r.members,
    viewer.memberId,
    leadMemberId,
  );
  const whoShort = stageDelegatedWhoLine(stage, r.members, viewer.memberId, leadMemberId);
  const whoLine = whoShort || executors;

  const openRights = () => {
    router.push(`${repairProjectPath(projectId)}?tab=team&scrollTeamEdit=1`);
  };

  const enableView = () => {
    if (onEnableView) {
      onEnableView();
      return;
    }
    if (!onDetailChange || !onSay) return;
    onBusy?.(true);
    void (async () => {
      try {
        const next = await patchRepairProjectRights(projectId, { leadSeesTeamWork: true });
        onDetailChange(next);
        onSay("Вы снова видите работу исполнителей.");
      } catch {
        onSay("Не удалось изменить права.");
      } finally {
        onBusy?.(false);
      }
    })();
  };

  return (
    <RtStageForeignBandMarkup
      mode={mode}
      whoLine={whoLine}
      busy={busy}
      onOpenRights={openRights}
      onEnableView={enableView}
      enableViewButton={
        <RtButton
          type="button"
          className="rt-btn-sm"
          data-testid="rt-team-view-on"
          disabled={busy}
          onClick={enableView}
        >
          <RtIconByName name="eye" />
          Включить просмотр
        </RtButton>
      }
      settingsButton={
        <RtButton
          type="button"
          className="rt-btn-sm"
          data-testid="rt-stage-rights"
          disabled={busy}
          onClick={openRights}
        >
          <RtIconByName name="sliders-horizontal" />
          Настройки
        </RtButton>
      }
    />
  );
}