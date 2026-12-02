"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  approveAdminSupplier,
  fetchAdminSupplierDetail,
  fetchAdminSuppliers,
  rejectAdminSupplier,
  restoreAdminSupplier,
  revokeAdminSupplier,
  reviseAdminSupplier,
} from "@/lib/admin-suppliers/api";
import {
  SUPPLIER_FILTER_OPTIONS,
  SUPPLIER_STATUS_LABELS,
  type SupplierStatusFilter,
} from "@/lib/admin-suppliers/labels";
import type {
  AdminSupplierCategoryWire,
  AdminSupplierDetailWire,
  AdminSupplierListItemWire,
} from "@/lib/admin-suppliers/types";
import { Button } from "@/components/ui/Button";
import styles from "./AdminSuppliers.module.css";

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

function categoryLabels(categories: AdminSupplierListItemWire["categories"]): string {
  if (!categories.length) return "—";
  return categories
    .map((c) => (typeof c === "string" ? c : c.categoryLabel || c.category))
    .join(", ");
}

function StatTile({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className={styles.statTile}>
      <span className="small">{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export function AdminSuppliersClient() {
  const [status, setStatus] = useState<SupplierStatusFilter>("ALL");
  const [allItems, setAllItems] = useState<AdminSupplierListItemWire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminSupplierDetailWire | null>(null);
  const [detailOrgId, setDetailOrgId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [categoryDraft, setCategoryDraft] = useState<Record<string, boolean>>({});
  const detailDialogRef = useRef<HTMLDialogElement>(null);

  const counts = useMemo(() => {
    return {
      PENDING: allItems.filter((i) => i.status === "PENDING").length,
      REVISED: allItems.filter((i) => i.status === "REVISED").length,
      APPROVED: allItems.filter((i) => i.status === "APPROVED" || i.status === "REVOKED").length,
      REJECTED: allItems.filter((i) => i.status === "REJECTED").length,
      ALL: allItems.length,
    };
  }, [allItems]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminSuppliers("ALL");
      setAllItems(res);
    } catch (e) {
      setError(e instanceof RemcardApiError ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredItems = useMemo(() => {
    if (status === "ALL") return allItems;
    if (status === "APPROVED") {
      return allItems.filter((i) => i.status === "APPROVED" || i.status === "REVOKED");
    }
    return allItems.filter((i) => i.status === status);
  }, [allItems, status]);

  const openDetail = async (organizationId: string) => {
    try {
      const row = await fetchAdminSupplierDetail(organizationId);
      setDetail(row);
      setDetailOrgId(organizationId);
      setNote("");
      setCategoryDraft(
        Object.fromEntries(row.categories.map((c) => [c.category, c.approved])),
      );
    } catch (e) {
      setError(e instanceof RemcardApiError ? e.message : "Не удалось открыть заявку");
    }
  };

  const listRow = allItems.find((i) => i.organizationId === detailOrgId);
  const detailOpen = Boolean(detail && listRow);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;
    if (!detailOpen) {
      if (dialog.open) dialog.close();
      return;
    }
    if (dialog.open) return;
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute("open", "");
    }
  }, [detailOpen]);

  const closeDetail = () => {
    detailDialogRef.current?.close();
    setDetail(null);
    setDetailOrgId(null);
  };

  const runAction = async (
    action: "approve" | "revise" | "reject" | "revoke" | "restore",
  ) => {
    if (!detailOrgId || !detail) return;
    if (listRow?.isBootstrapSupplier) return;
    try {
      if (action === "approve") {
        const categories: AdminSupplierCategoryWire[] = detail.categories.map((c) => ({
          ...c,
          approved: categoryDraft[c.category] ?? false,
          note: categoryDraft[c.category] ? note : note,
        }));
        const approved = categories.filter((c) => c.approved);
        if (!approved.length) {
          setError("Выберите хотя бы одну категорию или отклоните заявку.");
          return;
        }
        await approveAdminSupplier(detailOrgId, {
          categories: categories.map((c) => ({
            category: c.category,
            approved: Boolean(categoryDraft[c.category]),
            note: note || undefined,
          })),
        });
      }
      if (action === "revise") {
        if (!note.trim()) {
          setError("Напишите вопрос партнёру.");
          return;
        }
        await reviseAdminSupplier(detailOrgId, { reason: note.trim() });
      }
      if (action === "reject") {
        if (!note.trim()) {
          setError("Укажите причину отказа.");
          return;
        }
        await rejectAdminSupplier(detailOrgId, { reason: note.trim() });
      }
      if (action === "revoke") {
        if (!note.trim()) {
          setError("Укажите причину отзыва статуса.");
          return;
        }
        await revokeAdminSupplier(detailOrgId, { revokeReason: note.trim() });
      }
      if (action === "restore") {
        await restoreAdminSupplier(detailOrgId);
      }
      closeDetail();
      await load();
    } catch (e) {
      setError(e instanceof RemcardApiError ? e.message : "Действие не выполнено");
    }
  };

  return (
    <div className={styles.page} data-testid="admin-suppliers-page">
      <h1 className={styles.title}>Поставщики</h1>
      <p className={styles.summary}>
        Заявки партнёров на статус поставщика: проверка и показ другим партнёрам по категориям.
      </p>

      {error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}

      <div className={styles.kpis}>
        <StatTile label="На модерации" value={counts.PENDING} note="Ждут решения" />
        <StatTile label="Нужны уточнения" value={counts.REVISED} note="Вопрос партнёру" />
        <StatTile label="Одобрены" value={counts.APPROVED} note="Видны в каталоге" />
        <StatTile label="Отклонены" value={counts.REJECTED} note="С причиной" />
      </div>

      <section className="panel">
        <div className={styles.toolbar}>
          <select
            className={styles.filterSelect}
            aria-label="Статус заявки"
            value={status}
            onChange={(e) => setStatus(e.target.value as SupplierStatusFilter)}
          >
            {SUPPLIER_FILTER_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {loading ? <p className="small">Загрузка…</p> : null}
        {filteredItems.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Заявка</th>
                  <th>Роль</th>
                  <th>Категории</th>
                  <th>География</th>
                  <th>Подана</th>
                  <th>Статус</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((row) => (
                  <tr key={row.organizationId} data-testid={`sup-row-${row.organizationId}`}>
                    <td>
                      <strong>
                        {row.supplierDisplayName?.trim()
                          ? row.supplierDisplayName.trim()
                          : row.name}
                      </strong>
                      {row.supplierDisplayName?.trim() ? (
                        <small>
                          Организация: {row.name} · {row.organizationId}
                        </small>
                      ) : (
                        <small>{row.organizationId}</small>
                      )}
                    </td>
                    <td>{row.supplierRoleLabel}</td>
                    <td>{categoryLabels(row.categories)}</td>
                    <td>{row.supplierGeo ?? "—"}</td>
                    <td>{formatSubmittedAt(row.applicationSubmittedAt)}</td>
                    <td>
                      <span className={styles.statusPill} data-status={row.status}>
                        {row.isBootstrapSupplier && row.status === "APPROVED"
                          ? "Без проверки"
                          : SUPPLIER_STATUS_LABELS[row.status]}
                      </span>
                    </td>
                    <td>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => void openDetail(row.organizationId)}
                      >
                        {row.status === "PENDING" ? "Проверить" : "Открыть"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="small">Заявок с таким статусом нет.</p>
        )}
      </section>

      <section className="panel">
        <h2>Что происходит после одобрения</h2>
        <ol className={styles.flow}>
          <li>
            <strong>Список партнёров</strong>
            <span>Поставщик появляется в «Каталог → Поставщики» у партнёров в одобренных категориях.</span>
          </li>
          <li>
            <strong>Добавление моделей</strong>
            <span>Партнёр выбирает модели и публикует их у себя на сайте.</span>
          </li>
          <li>
            <strong>Расчёт</strong>
            <span>Деньги идут по счёту поставщика напрямую, RemCard платёж не проводит.</span>
          </li>
        </ol>
      </section>

      {detail && listRow ? (
        <dialog
          ref={detailDialogRef}
          className={styles.detailDialog}
          data-testid="sup-detail-dialog"
          aria-labelledby="sup-detail-title"
          onCancel={(event) => {
            event.preventDefault();
            closeDetail();
          }}
        >
          <h2 id="sup-detail-title">
            {(detail.profile.supplierDisplayName ?? listRow.supplierDisplayName)?.trim() ||
              detail.profile.name ||
              listRow.name}
          </h2>
          <p className="small">
            Организация:{" "}
            {detail.org.name ?? detail.profile.name ?? listRow.name}
            {(detail.profile.supplierDisplayName ?? listRow.supplierDisplayName)?.trim()
              ? ` · Торговое название: ${(detail.profile.supplierDisplayName ?? listRow.supplierDisplayName)?.trim()}`
              : ""}
            {" · "}
            {detail.org.publicId ?? listRow.organizationId} · {detail.org.city ?? listRow.supplierGeo} ·{" "}
            {SUPPLIER_STATUS_LABELS[listRow.status]}
            {listRow.isBootstrapSupplier ? " · Без проверки" : ""}
          </p>
          {detail.profile.description ? <p>{detail.profile.description}</p> : null}
          {detail.profile.question ? <p>Вопрос партнёру: {detail.profile.question}</p> : null}
          {detail.profile.rejectReason ? <p>Причина отказа: {detail.profile.rejectReason}</p> : null}
          {detail.profile.revokeReason ? <p>Причина отзыва: {detail.profile.revokeReason}</p> : null}

          <div className={styles.cardSplit} data-testid="sup-card-admin">
            <section className="stack" data-testid="sup-card-trade">
              <h3>Карточка поставщика</h3>
              <p className="small">Название для партнёров не редактируется здесь.</p>
              <dl className="pc-dl">
                <div>
                  <dt>Название</dt>
                  <dd>
                    {(detail.profile.supplierDisplayName ?? listRow.supplierDisplayName)?.trim() ||
                      "—"}
                  </dd>
                </div>
                <div>
                  <dt>Описание</dt>
                  <dd>{detail.profile.supplierAbout?.trim() || "—"}</dd>
                </div>
                <div>
                  <dt>Город / адрес</dt>
                  <dd>
                    {[detail.profile.supplierCity, detail.profile.supplierAddress]
                      .map((x) => x?.trim())
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </dd>
                </div>
                <div>
                  <dt>Часы</dt>
                  <dd>{detail.profile.supplierHours?.trim() || "—"}</dd>
                </div>
                <div>
                  <dt>Контакты</dt>
                  <dd>
                    {[
                      detail.profile.supplierContactName,
                      detail.profile.supplierPhone,
                      detail.profile.supplierEmail,
                      detail.profile.supplierSite,
                    ]
                      .map((x) => x?.trim())
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </dd>
                </div>
                <div>
                  <dt>Юрлицо / ИНН / НДС</dt>
                  <dd>
                    {[
                      detail.profile.supplierLegalName,
                      detail.profile.supplierInn,
                      detail.profile.supplierVat === "with"
                        ? "с НДС"
                        : detail.profile.supplierVat === "without"
                          ? "без НДС"
                          : null,
                    ]
                      .map((x) => (typeof x === "string" ? x.trim() : x))
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </dd>
                </div>
              </dl>
            </section>
            <section className="stack" data-testid="sup-card-org">
              <h3>Организация</h3>
              <dl className="pc-dl">
                <div>
                  <dt>Название</dt>
                  <dd>{detail.org.name ?? "—"}</dd>
                </div>
                <div>
                  <dt>Юрлицо / ИНН</dt>
                  <dd>
                    {[detail.org.legalName, detail.org.inn].filter(Boolean).join(" · ") || "—"}
                  </dd>
                </div>
                <div>
                  <dt>Город / адрес</dt>
                  <dd>
                    {[detail.org.city, detail.org.address].filter(Boolean).join(" · ") || "—"}
                  </dd>
                </div>
                <div>
                  <dt>Контакты</dt>
                  <dd>
                    {[detail.org.phone, detail.org.email, detail.org.website]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <h3>Решение по категориям</h3>
          {detail.categories.map((c) => (
            <label key={c.category} className={styles.catRow}>
              <span>
                <strong>{c.categoryLabel}</strong>
              </span>
              <span>
                <label>
                  <input
                    type="radio"
                    name={`cat-${c.category}`}
                    checked={categoryDraft[c.category] === true}
                    onChange={() =>
                      setCategoryDraft((prev) => ({ ...prev, [c.category]: true }))
                    }
                  />{" "}
                  Одобрить
                </label>
                <label>
                  <input
                    type="radio"
                    name={`cat-${c.category}`}
                    checked={categoryDraft[c.category] === false}
                    onChange={() =>
                      setCategoryDraft((prev) => ({ ...prev, [c.category]: false }))
                    }
                  />{" "}
                  Отклонить
                </label>
              </span>
            </label>
          ))}

          {!listRow.isBootstrapSupplier ? (
            <label className="field">
              <span>Вопрос партнёру или причина отказа</span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                data-testid="sup-text"
              />
            </label>
          ) : (
            <p className="small">Системный поставщик: решения администратора не требуются.</p>
          )}

          <div className="row">
            {!listRow.isBootstrapSupplier &&
            (listRow.status === "PENDING" || listRow.status === "REVISED") ? (
              <>
                <Button type="button" onClick={() => void runAction("approve")}>
                  Одобрить
                </Button>
                <Button type="button" variant="secondary" onClick={() => void runAction("revise")}>
                  Вернуть с вопросом
                </Button>
                <Button type="button" variant="secondary" onClick={() => void runAction("reject")}>
                  Отклонить
                </Button>
              </>
            ) : null}
            {!listRow.isBootstrapSupplier && listRow.status === "APPROVED" ? (
              <Button type="button" variant="secondary" onClick={() => void runAction("revoke")}>
                Отозвать статус
              </Button>
            ) : null}
            {!listRow.isBootstrapSupplier && listRow.status === "REVOKED" ? (
              <Button type="button" onClick={() => void runAction("restore")}>
                Вернуть статус
              </Button>
            ) : null}
            <Button type="button" variant="secondary" onClick={closeDetail}>
              Закрыть
            </Button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}