"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RepairProjectRatesImportPreview } from "@/components/repair-projects/rates/RepairProjectRatesImportPreview";
import { RepairProjectRatesIntegrationDialog } from "@/components/repair-projects/rates/RepairProjectRatesIntegrationDialog";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { RtSpreadsheetFileButton } from "@/components/repair-projects/shared/RtSpreadsheetFileButton";
import { RemcardApiError } from "@/lib/api-client";
import {
  deleteRepairProjectRate,
  deleteRepairProjectRatesIntegration,
  fetchRepairProjectRates,
  fetchRepairProjects,
  patchRepairProjectRate,
  postRepairProjectRate,
  postRepairProjectRatesImport,
  postRepairProjectRatesIntegration,
} from "@/lib/repair-projects/api";
import { parseCalcDecimal } from "@/lib/repair-projects/calc-ui";
import { pluralRu } from "@/lib/repair-projects/format";
import {
  analyzeRateImportTable,
  buildRatesExportCsv,
  downloadTextFile,
  RATES_INTEGRATION_OPTIONS,
  RATES_TEMPLATE_HREF,
  validateRatesSpreadsheetFile,
} from "@/lib/repair-projects/rates-logic";
import { readRatesSpreadsheetFile } from "@/lib/repair-projects/rates-spreadsheet";
import type {
  RateImportPreviewRow,
  RepairProjectRateDto,
  RepairProjectRatesResponse,
  RepairRatesIntegrationProgram,
} from "@/lib/repair-projects/rates-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

type Props = {
  pageEyebrow: string;
};

type ImportState = {
  fileName: string;
  rows: RateImportPreviewRow[];
  expanded: boolean;
};

