"use client";

import { useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtShowToggle } from "@/components/repair-projects/calc/RtShowToggle";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import {
  RepairProjectStagePhotoForm,
} from "@/components/repair-projects/stage/RepairProjectStageInlineForms";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectViewer,
  RepairStagePhoto,
} from "@/lib/repair-projects/detail-types";
import {
  PHOTO_CATEGORIES,
  canEditStagePhoto,
  canMutateStageExtras,
  memberAuthorLabel,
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

  const groups = useMemo(() => {
    const navStage = navigator.stages.find((s) => s.id === stageL1Id);
    const steps = (navStage?.steps ?? []).filter((step) =>
      stage.tasks.some((t) => t.stepId === step.id),
    );
    const buckets = steps.map((step) => ({
      id: step.id,
      title: step.title,
      list: photos.filter((p) => p.stepId === step.id),
    }));
    const rest = photos.filter((p) => !p.stepId || !steps.some((s) => s.id === p.stepId));
    if (rest.length) buckets.push({ id: "", title: steps.length ? "Без подэтапа" : "", list: rest });
    return buckets.filter((g) => g.list.length);
  }, [navigator, photos, stage.tasks, stageL1Id]);

  const hidden = photos.filter((p) => p.category === "hidden").length;
  const shown = photos.filter((p) => p.showToCustomer).length;
  const catLabel = (id: string) => PHOTO_CATEGORIES.find((c) => c.id === id)?.label ?? id;

  return (
    <section className="panel stack" data-testid="rt-stage-body-photos">
      {photos.length ? (
        <div className="rt-tasks-head" data-testid="rt-photos-head">
          <span>{hidden ? `Скрытые работы: ${hidden}` : `Всего: ${photos.length}`}</span>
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
        <div key={g.id || "rest"} className="rt-buy-group">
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
                catLabel={catLabel(ph.category)}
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
          busy={busy}
          onSubmit={async (body) => {
            const ok = await mutations.postPhoto(body);
            if (ok) say("Фото добавлено.");
          }}
        />
      ) : null}
      <small>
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
  catLabel,
  onShow,
  onDelete,
}: {
  photo: RepairStagePhoto;
  stage: RepairProjectRouteStage;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  catLabel: string;
  onShow: (next: boolean) => void;
  onDelete: () => void;
}) {
  const canEdit = canEditStagePhoto(viewer, stage, photo, members);
  return (
    <figure className="rt-photo" data-testid="rt-photo">
      <a href={photo.url} target="_blank" rel="noopener noreferrer">
        <img src={photo.url} alt={photo.title ?? catLabel} loading="lazy" />
      </a>
      <figcaption>
        <small>{catLabel}</small>
        {photo.title ? <strong>{photo.title}</strong> : null}
        <small>
          внёс: {memberAuthorLabel(photo.authorName, viewer, members)}
        </small>
      </figcaption>
      {viewer.isLead ? (
        <RtShowToggle
          checked={photo.showToCustomer}
          disabled={!canEdit || stage.status === "done"}
          testId="rt-photo-show"
          onChange={onShow}
        />
      ) : null}
      {canEdit && stage.status !== "done" ? (
        <button
          type="button"
          className="rt-pick-del"
          aria-label="Удалить фото"
          onClick={onDelete}
        >
          <RtIconByName name="x" />
        </button>
      ) : null}
    </figure>
  );
}