"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RepairProjectRatesImportPreview } from "@/components/repair-projects/rates/RepairProjectRatesImportPreview";
import { RepairProjectRatesIntegrationDialog } from "@/components/repair-projects/rates/RepairProjectRatesIntegrationDialog";
import { useRepairProjectsStaffGate } from "@/components/repair-projects/RepairProjectsStaffRedirect";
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
  postRepairProjectRatesImportCommit,
  postRepairProjectRatesImportPreview,
  postRepairProjectRatesIntegration,
  repairProjectRatesExportHref,
  repairProjectRatesTemplateHref,
} from "@/lib/repair-projects/api";
import { parseCalcDecimal } from "@/lib/repair-projects/calc-ui";
import { pluralRu } from "@/lib/repair-projects/format";
import { RATES_INTEGRATION_OPTIONS, validateRatesSpreadsheetFile } from "@/lib/repair-projects/rates-logic";
import type {
  RateImportPreviewRow,
  RepairProjectRateDto,
  RepairProjectRatesResponse,
  RepairRatesIntegrationProgram,
} from "@/lib/repair-projects/rates-types";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import { publishRepairProjectsListMeta } from "@/lib/repair-projects/repair-projects-viewer-mode";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

type Props = {
  pageEyebrow: string;
};

type ImportState = {
  file: File;
  fileName: string;
  rows: RateImportPreviewRow[];
  expanded: boolean;
};

function mergeRateIntoScreen(
  screen: RepairProjectRatesResponse,
  rate: RepairProjectRateDto,
): RepairProjectRatesResponse {
  const index = screen.rates.findIndex((row) => row.id === rate.id);
  const rates =
    index >= 0
      ? screen.rates.map((row, i) => (i === index ? rate : row))
      : [...screen.rates, rate];
  return { ...screen, rates, count: rates.length };
}

function removeRateFromScreen(
  screen: RepairProjectRatesResponse,
  rateId: string,
): RepairProjectRatesResponse {
  const rates = screen.rates.filter((row) => row.id !== rateId);
  return { ...screen, rates, count: rates.length };
}

function rateWorkSubtitle(rate: RepairProjectRateDto): string {
  return rate.workName?.trim() || "Свой вид работ";
}

function wholeRubles(raw: string): number | null {
  const parsed = parseCalcDecimal(raw);
  if (parsed == null || parsed <= 0) return null;
  return Math.round(parsed);
}

