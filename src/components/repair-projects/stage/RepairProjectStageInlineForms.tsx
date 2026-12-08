"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import type { RepairStagePhotoCategory } from "@/lib/repair-projects/detail-types";
import {
  EXPENSE_KIND_LABELS,
  PHOTO_CATEGORIES,
  defaultPhotoStepValue,
  parseExpenseSum,
  photoStepOptions,
  resolvePhotoStepOption,
} from "@/lib/repair-projects/stage-extras-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

type PhotoFormProps = {
  stage: RepairProjectRouteStage;
  stageL1Id: string;
  navigator: RepairNavigatorRef;
  preferredStepId?: string | null;
  busy?: boolean;
  onSubmit: (body: {
    file: File;
    category: RepairStagePhotoCategory;
    stepId?: string | null;
    subStageId?: string | null;
  }) => void | Promise<void>;
};

export function RepairProjectStagePhotoForm({
  stage,
  stageL1Id,
  navigator,
  preferredStepId,
  busy,
  onSubmit,
}: PhotoFormProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const stepOptions = useMemo(
    () => photoStepOptions(stage, navigator, stageL1Id),
    [navigator, stage, stageL1Id],
  );
  const [stepValue, setStepValue] = useState(() =>
    defaultPhotoStepValue(stepOptions, preferredStepId ?? null),
  );

  useEffect(() => {
    setStepValue(defaultPhotoStepValue(stepOptions, preferredStepId ?? null));
  }, [preferredStepId, stepOptions]);

  const uploadFile = async (file: File) => {
    const category = (formRef.current?.elements.namedItem("cat") as HTMLSelectElement | null)
      ?.value;
    const cat = (category || "process") as RepairStagePhotoCategory;
    const { stepId, subStageId } = resolvePhotoStepOption(stepOptions, stepValue);
    await onSubmit({ file, category: cat, stepId, subStageId });
    formRef.current?.reset();
    setStepValue(defaultPhotoStepValue(stepOptions, preferredStepId ?? null));
    if (fileRef.current) fileRef.current.value = "";
  };

  const onPick = () => fileRef.current?.click();

  const onFileChange = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    void uploadFile(file);
  };

  const onForm = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onPick();
  };

  return (
    <form
      ref={formRef}
      className="rt-add"
      data-rt-form="photo"
      onSubmit={onForm}
    >
      {stepOptions.length > 1 ? (
        <select
          name="step"
          aria-label="Подэтап"
          data-testid="rt-photo-step"
          value={stepValue}
          onChange={(e) => setStepValue(e.target.value)}
        >
          {stepOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : null}
      <select name="cat" aria-label="Тип фото" data-testid="rt-photo-cat">
        {PHOTO_CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <input
        ref={fileRef}
        type="file"
        accept={PHOTO_ACCEPT}
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        onChange={() => void onFileChange()}
      />
      <RtButton type="button" disabled={busy} onClick={onPick}>
        <RtIconByName name="camera" />
        Добавить фото
      </RtButton>
    </form>
  );
}

type ExpenseFormProps = {
  busy?: boolean;
  onSubmit: (body: { kind: "m" | "w"; title: string; sum: number }) => void | Promise<void>;
};

export function RepairProjectStageExpenseForm({ busy, onSubmit }: ExpenseFormProps) {
  const onForm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const kind = (fd.get("kind") === "w" ? "w" : "m") as "m" | "w";
    const title = String(fd.get("title") || "").trim();
    const sum = parseExpenseSum(String(fd.get("sum") || ""));
    if (!title || sum == null) return;
    await onSubmit({ kind, title, sum });
    e.currentTarget.reset();
  };
  return (
    <form className="rt-add rt-add--exp" data-rt-form="expense" onSubmit={(e) => void onForm(e)}>
      <select name="kind" aria-label="Товар или услуга" data-testid="rt-exp-kind">
        <option value="m">{EXPENSE_KIND_LABELS.m[1]}</option>
        <option value="w">{EXPENSE_KIND_LABELS.w[1]}</option>
      </select>
      <input name="title" placeholder="Что купили или оплатили" aria-label="Расход" required />
      <input
        name="sum"
        inputMode="numeric"
        placeholder="Сумма, ₽"
        aria-label="Сумма"
        className="rt-num"
        required
      />
      <RtButton type="submit" disabled={busy}>
        <RtIconByName name="plus" />
        Добавить
      </RtButton>
    </form>
  );
}