export function RepairProjectsRatesWorkspace({ pageEyebrow }: Props) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [screen, setScreen] = useState<RepairProjectRatesResponse | null>(null);
  const [importState, setImportState] = useState<ImportState | null>(null);
  const [importErr, setImportErr] = useState("");
  const [freshIds, setFreshIds] = useState<string[]>([]);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [integOpen, setIntegOpen] = useState(false);
  const [integProgram, setIntegProgram] = useState<RepairRatesIntegrationProgram>("1c");
  const priceQueue = useRef(Promise.resolve());

  const say = useCallback((message: string | null) => {
    setSayMessage(message);
  }, []);

  const load = useCallback(async () => {
    const [list, data] = await Promise.all([fetchRepairProjects(), fetchRepairProjectRates()]);
    setListMeta(list);
    setScreen(data);
    if (data.freshIds?.length) setFreshIds(data.freshIds);
  }, []);

  useEffect(() => {
    void load().catch(() => {
      setScreen(null);
      say("Не удалось загрузить расценки. Повторите позже.");
    });
  }, [load, say]);

  const rates = screen?.rates ?? [];
  const works = screen?.works ?? [];
  const integration = screen?.integration ?? null;

  const workSubtitle = useCallback(
    (rate: RepairProjectRateDto) => {
      if (rate.workId) {
        const w = works.find((x) => x.id === rate.workId);
        if (w) return w.name;
      }
      return rate.workName || "Свой вид работ";
    },
    [works],
  );

  const onFile = useCallback(
    async (file: File) => {
      const fileErr = validateRatesSpreadsheetFile(file);
      if (fileErr) {
        setImportErr(fileErr);
        setImportState(null);
        return;
      }
      try {
        const table = await readRatesSpreadsheetFile(file);
        const rows = analyzeRateImportTable(table, rates, works);
        if (!rows.length) {
          setImportErr(
            "В файле не нашли строк с расценками. Проверьте, что данные на первом листе, как в шаблоне.",
          );
          setImportState(null);
          return;
        }
        setImportErr("");
        setImportState({ fileName: file.name, rows, expanded: false });
      } catch {
        setImportErr(
          "Не удалось прочитать файл. Сохраните его как .xlsx или .csv по шаблону и загрузите снова.",
        );
        setImportState(null);
      }
    },
    [rates, works],
  );

  const applyImport = async () => {
    if (!importState) return;
    const payload = importState.rows
      .filter((row) => row.status === "new" || row.status === "upd")
      .map((row) => ({
        name: row.name,
        unit: row.unit,
        price: row.price,
        workId: row.workId,
        workName: row.workName,
        existingId: row.existingId,
      }));
    if (!payload.length) return;
    setBusy(true);
    try {
      const data = await postRepairProjectRatesImport({ rows: payload });
      setScreen(data);
      setFreshIds(data.freshIds ?? []);
      setImportState(null);
      const add = importState.rows.filter((x) => x.status === "new").length;
      const upd = importState.rows.filter((x) => x.status === "upd").length;
      say(`Расценки загружены: добавлено ${add}, обновлено ${upd}.`);
    } catch (caught) {
      say(caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить расценки.");
    } finally {
      setBusy(false);
    }
  };

  const enqueuePrice = (rateId: string, price: number) => {
    priceQueue.current = priceQueue.current.then(async () => {
      try {
        const data = await patchRepairProjectRate(rateId, { price });
        setScreen(data);
      } catch (caught) {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить цену.");
      }
    });
  };

  const onAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const unit = String(form.get("unit") ?? "").trim() || "шт";
    const price = parseCalcDecimal(String(form.get("price") ?? ""));
    if (!name) {
      say("Укажите название работы.");
      return;
    }
    if (price == null || price <= 0) {
      say("Укажите цену числом.");
      return;
    }
    setBusy(true);
    void postRepairProjectRate({ name, unit, price })
      .then((data) => {
        setScreen(data);
        setFreshIds(data.freshIds ?? []);
        event.currentTarget.reset();
        say("Расценка добавлена.");
      })
      .catch((caught) => {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось добавить расценку.");
      })
      .finally(() => setBusy(false));
  };

  const onDelete = (rateId: string) => {
    setBusy(true);
    void deleteRepairProjectRate(rateId)
      .then(setScreen)
      .catch((caught) => {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось удалить расценку.");
      })
      .finally(() => setBusy(false));
  };

  const onExport = () => {
    if (!rates.length) return;
    downloadTextFile(
      "RemCard-moi-rascenki.csv",
      buildRatesExportCsv(rates, works),
      "text/csv;charset=utf-8",
    );
    say("Файл с расценками выгружен: его можно править в Excel и загрузить обратно.");
  };

  const onIntegrationSubmit = async (
    body: Parameters<typeof postRepairProjectRatesIntegration>[0],
  ) => {
    setBusy(true);
    try {
      const { integration: next } = await postRepairProjectRatesIntegration(body);
      setScreen((prev) => (prev ? { ...prev, integration: next } : prev));
      setIntegOpen(false);
      say("Заявка на интеграцию отправлена.");
    } catch (caught) {
      say(caught instanceof RemcardApiError ? caught.message : "Не удалось отправить заявку.");
    } finally {
      setBusy(false);
    }
  };

  const onIntegrationCancel = () => {
    setBusy(true);
    void deleteRepairProjectRatesIntegration()
      .then(() => {
        setScreen((prev) => (prev ? { ...prev, integration: null } : prev));
        say("Заявка на интеграцию отозвана.");
      })
      .catch((caught) => {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось отозвать заявку.");
      })
      .finally(() => setBusy(false));
  };

  const countLabel = useMemo(
    () => `${rates.length} ${pluralRu(rates.length, "позиция", "позиции", "позиций")}`,
    [rates.length],
  );

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="rates"
      purchasesTodoCount={listMeta?.purchasesTodoCount}
      tasksTodoCount={listMeta?.myTasksTodoCount}
      view="rates"
    >
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      <section className="panel stack" data-testid="rt-rates">
        <div className="row between">
          <h3>Мои расценки</h3>
          <small>{countLabel}</small>
        </div>
        <p className="muted">
          Ваши цены на работы. Они подставляются в расчёты вместо цен калькулятора. Заказчик видит
          только цены в смете, которую вы ему отправили.
        </p>

        <div className="rt-import" data-testid="rt-rate-import">
          <span className="rt-ico">
            <RtIconByName name="file-spreadsheet" />
          </span>
          <div className="rt-import-text">
            <strong>Много позиций? Загрузите таблицей</strong>
            <small>
              Скачайте шаблон, впишите работы и цены в Excel и загрузите файл. До загрузки покажем,
              что добавится и где ошибки.
            </small>
          </div>
          <div className="rt-import-acts">
            <a
              className="btn rt-btn-sm"
              href={RATES_TEMPLATE_HREF}
              download="RemCard-rascenki-shablon.xlsx"
              data-testid="rt-rate-template"
            >
              <RtIconByName name="download" />
              <span>Шаблон Excel</span>
            </a>
            <RtSpreadsheetFileButton label="Загрузить таблицу" primary onPick={(file) => void onFile(file)} />
          </div>
          <p className="rt-import-more">
            Подходит .xlsx и .csv, до 500 строк.
            {rates.length ? (
              <>
                {" "}
                ·{" "}
                <button type="button" className="linkbtn" data-testid="rt-rate-export" onClick={onExport}>
                  Выгрузить мои расценки
                </button>
              </>
            ) : null}
          </p>
          {importErr ? (
            <p className="rt-import-err" role="alert">
              <RtIconByName name="circle-alert" />
              <span>{importErr}</span>
            </p>
          ) : null}
        </div>

        {importState ? (
          <RepairProjectRatesImportPreview
            fileName={importState.fileName}
            rows={importState.rows}
            expanded={importState.expanded}
            busy={busy}
            onToggleExpanded={() =>
              setImportState((prev) => (prev ? { ...prev, expanded: !prev.expanded } : prev))
            }
            onCancel={() => setImportState(null)}
            onApply={() => void applyImport()}
          />
        ) : null}

        <div className="rt-lines" data-testid="rt-rates-list">
          <div className="rt-line-row is-head rt-rate-row">
            <span>Работа</span>
            <span>Ед.</span>
            <span>Цена, ₽</span>
            <span />
          </div>
          {rates.map((rate) => (
            <div
              key={rate.id}
              className={`rt-line-row rt-rate-row${freshIds.includes(rate.id) ? " is-fresh" : ""}`}
            >
              <span data-l="Работа">
                <strong>{rate.name}</strong>
                <small>{workSubtitle(rate)}</small>
              </span>
              <span data-l="Ед.">{rate.unit}</span>
              <span data-l="Цена, ₽">
                <RtDeferredInput
                  className="rt-num"
                  inputMode="decimal"
                  inputKey={rate.id}
                  value={String(rate.price)}
                  aria-label={`Цена, ${rate.name}`}
                  onValueChange={(raw) => {
                    const price = parseCalcDecimal(raw);
                    if (price == null || price <= 0) return;
                    enqueuePrice(rate.id, price);
                  }}
                />
              </span>
              <span>
                <RtButton
                  type="button"
                  variant="icon"
                  aria-label="Удалить расценку"
                  disabled={busy}
                  onClick={() => onDelete(rate.id)}
                >
                  <RtIconByName name="trash-2" />
                </RtButton>
              </span>
            </div>
          ))}
          {!rates.length ? (
            <p className="muted rt-lines-empty">
              Расценок пока нет. Добавьте первую — и она появится в расчётах.
            </p>
          ) : null}
          <form className="rt-add rt-add--line" onSubmit={onAdd}>
            <input name="name" placeholder="Работа" aria-label="Работа" disabled={busy} />
            <input
              name="unit"
              placeholder="Ед."
              aria-label="Единица"
              className="rt-unit"
              disabled={busy}
            />
            <input
              name="price"
              inputMode="decimal"
              placeholder="Цена"
              aria-label="Цена"
              className="rt-num"
              disabled={busy}
            />
            <RtButton type="submit" disabled={busy}>
              <RtIconByName name="plus" />
              <span>Добавить</span>
            </RtButton>
          </form>
        </div>
      </section>

      <div className={`rt-integ${integration ? " is-done" : ""}`} data-testid="rt-integ">
        <RtIconByName name={integration ? "circle-check" : "plug"} />
        {integration ? (
          <>
            <span className="rt-integ-text" data-testid="rt-integ-done">
              <strong>Заявка на интеграцию отправлена · {integration.programLabel}</strong>
              <small>
                Менеджер RemCard свяжется с вами: {integration.contact}
              </small>
            </span>
            <button type="button" className="linkbtn" disabled={busy} onClick={onIntegrationCancel}>
              Отозвать
            </button>
          </>
        ) : (
          <>
            <span className="rt-integ-text">
              <strong>Интеграция с вашей программой учёта</strong>
              <small>Подключим по заявке — расценки будут обновляться сами.</small>
            </span>
            <span className="rt-integ-opts" role="group" aria-label="Варианты программы учёта">
              {RATES_INTEGRATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="rt-chip"
                  data-testid={`rt-integ-${opt.id}`}
                  onClick={() => {
                    setIntegProgram(opt.id);
                    setIntegOpen(true);
                  }}
                >
                  {opt.short}
                </button>
              ))}
            </span>
          </>
        )}
      </div>

      <RepairProjectRatesIntegrationDialog
        open={integOpen}
        initialProgram={integProgram}
        busy={busy}
        onClose={() => setIntegOpen(false)}
        onSubmit={onIntegrationSubmit}
      />

      <p className="muted">
        <Link href="/projects" className="linkbtn">
          К проектам
        </Link>
      </p>
    </RepairProjectsPageChrome>
  );
}