export function RepairProjectsRatesWorkspace({ pageEyebrow }: Props) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [listMetaPending, setListMetaPending] = useState(true);
  const staffGate = useRepairProjectsStaffGate({
    listMeta,
    listMetaLoading: listMetaPending,
  });
  const [screen, setScreen] = useState<RepairProjectRatesResponse | null>(null);
  const [importState, setImportState] = useState<ImportState | null>(null);
  const [importErr, setImportErr] = useState("");
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [integOpen, setIntegOpen] = useState(false);
  const [integProgram, setIntegProgram] = useState<RepairRatesIntegrationProgram>("1c");
  const priceQueue = useRef(Promise.resolve());

  const say = useCallback((message: string | null) => {
    setSayMessage(message);
  }, []);

  const load = useCallback(async () => {
    setListMetaPending(true);
    setSayMessage(null);
    try {
      const list = await fetchRepairProjects();
      publishRepairProjectsListMeta(list);
      setListMeta(list);
    } catch {
      setListMetaPending(false);
      setScreen(null);
      say("Не удалось загрузить расценки. Повторите позже.");
      return;
    }
    setListMetaPending(false);
    try {
      const data = await fetchRepairProjectRates();
      setScreen(data);
    } catch {
      setScreen(null);
      say("Не удалось загрузить расценки. Повторите позже.");
    }
  }, [say]);

  useEffect(() => {
    void load();
  }, [load]);

  const rates = screen?.rates ?? [];
  const integrationRequest = screen?.integrationRequest ?? null;

  const onFile = useCallback(
    async (file: File) => {
      const fileErr = validateRatesSpreadsheetFile(file);
      if (fileErr) {
        setImportErr(fileErr);
        setImportState(null);
        return;
      }
      setBusy(true);
      try {
        const data = await postRepairProjectRatesImportPreview(file);
        if (!data.rows.length) {
          setImportErr(
            "В файле не нашли строк с расценками. Проверьте, что данные на первом листе, как в шаблоне.",
          );
          setImportState(null);
          return;
        }
        setImportErr("");
        setImportState({
          file,
          fileName: data.fileName || file.name,
          rows: data.rows,
          expanded: false,
        });
      } catch (caught) {
        setImportErr(
          caught instanceof RemcardApiError
            ? caught.message
            : "Не удалось прочитать файл. Сохраните его как .xlsx или .csv по шаблону и загрузите снова.",
        );
        setImportState(null);
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const applyImport = async () => {
    if (!importState) return;
    setBusy(true);
    try {
      const data = await postRepairProjectRatesImportCommit(importState.file);
      setScreen((prev) =>
        prev
          ? { ...prev, rates: data.rates, count: data.rates.length }
          : { scope: "user", rates: data.rates, count: data.rates.length, max: 2000, integrationRequest: null },
      );
      setImportState(null);
      const { added, updated } = data.applied;
      say(`Расценки загружены: добавлено ${added}, обновлено ${updated}.`);
    } catch (caught) {
      say(caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить расценки.");
    } finally {
      setBusy(false);
    }
  };

  const enqueuePrice = (rateId: string, price: number) => {
    priceQueue.current = priceQueue.current.then(async () => {
      try {
        const updated = await patchRepairProjectRate(rateId, { price });
        setScreen((prev) => (prev ? mergeRateIntoScreen(prev, updated) : prev));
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
    const price = wholeRubles(String(form.get("price") ?? ""));
    if (!name) {
      say("Укажите название работы.");
      return;
    }
    if (price == null) {
      say("Укажите цену целым числом рублей.");
      return;
    }
    setBusy(true);
    void postRepairProjectRate({ name, unit, price })
      .then((created) => {
        setScreen((prev) => (prev ? mergeRateIntoScreen(prev, created) : prev));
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
      .then(() => setScreen((prev) => (prev ? removeRateFromScreen(prev, rateId) : prev)))
      .catch((caught) => {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось удалить расценку.");
      })
      .finally(() => setBusy(false));
  };

  const onIntegrationSubmit = async (
    body: Parameters<typeof postRepairProjectRatesIntegration>[0],
  ) => {
    setBusy(true);
    try {
      const next = await postRepairProjectRatesIntegration(body);
      setScreen((prev) => (prev ? { ...prev, integrationRequest: next } : prev));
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
      .then(() => setScreen((prev) => (prev ? { ...prev, integrationRequest: null } : prev)))
      .catch((caught) => {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось отозвать заявку.");
      })
      .finally(() => setBusy(false));
  };

  const countLabel = useMemo(
    () => `${rates.length} ${pluralRu(rates.length, "позиция", "позиции", "позиций")}`,
    [rates.length],
  );

  const integrationLabel =
    integrationRequest?.programLabel ||
    RATES_INTEGRATION_OPTIONS.find((opt) => opt.id === integrationRequest?.program)?.label ||
    integrationRequest?.program;

  if (staffGate === "redirecting") return null;

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="rates"
      showPeopleTab={repairProjectsShowPeopleTab(listMeta?.projects ?? [])}
      listMeta={listMeta}
      listMetaLoading={listMetaPending}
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
              href={repairProjectRatesTemplateHref()}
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
                <a
                  className="linkbtn"
                  href={repairProjectRatesExportHref("csv")}
                  download
                  data-testid="rt-rate-export"
                >
                  Выгрузить мои расценки
                </a>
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
            <div key={rate.id} className="rt-line-row rt-rate-row">
              <span data-l="Работа">
                <strong>{rate.name}</strong>
                <small>{rateWorkSubtitle(rate)}</small>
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
                    const price = wholeRubles(raw);
                    if (price == null) return;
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

      <div className={`rt-integ${integrationRequest ? " is-done" : ""}`} data-testid="rt-integ">
        <RtIconByName name={integrationRequest ? "circle-check" : "plug"} />
        {integrationRequest ? (
          <>
            <span className="rt-integ-text" data-testid="rt-integ-done">
              <strong>Заявка на интеграцию отправлена · {integrationLabel}</strong>
              <small>Менеджер RemCard свяжется с вами: {integrationRequest.contact}</small>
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