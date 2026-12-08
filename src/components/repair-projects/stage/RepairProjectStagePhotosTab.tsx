"use client";

import { useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtShowToggle } from "@/components/repair-projects/calc/RtShowToggle";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RepairProjectStagePhotoForm } from "@/components/repair-projects/stage/RepairProjectStageInlineForms";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectViewer,
  RepairStagePhoto,
} from "@/lib/repair-projects/detail-types";
import {
  canEditStagePhoto,
  canMutateStageExtras,
  formatDayMonthRu,
  photoCategoryLabel,
  photoDisplayGroups,
} from "@/lib/repair-projects/stage-extras-logic";
import type { useRepairProjectMutations } from "@/components/repair-projects/stage/useRepairProjectMutations";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import type { RepairProjectSay } from "@/components/repair-projects/stage/useRepairProjectMutations";

type Mutations = ReturnType<typeof useRepairProjectMutations>;

type Props = {
  stage: RepairProjectRouteStage;
  stageL1Id: string;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  mutations: Mutations;
  say: RepairProjectSay;
  busy?: boolean;
  scrollForm?: boolean;
  preferredStepId?: string | null;
  onScrollFormDone?: () => void;
};

export function RepairProjectStagePhotosTab({
  stage,
  stageL1Id,
  members,
  viewer,
  navigator,
  mutations,
  say,
  busy,
  scrollForm,
  preferredStepId,
  onScrollFormDone,
}: Props) {
  const photos = stage.photos ?? [];
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const canAdd = canMutateStageExtras(viewer, stage);
  const showForm = canAdd && stage.status !== "done";

  useEffect(() => {
    if (!scrollForm) return;
    const el = document.querySelector<HTMLElement>('[data-rt-form="photo"]');
    el?.scrollIntoView({ block: "start", behavior: "smooth" });
    onScrollFormDone?.();
  }, [scrollForm, onScrollFormDone]);

  const groups = photoDisplayGroups(stage, navigator, stageL1Id, photos);
  const hidden = photos.filter((p) => p.category === "hidden").length;
  const shown = photos.filter((p) => p.showToCustomer).length;
  const hasNavSteps = (navigator.stages.find((s) => s.id === stageL1Id)?.steps?.length ?? 0) > 0;

  return (
    <section className="panel stack" data-testid="rt-stage-body-photos">
      {photos.length ? (
        <div className="rt-tasks-head" data-testid="rt-photos-head">
          <span>{hidden && hasNavSteps ? `Скрытые работы: ${hidden}` : `Всего: ${photos.length}`}</span>
          <span>
            Заказчик видит: <strong>{shown} из {photos.length}</strong>
          </span>
        </div>
      ) : (
        <p className="muted">
          Добавьте фото: до начала, скрытые работы, результат. Они пригодятся при сдаче этапа.
        </p>
      )}
      {groups.map((g) => (
        <div key={g.key} className="rt-buy-group">
          {g.title ? (
            <p className="rt-label">
              {g.title} · {g.list.length}
            </p>
          ) : null}
          <div className="rt-photos">
            {g.list.map((ph) => (
              <PhotoFigure
                key={ph.id}
                photo={ph}
                stage={stage}
                members={members}
                viewer={viewer}
                onShow={(next) =>
                  void mutations.patchPhoto(ph.id, { showToCustomer: next }).then((ok) => {
                    if (ok) say(next ? "Фото видно заказчику." : "Фото скрыто от заказчика.");
                  })
                }
                onDelete={() => setDeleteId(ph.id)}
              />
            ))}
          </div>
        </div>
      ))}
      {showForm ? (
        <RepairProjectStagePhotoForm
          stage={stage}
          stageL1Id={stageL1Id}
          navigator={navigator}
          preferredStepId={preferredStepId}
          busy={busy}
          onSubmit={async (body) => {
            const ok = await mutations.postPhoto(body);
            if (ok) say("Фото добавлено.");
          }}
        />
      ) : null}
      <small>
        {hasNavSteps
          ? "Фото привязаны к подэтапам навигатора: их можно добавить и прямо в подэтапе на вкладке «Задачи». "
          : ""}
        Фото скрытых работ — ваш аргумент в спорах и для гарантии. Заказчик видит только фото с
        отметкой «Заказчику».
      </small>
      <RtDialog
        open={deleteId != null}
        title="Удалить фото?"
        onClose={() => setDeleteId(null)}
        busy={busy}
      >
        <p>Фото исчезнет из этапа. Это действие нельзя отменить.</p>
        <div className="row">
          <RtButton variant="default" onClick={() => setDeleteId(null)}>
            Отмена
          </RtButton>
          <RtButton
            variant="primary"
            onClick={() => {
              if (!deleteId) return;
              void mutations.deletePhoto(deleteId).then((ok) => {
                if (ok) {
                  say("Фото удалено.");
                  setDeleteId(null);
                }
              });
            }}
          >
            Удалить
          </RtButton>
        </div>
      </RtDialog>
    </section>
  );
}

function PhotoFigure({
  photo,
  stage,
  members,
  viewer,
  onShow,
  onDelete,
}: {
  photo: RepairStagePhoto;
  stage: RepairProjectRouteStage;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  onShow: (next: boolean) => void;
  onDelete: () => void;
}) {
  const canEdit = canEditStagePhoto(viewer, stage, photo, members);
  const cat = photoCategoryLabel(photo.category);
  const metaDate = formatDayMonthRu(photo.createdAt);
  const hasTitle = Boolean(photo.title?.trim());
  const bold = hasTitle ? photo.title!.trim() : cat;
  const metaSmall = hasTitle
    ? `${cat}${metaDate ? ` ${metaDate}` : ""}`
    : metaDate || "";

  return (
    <figure className="rt-photo" data-testid="rt-photo">
      {canEdit && stage.status !== "done" ? (
        <details className="rt-photo-more">
          <summary aria-label="Действия с фото">⋯</summary>
          <menu>
            <button type="button" onClick={onDelete}>
              Удалить
            </button>
          </menu>
        </details>
      ) : null}
      <a href={photo.url} target="_blank" rel="noopener noreferrer" className="rt-photo-thumb">
        <img src={photo.url} alt={bold} loading="lazy" />
      </a>
      <figcaption>
        <strong>{bold}</strong>
        {metaSmall ? <small>{metaSmall}</small> : null}
        {viewer.isLead ? (
          <RtShowToggle
            checked={photo.showToCustomer}
            disabled={!canEdit || stage.status === "done"}
            label="Заказчику"
            testId="rt-photo-show"
            onChange={onShow}
          />
        ) : null}
      </figcaption>
    </figure>
  );
}