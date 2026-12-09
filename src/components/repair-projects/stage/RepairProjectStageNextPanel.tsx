"use client";

import Link from "next/link";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { repairProjectPath, repairProjectStagePath } from "@/lib/repair-projects/routes";
import {
  canRecallStage,
  canSubmitStage,
  customerVisiblePhotosCount,
  hiddenWorksPhotosCount,
  nextOpenStage,
  openTasksCount,
  runningPauseLabels,
  stageNeedsHiddenPhotos,
  submitTargetLabel,
} from "@/lib/repair-projects/stage-submit-logic";

type Props = {
  projectId: string;
  route: RepairProjectRoute;
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  compact?: boolean;
  onSubmit: () => void;
  onRecall: () => void;
  onOpenPhotos: () => void;
};

export function RepairProjectStageNextPanel({
  projectId,
  route,
  stage,
  viewer,
  compact,
  onSubmit,
  onRecall,
  onOpenPhotos,
}: Props) {
  const left = openTasksCount(stage);
  const to = submitTargetLabel(route, viewer);
  const nx = nextOpenStage(route, stage);
  const nxName = nx?.name ?? "";
  const showSubmit = canSubmitStage(viewer, stage);
  const showRecall = canRecallStage(viewer, stage);
  const whoCustomer = viewer.isLead;

  const goNextHref = nx
    ? repairProjectStagePath(projectId, nx.stageL1Id)
    : repairProjectPath(projectId);

  const goNextBtn = (
    <Link
      href={goNextHref}
      className={`btn${stage.status === "active" && !left ? "" : " primary"}`}
      data-testid={compact ? "rt-next-stage-bottom" : "rt-next-stage"}
    >
      <RtIconByName name="arrow-right" />
      <span>
        {nx
          ? nx.status === "todo"
            ? `Перейти к этапу «${nxName}»`
            : `Открыть этап «${nxName}»`
          : "К проекту"}
      </span>
    </Link>
  );

  if (stage.status === "active" && !left && showSubmit) {
    const shown = customerVisiblePhotosCount(stage);
    const needHid = stageNeedsHiddenPhotos(stage);
    const hid = hiddenWorksPhotosCount(stage);
    const okPh = shown && (!needHid || hid);
    const pauses = runningPauseLabels(stage);
    const submitBtn = (
      <RtButton
        type="button"
        variant="primary"
        data-testid={compact ? "rt-next-submit-bottom" : "rt-stage-submit"}
        onClick={onSubmit}
      >
        <RtIconByName name="flag" />
        Сдать {to}
      </RtButton>
    );
    if (compact) {
      return (
        <div className="rt-next rt-next--line" data-testid="rt-next-bottom">
          <RtIconByName name="circle-check" />
          <span>
            <strong>Все задачи выполнены.</strong> Дальше — сдать этап {to}
            {nx ? `, затем этап «${nxName}»` : ""}.
          </span>
          {submitBtn}
        </div>
      );
    }
    return (
      <div className="rt-next" data-testid="rt-next">
        <p className="rt-next-title">
          <RtIconByName name="circle-check" />
          <strong>Все задачи выполнены. Что дальше</strong>
        </p>
        <ol className="rt-next-steps">
          <li className={okPh ? "is-ok" : "is-warn"}>
            <b>Проверьте, что увидит {whoCustomer ? "заказчик" : "ведущий"}</b>
            <small>
              {shown
                ? `Фото для заказчика: ${shown}`
                : "Нет фото, которые видит заказчик"}
              {needHid
                ? ` · ${hid ? `скрытые работы: ${hid}` : "нет фото скрытых работ"}`
                : ""}
              {pauses.length ? ` · идёт пауза: ${pauses[0]}` : ""}.{" "}
              <button type="button" className="linkbtn" data-testid="rt-next-photos" onClick={onOpenPhotos}>
                {okPh ? "Открыть фото" : "Добавить фото"}
              </button>
            </small>
          </li>
        </ol>
        <p className="rt-next-text">
          {whoCustomer
            ? "Заказчик получит уведомление и примет этап или вернёт его с замечаниями."
            : "Ведущий проверит вашу часть и сдаст этап заказчику."}{" "}
          {nx
            ? `Этап «${nxName}» можно начать уже сейчас, не дожидаясь ответа.`
            : whoCustomer
              ? "После приёмки проект будет сдан, итог по деньгам и файлам останется в проекте."
              : "После приёмки ваша часть проекта закрыта."}
        </p>
        <div className="row rt-next-cta">
          {submitBtn}
          {nx ? goNextBtn : null}
        </div>
      </div>
    );
  }

  if (stage.status === "review") {
    if (compact) {
      return (
        <div className="rt-next rt-next--line" data-testid="rt-next-bottom">
          <RtIconByName name="clock" />
          <span>
            <strong>Этап сдан {to}.</strong> {nx ? `Пока ждёте ответа — этап «${nxName}».` : "Ответ придёт уведомлением."}
          </span>
          {nx ? goNextBtn : null}
        </div>
      );
    }
    return (
      <div className="rt-next" data-testid="rt-next">
        <p className="rt-next-title">
          <RtIconByName name="clock" />
          <strong>Этап на приёмке. Что дальше</strong>
        </p>
        <p className="rt-next-text">
          Этап сдан {to}. Ответ придёт уведомлением: этап примут или вернут с замечаниями.{" "}
          {nx
            ? `Пока ждёте, можно перейти к этапу «${nxName}»: приёмка идёт параллельно.`
            : "Больше этапов в вашей части нет."}
        </p>
        {stage.customerRemarks?.trim() ? (
          <p className="notice">
            <strong>Замечания заказчика:</strong> {stage.customerRemarks}
          </p>
        ) : null}
        <div className="row rt-next-cta">
          {nx ? goNextBtn : null}
          {showRecall ? (
            <RtButton type="button" variant="ghost" data-testid="rt-stage-recall" onClick={onRecall}>
              Отозвать со сдачи
            </RtButton>
          ) : null}
        </div>
      </div>
    );
  }

  if (stage.status === "done") {
    if (compact) {
      return (
        <div className="rt-next rt-next--line" data-testid="rt-next-bottom">
          <RtIconByName name="circle-check" />
          <span>
            <strong>Этап принят.</strong> {nx ? `Дальше — этап «${nxName}».` : "Ваша часть проекта закрыта."}
          </span>
          {goNextBtn}
        </div>
      );
    }
    return (
      <div className="rt-next is-done" data-testid="rt-next">
        <p className="rt-next-title">
          <RtIconByName name="circle-check" />
          <strong>
            Этап принят{nx ? `. Дальше — этап «${nxName}»` : ". Ваша часть проекта закрыта"}
          </strong>
        </p>
        <div className="row rt-next-cta">{goNextBtn}</div>
      </div>
    );
  }

  return null;
}