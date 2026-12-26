"use client";

import { useCallback, useId, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { postPartnerCatalog1cUpload } from "@/lib/partner-catalog-upload/api";
import { formatMissingTrimLinksNotice } from "@/lib/partner-catalog-upload/copy";
import type { PartnerCatalog1cUploadReport } from "@/lib/partner-catalog-upload/types";
import { num } from "@/lib/partner-1c-catalog/text";
import { PcIconAlert, PcIconUpload } from "./Partner1cIcons";

type Props = {
  onApplied?: () => void;
};

type Step = "pick" | "check" | "busy";

export function Partner1cCatalog1cUpload({ onApplied }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<File[]>([]);
  const [step, setStep] = useState<Step>("pick");
  const [report, setReport] = useState<PartnerCatalog1cUploadReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  const reset = useCallback(() => {
    filesRef.current = [];
    setReport(null);
    setError(null);
    setStep("pick");
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const runUpload = async (mode: "check" | "apply") => {
    const files = filesRef.current;
    if (!files.length) return;
    setStep("busy");
    setError(null);
    try {
      const res = await postPartnerCatalog1cUpload(mode, files);
      if (mode === "check") {
        setReport(res.report);
        setStep("check");
        return;
      }
      setAppliedNotice("Выгрузка загружена в каталог.");
      reset();
      onApplied?.();
    } catch (err) {
      const generic =
        mode === "check"
          ? "Не удалось проверить файл."
          : "Не удалось загрузить выгрузку в каталог.";
      if (err instanceof RemcardApiError && err.status === 400 && err.message.trim()) {
        setError(err.message.trim());
      } else {
        setError(generic);
      }
      setStep(report ? "check" : "pick");
    }
  };

  const onFilesPicked = (list: FileList | null) => {
    if (!list?.length) return;
    filesRef.current = [...list];
    setAppliedNotice(null);
    void runUpload("check");
  };

  const head = <h3>Загрузить выгрузку из 1С</h3>;

  if (report) {
    const rows: [string, number][] = [
      ["Товаров", report.positions],
      ["Папок с названиями", report.folders],
      ["Межкомнатных дверей", report.interiorDoors],
      ["Из них с погонажем из 1С", report.doorsWithKit],
      ["Названия дверей из «Названия для сайта»", report.namedDoors],
    ];
    return (
      <section className="panel stack" data-testid="pc-upload">
        {head}
        <p className="muted">Файл проверен. Каталог пока не изменён.</p>
        <ul className="pc-trim-items">
          {rows.map(([label, value]) => (
            <li key={label}>
              <span>{label}</span>
              <b>{num(value)}</b>
            </li>
          ))}
        </ul>
        {report.missingLinks > 0 ? (
          <p className="notice accent">
            <PcIconAlert />
            <span>{formatMissingTrimLinksNotice(report.missingLinks)}</span>
          </p>
        ) : null}
        {error ? (
          <p className="notice accent" role="alert">
            {error}
          </p>
        ) : null}
        <div className="row">
          <button
            type="button"
            className="btn primary"
            data-testid="pc-upload-apply"
            disabled={step === "busy"}
            onClick={() => void runUpload("apply")}
          >
            {step === "busy" ? "Загружаем…" : "Загрузить в каталог"}
          </button>
          <button
            type="button"
            className="btn"
            data-pc-action="trim-up-cancel"
            disabled={step === "busy"}
            onClick={reset}
          >
            Отмена
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel stack" data-testid="pc-upload">
      {head}
      {appliedNotice ? <p className="notice">{appliedNotice}</p> : null}
      <p className="muted">
        Архив или четыре файла: products.json, products_group.json, price.json, stock.json. Фото в
        этой выгрузке не передаются.
      </p>
      {error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        multiple
        hidden
        data-testid="pc-upload-input"
        onChange={(e) => onFilesPicked(e.target.files)}
      />
      <div className="row">
        <button
          type="button"
          className="btn"
          data-testid="pc-upload-pick"
          disabled={step === "busy"}
          onClick={() => inputRef.current?.click()}
        >
          <PcIconUpload /> {step === "busy" ? "Проверяем…" : "Выбрать файлы"}
        </button>
      </div>
    </section>
  );
}