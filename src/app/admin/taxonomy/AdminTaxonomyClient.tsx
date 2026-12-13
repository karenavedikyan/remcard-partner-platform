"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  decideAdminTaxonomy,
  fetchAdminTaxonomyDetail,
  fetchAdminTaxonomyProposals,
} from "@/lib/admin-taxonomy/api";
import { adminTaxonomyDecideNotice } from "@/lib/admin-taxonomy/decide-notice";
import {
  taxonomyDecisionSummary,
  taxonomySimilarForPicker,
  validateTaxonomyDecisionForm,
} from "@/lib/admin-taxonomy/decision";
import {
  TAXONOMY_FILTER_OPTIONS,
  TAXONOMY_STATUS_LABELS,
  TAXONOMY_STATUS_PILL_TONE,
  type TaxonomyStatusFilter,
} from "@/lib/admin-taxonomy/labels";
import {
  taxonomyAuthorLine,
  taxonomyAuthorsShort,
  taxonomyCatalogColumnText,
  taxonomyKindRowHint,
  taxonomyKindSectionLabel,
  taxonomyStageLabel,
  taxonomyStageOptions,
  taxonomyUsageLine,
} from "@/lib/admin-taxonomy/presentation";
import type {
  AdminTaxonomyProposalDetailWire,
  AdminTaxonomyProposalWire,
  AdminTaxonomyProposalsCountsWire,
} from "@/lib/admin-taxonomy/types";
import { fetchPartnerTaxonomy } from "@/lib/partner-taxonomy";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import { cleanTaxonomyProposalText } from "@/lib/taxonomy-proposal-normalize";
import { AdminListPlusIcon } from "@/components/admin/AdminListPlusIcon";
import { AdminStatTile } from "@/components/admin/AdminStatTile";
import { Button } from "@/components/ui/Button";
import styles from "./AdminTaxonomy.module.css";
import supplierStyles from "../suppliers/AdminSuppliers.module.css";

function formatSubmittedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function apiErrorMessage(e: unknown, fallback: string): string {
  if (e instanceof RemcardApiError) {
    return e.body?.error?.trim() || e.message || fallback;
  }
  if (e instanceof Error && e.message.trim()) {
    return e.message.trim();
  }
  return fallback;
}

