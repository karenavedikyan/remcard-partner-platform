"use client";

import { useId, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  downloadPartnerOwnCatalogTemplate,
  isOwnCatalogUploadCheck,
  postPartnerOwnCatalogUpload,
} from "@/lib/partner-catalog-own/api";
import {
  ownCatalogUploadRowMeta,
  ownCatalogUploadSkipHint,
} from "@/lib/partner-catalog-own/upload-row-presentation";
import type { PartnerOwnCatalogUploadRow } from "@/lib/partner-catalog-own/types";
import { num, plural, rub } from "@/lib/partner-1c-catalog/text";
import { PcIconArrowLeft, PcIconUpload } from "./Partner1cIcons";

type Props = {
  onBack: () => void;
  onApplied: () => void;
};

type Step = "pick" | "check" | "busy";

export function Partner1cCatalogOwnUpload({ onBack, onApplied }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<File | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [rows, setRows] = useState<PartnerOwnCatalogUploadRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runUpload = async (mode: "check" | "apply") => {
    const file = fileRef.current;
    if (!file) return;
    setStep("busy");
    setError(null);
    try {
      const res = await postPartnerOwnCatalogUpload(mode, file);
      if (mode === "check" && isOwnCatalogUploadCheck(res)) {
        setRows(res.rows);
        setStep("check");
        return;
      }
      if (mode === "apply" && "report" in res) {
        fileRef.current = null;
        setRows(null);
        setStep("pick");
        if (inputRef.current) inputRef.current.value = "";
        onApplied();
        return;
      }
      setError("Неожиданный ответ сервера.");
      setStep(rows ? "check" : "pick");
    } catch (err) {
      const generic =
        mode === "check" ? "Не удалось проверить файл." : "Не удалось добавить товары из файла.";
      if (err instanceof RemcardApiError && err.status === 400 && err.message.trim()) {
        setError(err.message.trim());
      } else {
        setError(generic);
      }
      setStep(rows ? "check" : "pick");
    }
  };

  const onFilesPicked = (list: FileList | null) => {
    const file = list?.[0];
    if (!file) return;
    fileRef.current = file;
    void runUpload("check");
  };

  const skippedCount = rows?.filter((r) => !r.ok).length ?? 0;
  const okCount = rows?.filter((r) => r.ok).length ?? 0;

  const downloadTemplate = async () => {
    setError(null);
    try {
      await downloadPartnerOwnCatalogTemplate();
    } catch {
      setError("Не удалось скачать шаблон.");
    }
  };

  const pickLabel = step === "busy" ? "Проверяем файл…" : "Выбрать файл";

  return (
    <section className="panel stack" data-testid="pc-own-upload">
      <button type="button" className="linkbtn pc-back" data-testid="pc-own-back" onClick={onBack}>
        <PcIconArrowLeft />
        Назад
      </button>
      <h2>Загрузить из файла</h2>
      <p className="muted small">Таблица Excel: что это, название, цена, цвет, покрытие.</p>
      <div className="row pc-own-upload-pickrow">
        <button
          type="button"
          className="btn"
          data-testid="pc-own-template"
          disabled={step === "busy"}
          onClick={() => void downloadTemplate()}
        >
          Скачать шаблон
        </button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          hidden
          data-testid="pc-own-upload-input"
          onChange={(e) => onFilesPicked(e.target.files)}
        />
        <label
          htmlFor={inputId}
          className={`btn primary${step === "busy" ? " is-busy" : ""}`}
          data-testid="pc-own-upload-pick"
        >
          <PcIconUpload />
          {pickLabel}
        </label>
      </div>
      {rows ? (
        <>
          <ul className="pc-own-list" data-testid="pc-own-upload-rows">
            {rows.map((row) => (
              <li
                key={row.row}
                className={`pc-own-row${row.ok ? "" : " pc-own-row--skip"}`}
                data-ok={row.ok ? "1" : "0"}
              >
                <div className="pc-own-row-main">
                  <strong>{row.name?.trim() || "—"}</strong>
                  {ownCatalogUploadRowMeta(row) ? (
                    <small>{ownCatalogUploadRowMeta(row)}</small>
                  ) : null}
                </div>
                <div className="pc-own-row-side">
                  {row.ok && row.price != null ? (
                    <span className="pc-own-row-price">{rub(row.price)}</span>
                  ) : (
                    <small className="pc-own-row-skip">{ownCatalogUploadSkipHint(row)}</small>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="small" data-testid="pc-own-upload-skipped">
            Не добавятся: {num(skippedCount)}.
          </p>
          <div className="row">
            <button
              type="button"
              className="btn primary"
              data-testid="pc-own-upload-apply"
              disabled={step === "busy" || okCount === 0}
              onClick={() => void runUpload("apply")}
            >
              {step === "busy"
                ? "Добавляем…"
                : `Добавить ${num(okCount)} ${plural(okCount, "позицию", "позиции", "позиций")}`}
            </button>
          </div>
        </>
      ) : null}
      {error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}