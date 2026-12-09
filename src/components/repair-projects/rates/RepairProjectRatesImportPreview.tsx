"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { formatCalcNum } from "@/lib/repair-projects/calc-ui";
import {
  countRateImportByStatus,
  rateImportApplyCount,
  RATE_IMPORT_STATUS_LABEL,
  sortRateImportPreviewRows,
} from "@/lib/repair-projects/rates-logic";
import type { RateImportPreviewRow } from "@/lib/repair-projects/rates-types";
import { pluralRu } from "@/lib/repair-projects/format";

type Props = {
  fileName: string;
  rows: RateImportPreviewRow[];
  expanded: boolean;
  busy?: boolean;
  onToggleExpanded: () => void;
  onCancel: () => void;
  onApply: () => void;
};

export function RepairProjectRatesImportPreview({
  fileName,
  rows,
  expanded,
  busy,
  onToggleExpanded,
  onCancel,
  onApply,
}: Props) {
  const sorted = sortRateImportPreviewRows(rows);
  const shown = expanded ? sorted : sorted.slice(0, 6);
  const ok = rateImportApplyCount(rows);
  const errCount = countRateImportByStatus(rows, "err");

  const stat = (status: RateImportPreviewRow["status"], label: string) => {
    const n = countRateImportByStatus(rows, status);
    if (!n) return null;
    return (
      <span key={status} className={`rt-impstat is-${status}`}>
        <b>{n}</b>
        {label}
      </span>
    );
  };

  return (
    <div className="stack rt-impcheck" data-testid="rt-rate-preview">
      <div className="row between">
        <h4>Проверьте перед загрузкой</h4>
        <small>
          {fileName} · {rows.length}{" "}
          {pluralRu(rows.length, "строка", "строки", "строк")}
        </small>
      </div>
      <div className="rt-impsum">
        {stat("new", pluralRu(countRateImportByStatus(rows, "new"), "новая", "новые", "новых"))}
        {stat("upd", "с новой ценой")}
        {stat("same", "без изменений")}
        {stat("err", "с ошибкой")}
      </div>
      <div className="rt-lines">
        <div className="rt-line-row is-head rt-imp-row">
          <span>Работа</span>
          <span>Ед.</span>
          <span>Цена, ₽</span>
          <span>Что будет</span>
        </div>
        {shown.map((row, index) => (
          <div
            key={`${row.name}-${row.unit}-${index}`}
            className={`rt-line-row rt-imp-row is-${row.status}`}
            data-testid="rt-imp-row"
          >
            <span data-l="Работа">
              <strong>{row.name || "—"}</strong>
              <small>{row.workName || "Свой вид работ"}</small>
            </span>
            <span data-l="Ед.">{row.unit}</span>
            <span data-l="Цена, ₽">{row.price ? formatCalcNum(row.price) : "—"}</span>
            <span data-l="Что будет">
              <b className="rt-impmark">{RATE_IMPORT_STATUS_LABEL[row.status]}</b>
              {row.message ? <small>{row.message}</small> : null}
            </span>
          </div>
        ))}
      </div>
      {sorted.length > 6 ? (
        <button type="button" className="rt-tg-more" data-testid="rt-rate-import-all" onClick={onToggleExpanded}>
          <RtIconByName name={expanded ? "chevron-up" : "chevron-down"} />
          {expanded
            ? "Свернуть"
            : `Показать все строки · ${sorted.length}`}
        </button>
      ) : null}
      <small className="muted">
        {errCount
          ? "Строки с ошибкой не загрузятся: поправьте их в файле и загрузите снова. "
          : ""}
        Расценки, которых нет в файле, останутся как есть.
      </small>
      <div className="row rt-imp-acts">
        {ok ? (
          <RtButton
            type="button"
            variant="primary"
            disabled={busy}
            data-testid="rt-rate-import-apply"
            onClick={onApply}
          >
            <RtIconByName name="check" />
            Загрузить {ok}{" "}
            {pluralRu(ok, "позицию", "позиции", "позиций")}
          </RtButton>
        ) : null}
        <RtButton type="button" disabled={busy} data-testid="rt-rate-import-cancel" onClick={onCancel}>
          {ok ? "Отмена" : "Закрыть"}
        </RtButton>
      </div>
    </div>
  );
}