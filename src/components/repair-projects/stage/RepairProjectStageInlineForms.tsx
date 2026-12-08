"use client";

import { FormEvent, useRef } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  EXPENSE_KIND_LABELS,
  PHOTO_CATEGORIES,
  parseExpenseSum,
} from "@/lib/repair-projects/stage-extras-logic";
import type { RepairStagePhotoCategory } from "@/lib/repair-projects/detail-types";

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

type PhotoFormProps = {
  stepId?: string | null;
  subStageId?: string | null;
  busy?: boolean;
  onSubmit: (body: {
    file: File;
    category: RepairStagePhotoCategory;
    title?: string;
    stepId?: string | null;
    subStageId?: string | null;
  }) => void | Promise<void>;
};

export function RepairProjectStagePhotoForm({
  stepId,
  subStageId,
  busy,
  onSubmit,
}: PhotoFormProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const onForm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    const category = String(fd.get("category") || "process") as RepairStagePhotoCategory;
    const title = String(fd.get("title") || "").trim() || undefined;
    await onSubmit({ file, category, title, stepId, subStageId });
    e.currentTarget.reset();
    if (fileRef.current) fileRef.current.value = "";
  };
  return (
    <form className="rt-add rt-add--photo" data-rt-form="photo" onSubmit={(e) => void onForm(e)}>
      <select name="category" aria-label="Категория фото" data-testid="rt-photo-cat">
        {PHOTO_CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <input name="title" placeholder="Подпись (необязательно)" aria-label="Подпись" maxLength={80} />
      <input ref={fileRef} type="file" accept={PHOTO_ACCEPT} aria-label="Файл фото" required />
      <RtButton type="submit" disabled={busy}>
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