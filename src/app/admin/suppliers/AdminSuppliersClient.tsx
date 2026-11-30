"use client";

import { useCallback, useEffect, useState } from "react";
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
import type { SupplierApplicationDetail, SupplierApplicationListItem } from "@/lib/admin-suppliers/types";
import { Button } from "@/components/ui/Button";
import styles from "./AdminSuppliers.module.css";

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
  const [items, setItems] = useState<SupplierApplicationListItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<SupplierApplicationDetail | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminSuppliers(status);
      setItems(res.items);
      setCounts(res.counts);
    } catch (e) {
      setError(e instanceof RemcardApiError ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const openDetail = async (id: string) => {
    try {
      const row = await fetchAdminSupplierDetail(id);
      setDetail(row);
      setNote("");
    } catch (e) {
      setError(e instanceof RemcardApiError ? e.message : "Не удалось открыть заявку");
    }
  };

  const runAction = async (
    action: "approve" | "revise" | "reject" | "revoke" | "restore",
  ) => {
    if (!detail) return;
    try {
      if (action === "approve") await approveAdminSupplier(detail.id, { message: note });
      if (action === "revise") await reviseAdminSupplier(detail.id, { message: note });
      if (action === "reject") await rejectAdminSupplier(detail.id, { message: note });
      if (action === "revoke") await revokeAdminSupplier(detail.id, { message: note });
      if (action === "restore") await restoreAdminSupplier(detail.id, { message: note });
      setDetail(null);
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
        <StatTile label="На модерации" value={counts.PENDING ?? 0} note="Ждут решения" />
        <StatTile label="Нужны уточнения" value={counts.REVISED ?? 0} note="Вопрос партнёру" />
        <StatTile label="Одобрены" value={counts.APPROVED ?? 0} note="Видны в каталоге" />
        <StatTile label="Отклонены" value={counts.REJECTED ?? 0} note="С причиной" />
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
        {items.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Заявка</th>
                  <th>Роль</th>
                  <th>Категории</th>
                  <th>Ассортимент</th>
                  <th>Подана</th>
                  <th>Статус</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id} data-testid={`sup-row-${row.id}`}>
                    <td>
                      <strong>{row.partnerName}</strong>
                      <small>
                        {row.publicId} · {row.city}
                      </small>
                    </td>
                    <td>{row.roleLabel}</td>
                    <td>{row.categories.map((c) => c.label).join(", ")}</td>
                    <td>{row.assortment}</td>
                    <td>{row.submittedAt}</td>
                    <td>
                      <span className={styles.statusPill} data-status={row.status}>
                        {SUPPLIER_STATUS_LABELS[row.status]}
                      </span>
                    </td>
                    <td>
                      <Button type="button" variant="secondary" onClick={() => void openDetail(row.id)}>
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
            <strong>Запрос сотрудничества</strong>
            <span>Партнёр отправляет запрос, поставщик открывает дилерские цены.</span>
          </li>
          <li>
            <strong>Расчёт</strong>
            <span>Деньги идут по счёту поставщика напрямую, RemCard платёж не проводит.</span>
          </li>
        </ol>
      </section>

      {detail ? (
        <dialog open className="panel stack" data-testid="sup-detail-dialog">
          <h2>{detail.partnerName}</h2>
          <p className="small">
            {detail.publicId} · {detail.city} · {SUPPLIER_STATUS_LABELS[detail.status]}
          </p>
          {detail.question ? <p>Вопрос партнёру: {detail.question}</p> : null}
          {detail.rejectReason ? <p>Причина отказа: {detail.rejectReason}</p> : null}
          <label className="field">
            <span>Комментарий / причина</span>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} data-testid="sup-text" />
          </label>
          <div className="row">
            {detail.status === "PENDING" || detail.status === "REVISED" ? (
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
            {detail.status === "APPROVED" ? (
              <Button type="button" variant="secondary" onClick={() => void runAction("revoke")}>
                Приостановить показ
              </Button>
            ) : null}
            {detail.status === "REVOKED" ? (
              <Button type="button" onClick={() => void runAction("restore")}>
                Вернуть показ
              </Button>
            ) : null}
            <Button type="button" variant="secondary" onClick={() => setDetail(null)}>
              Закрыть
            </Button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}