export function AdminTaxonomyClient() {
  const [status, setStatus] = useState<TaxonomyStatusFilter>("PENDING");
  const [items, setItems] = useState<AdminTaxonomyProposalWire[]>([]);
  const [listCounts, setListCounts] = useState<AdminTaxonomyProposalsCountsWire>({
    pending: 0,
    added: 0,
    rejected: 0,
  });
  const [taxonomy, setTaxonomy] = useState<PartnerTaxonomyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminTaxonomyProposalDetailWire | null>(null);
  const [catalogName, setCatalogName] = useState("");
  const [stageId, setStageId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const path = taxonomy?.path ?? null;

  const counts = useMemo(
    () => ({
      PENDING: listCounts.pending,
      ADDED: listCounts.added,
      REJECTED: listCounts.rejected,
    }),
    [listCounts],
  );

  const loadList = useCallback(async (filter: TaxonomyStatusFilter) => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminTaxonomyProposals(filter);
      setItems(list.items);
      setListCounts(list.counts);
    } catch (e) {
      setError(apiErrorMessage(e, "Ошибка загрузки"));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTaxonomy = useCallback(async () => {
    try {
      setTaxonomy(await fetchPartnerTaxonomy());
    } catch {
      setTaxonomy(null);
    }
  }, []);

  useEffect(() => {
    void loadTaxonomy();
  }, [loadTaxonomy]);

  useEffect(() => {
    void loadList(status);
  }, [status, loadList]);

  const openDetail = async (proposalId: string) => {
    try {
      const row = await fetchAdminTaxonomyDetail(proposalId);
      setDetail(row);
      setCatalogName(row.originalName);
      setStageId(row.stageId ?? "");
      setRejectReason("");
      setFormError("");
    } catch (e) {
      setError(apiErrorMessage(e, "Не удалось открыть заявку"));
    }
  };

  const detailOpen = Boolean(detail);

  const closeDetail = useCallback(() => {
    dialogRef.current?.close();
    setDetail(null);
  }, []);

  useEffect(() => {
    if (!detailOpen) return;
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute("open", "");
    }
  }, [detailOpen, detail?.id]);

  const summary = detail
    ? taxonomyDecisionSummary({
        originalName: detail.originalName,
        catalogName,
        kind: detail.kind,
        taxonomy,
        contributorCount: detail.authors.length,
      })
    : "";

  const similarPick =
    detail && taxonomy
      ? taxonomySimilarForPicker(detail.originalName, detail.kind, taxonomy, detail.similar)
      : detail?.similar.map((s) => s.label) ?? [];

  async function submitDecision(mode: "add" | "reject") {
    if (!detail) return;
    const validation = validateTaxonomyDecisionForm({
      mode,
      kind: detail.kind,
      originalName: detail.originalName,
      catalogName,
      stageId,
      rejectReason,
      taxonomy,
    });
    if (!validation.ok) {
      setFormError(validation.message);
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      const body =
        mode === "reject"
          ? { action: "reject" as const, reason: rejectReason.trim() }
          : {
              action: "add" as const,
              name: cleanTaxonomyProposalText(validation.catalogName),
              stageId: validation.stageId ?? "",
            };
      const response = await decideAdminTaxonomy(detail.id, body);
      const stageLabel = taxonomyStageLabel(response.stageId ?? detail.stageId, path);
      setNotice(adminTaxonomyDecideNotice(detail, response, stageLabel));
      setDetail(null);
      await loadList(status);
      window.dispatchEvent(new CustomEvent("admin-taxonomy-changed"));
    } catch (e) {
      setFormError(apiErrorMessage(e, "Не удалось сохранить решение"));
    } finally {
      setSubmitting(false);
    }
  }

  const canDecide = detail?.status === "pending";
  const canAdd = canDecide && detail?.kind !== "STAGE";
  const stageOptions = taxonomyStageOptions(path);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Справочник</h1>
        <p>Свои варианты партнёров: подтвердить, исправить название или отклонить.</p>
      </header>

      {notice ? (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      ) : null}

      <div className={styles.kpis}>
        <AdminStatTile
          label="На проверке"
          value={counts.PENDING}
          note="Уже видны в профиле партнёра"
          active={status === "PENDING"}
          testId="tile-taxonomy-pending"
          onClick={() => {
            setStatus("PENDING");
            listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <AdminStatTile
          label="Добавлены"
          value={counts.ADDED}
          note="Подтверждены, исправлены или заменены"
          active={status === "ADDED"}
          testId="tile-taxonomy-added"
          onClick={() => {
            setStatus("ADDED");
            listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <AdminStatTile
          label="Отклонены"
          value={counts.REJECTED}
          note="Убраны из профиля, выданное действует"
          active={status === "REJECTED"}
          testId="tile-taxonomy-rejected"
          onClick={() => {
            setStatus("REJECTED");
            listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      </div>

      <section className={styles.panel} ref={listRef} data-tile-list>
        <h2>Заявки на новые пункты</h2>
        <p className="small">
          Партнёр не нашёл свою специальность на «Пути ремонта» и добавил свою. Одинаковые названия от
          разных партнёров — одна заявка.
        </p>
        <div className={styles.toolbar}>
          <select
            className={styles.filterSelect}
            aria-label="Статус заявки"
            data-testid="tax-filter"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaxonomyStatusFilter)}
          >
            {TAXONOMY_FILTER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {loading ? <span className="small">Загрузка…</span> : null}
        </div>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        {items.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.taxTable} data-testid="tax-table">
              <thead>
                <tr>
                  <th>Как написал партнёр</th>
                  <th>В справочнике</th>
                  <th>Кто добавил</th>
                  <th>Где используется</th>
                  <th>Подана</th>
                  <th>Статус</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const stageHint = taxonomyStageLabel(row.stageId, path);
                  const showStage =
                    stageHint &&
                    row.status !== "rejected" &&
                    row.status !== "merged";
                  return (
                    <tr key={row.id} data-testid={`tax-row-${row.id}`}>
                      <td>
                        <button
                          type="button"
                          className={styles.rowOpen}
                          onClick={() => void openDetail(row.id)}
                        >
                          <span className={styles.rowAvatar} aria-hidden>
                            <AdminListPlusIcon size={18} />
                          </span>
                          <span>
                            <strong>«{row.originalName}»</strong>
                            <span className={styles.rowMeta}>
                              {row.number} · {taxonomyKindRowHint(row.kind)}
                              {showStage ? ` · этап ${stageHint}` : ""}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td>
                        <span className="muted">{taxonomyCatalogColumnText(row)}</span>
                      </td>
                      <td>
                        {taxonomyAuthorsShort(row)}
                        <br />
                        <span className="small muted">{row.authors[0]?.city ?? ""}</span>
                      </td>
                      <td>
                        <span className="muted">{taxonomyUsageLine(row)}</span>
                      </td>
                      <td>{formatSubmittedAt(row.createdAt)}</td>
                      <td>
                        <span
                          className={styles.statusPill}
                          data-tone={TAXONOMY_STATUS_PILL_TONE[row.status]}
                        >
                          {TAXONOMY_STATUS_LABELS[row.status]}
                        </span>
                      </td>
                      <td>
                        <Button
                          type="button"
                          className="small"
                          onClick={() => void openDetail(row.id)}
                        >
                          {row.status === "pending" ? "Рассмотреть" : "Открыть"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="small">Заявок с таким статусом нет.</p>
        )}
      </section>

      <section className={styles.panel}>
        <h2>Что происходит после решения</h2>
        <ol className={styles.flowList}>
          <li>
            <strong>Подтвердить</strong>
            <span>Название остаётся как у партнёра и появляется в общем списке для всех.</span>
          </li>
          <li>
            <strong>Исправить и добавить</strong>
            <span>
              У партнёра в профиле, каталоге, приглашениях и сертификатах название меняется на
              исправленное.
            </span>
          </li>
          <li>
            <strong>Заменить на существующий</strong>
            <span>
              Если такой пункт уже есть, новый не создаётся: у партнёра вариант заменяется на пункт из
              списка.
            </span>
          </li>
          <li>
            <strong>Отклонить</strong>
            <span>
              Вариант убирается из профиля и новых приглашений. Уже выданные приглашения и сертификаты
              действуют на прежних условиях. Партнёр видит причину.
            </span>
          </li>
        </ol>
        <p className={styles.flowFoot}>
          Каждое решение — уведомление партнёру в кабинет и в выбранный им мессенджер. Новая заявка —
          уведомление администратору (настраивается в «Уведомлениях»).
        </p>
      </section>

      {detail ? (
        <dialog
          ref={dialogRef}
          className={supplierStyles.detailDialog}
          data-testid="tax-detail-dialog"
          aria-labelledby="tax-detail-title"
          onCancel={(event) => {
            event.preventDefault();
            closeDetail();
          }}
        >
          <form
            method="dialog"
            className={styles.card}
            data-testid="tax-card"
            onSubmit={(e) => e.preventDefault()}
          >
            <h2 id="tax-detail-title">Заявка в справочник</h2>
            <p>
              <span
                className={styles.statusPill}
                data-tone={TAXONOMY_STATUS_PILL_TONE[detail.status]}
              >
                {TAXONOMY_STATUS_LABELS[detail.status]}
              </span>{" "}
              <span className="muted">
                {detail.number} · подана: {formatSubmittedAt(detail.createdAt)}
              </span>
            </p>

            <h3>Заявка</h3>
            <dl className={styles.dl}>
              <div>
                <dt>Как написал партнёр</dt>
                <dd>«{detail.originalName}»</dd>
              </div>
              <div>
                <dt>Раздел</dt>
                <dd>{taxonomyKindSectionLabel(detail.kind)}</dd>
              </div>
              {!canDecide &&
              taxonomyStageLabel(detail.stageId, path) &&
              detail.status !== "rejected" &&
              detail.status !== "merged" ? (
                <div>
                  <dt>Этап на «Пути ремонта»</dt>
                  <dd>{taxonomyStageLabel(detail.stageId, path)}</dd>
                </div>
              ) : null}
              <div>
                <dt>Кто добавил</dt>
                <dd>
                  {detail.authors.length
                    ? detail.authors.map((a) => (
                        <span key={a.userId}>
                          {taxonomyAuthorLine(a)}
                          <br />
                        </span>
                      ))
                    : "—"}
                </dd>
              </div>
              <div>
                <dt>Уже используется</dt>
                <dd>{taxonomyUsageLine(detail)}</dd>
              </div>
            </dl>

            {canDecide ? (
              <>
                {canAdd ? (
                  <>
                    <h3>Название в справочнике</h3>
                    <label className={styles.field} htmlFor="tax-name">
                      <span>Можно исправить: опечатки, регистр, лишние слова</span>
                      <input
                        id="tax-name"
                        className={styles.taxInput}
                        data-testid="tax-name"
                        maxLength={80}
                        value={catalogName}
                        onChange={(e) => setCatalogName(e.target.value)}
                      />
                    </label>
                    {similarPick.length ? (
                      <div className={styles.similarRow} data-testid="tax-similar">
                        <span className="muted">Похожие в справочнике:</span>
                        {similarPick.map((name) => (
                          <Button
                            key={name}
                            type="button"
                            variant="secondary"
                            className="small"
                            onClick={() => setCatalogName(name)}
                          >
                            {name}
                          </Button>
                        ))}
                      </div>
                    ) : null}
                    <label className={styles.field} htmlFor="tax-stage">
                      <span>
                        Этап на «Пути ремонта»
                        {detail.stageId != null && detail.stageId !== ""
                          ? " — партнёр добавлял на этом этапе"
                          : ""}
                      </span>
                      <select
                        id="tax-stage"
                        className={styles.taxInput}
                        data-testid="tax-stage"
                        value={stageId}
                        onChange={(e) => setStageId(e.target.value)}
                      >
                        <option value="">Выберите этап</option>
                        {stageOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                ) : null}
                {canAdd ? (
                  <div className={styles.summaryBox} data-testid="tax-summary">
                    <p>{summary}</p>
                  </div>
                ) : (
                  <div className={styles.summaryBox} data-testid="tax-summary">
                    <p>Заявка на этап: добавление через этот экран недоступно, можно только отклонить.</p>
                  </div>
                )}
                <label className={styles.field} htmlFor="tax-reason">
                  <span>
                    Причина отказа — только если отклоняете. Выданные приглашения и сертификаты
                    остаются
                  </span>
                  <textarea
                    id="tax-reason"
                    className={styles.taxInput}
                    rows={2}
                    placeholder="Например: это не вид работ"
                    data-testid="tax-reason"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                </label>
                <p className="small">
                  Партнёр получит уведомление: кабинет и выбранный им мессенджер.
                </p>
                <p className={styles.error} role="alert" data-testid="tax-error">
                  {formError}
                </p>
              </>
            ) : (
              <div className={styles.summaryBox}>
                <p>
                  {detail.status === "rejected"
                    ? `Причина отказа: ${detail.rejectReason ?? "—"}`
                    : detail.status === "pending"
                      ? "Решение принимают владелец проекта и администратор."
                      : detail.status === "merged"
                        ? `У партнёра вариант заменён на «${detail.finalName}» из общего списка.`
                        : detail.status === "renamed"
                          ? `Название исправлено: «${detail.finalName}». У партнёра оно обновилось везде.`
                          : `«${detail.finalName}» добавлен в общий список.`}
                </p>
              </div>
            )}

            <div className={styles.dialogActions}>
              {canDecide ? (
                <>
                  {canAdd ? (
                    <Button
                      type="button"
                      disabled={submitting}
                      data-testid="tax-ok"
                      onClick={() => void submitDecision("add")}
                    >
                      Добавить
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={submitting}
                    data-testid="tax-no"
                    onClick={() => void submitDecision("reject")}
                  >
                    Отклонить
                  </Button>
                </>
              ) : null}
              <Button type="button" variant="secondary" onClick={closeDetail}>
                Закрыть
              </Button>
            </div>
          </form>
        </dialog>
      ) : null}
    </div>
  );
}