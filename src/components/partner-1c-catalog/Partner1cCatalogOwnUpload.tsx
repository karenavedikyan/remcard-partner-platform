"use client";

import { useCallback, useId, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  downloadPartnerOwnCatalogTemplate,
  isOwnCatalogUploadCheck,
  postPartnerOwnCatalogUpload,
} from "@/lib/partner-catalog-own/api";
import type { PartnerOwnCatalogUploadRow } from "@/lib/partner-catalog-own/types";
import { num, plural } from "@/lib/partner-1c-catalog/text";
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

  const resetFile = useCallback(() => {
    fileRef.current = null;
    setRows(null);
    setError(null);
    setStep("pick");
    if (inputRef.current) inputRef.current.value = "";
  }, []);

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
        resetFile();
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

  return (
    <section className="panel stack" data-testid="pc-own-upload">
      <button type="button" className="linkbtn pc-back" data-testid="pc-own-back" onClick={onBack}>
        <PcIconArrowLeft />
        Назад
      </button>
      <h2>Загрузить из файла</h2>
      <p className="muted small">
        Скачайте шаблон Excel, заполните строки и загрузите файл до 2 МБ. Сначала покажем проверку
        строк.
      </p>
      <div className="row">
        <button type="button" className="btn" data-testid="pc-own-template" onClick={() => void downloadTemplate()}>
          Скачать шаблон
        </button>
      </div>
      {rows ? (
        <>
          <p className="small" data-testid="pc-own-upload-summary">
            Готово к добавлению: <strong>{num(okCount)}</strong>
            {skippedCount > 0 ? (
              <>
                {" "}
                · пропущено: <strong>{num(skippedCount)}</strong>{" "}
                {plural(skippedCount, "строка", "строки", "строк")}
              </>
            ) : null}
          </p>
          <div className="pc-table-wrap">
            <table className="pc-table" data-testid="pc-own-upload-rows">
              <thead>
                <tr>
                  <th>Строка</th>
                  <th>Вид</th>
                  <th>Название</th>
                  <th>Цена</th>
                  <th>Проверка</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.row} data-ok={row.ok ? "1" : "0"}>
                    <td>{row.row}</td>
                    <td>{row.kind || "—"}</td>
                    <td>{row.name || "—"}</td>
                    <td>{row.price != null ? num(row.price) : "—"}</td>
                    <td>
                      <small>{row.ok ? "Ок" : row.message || "Пропуск"}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn primary"
              data-testid="pc-own-upload-apply"
              disabled={step === "busy" || okCount === 0}
              onClick={() => void runUpload("apply")}
            >
              {step === "busy" ? "Добавляем…" : "Добавить в каталог"}
            </button>
            <button type="button" className="btn" disabled={step === "busy"} onClick={resetFile}>
              Другой файл
            </button>
          </div>
        </>
      ) : (
        <>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            hidden
            data-testid="pc-own-upload-input"
            onChange={(e) => onFilesPicked(e.target.files)}
          />
          <label htmlFor={inputId} className="btn" data-testid="pc-own-upload-pick">
            <PcIconUpload />
            {step === "busy" ? "Проверяем файл…" : "Выбрать файл"}
          </label>
        </>
      )}
      {error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}