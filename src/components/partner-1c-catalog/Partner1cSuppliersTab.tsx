"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPartnerSuppliers } from "@/lib/partner-catalog-suppliers/api";
import { SUPPLIER_CATEGORY_LABELS } from "@/lib/partner-catalog-suppliers/constants";
import { parseSupplierApiError } from "@/lib/partner-catalog-suppliers/errors";
import type {
  PartnerSupplierSummary,
  SupplierCategoryId,
} from "@/lib/partner-catalog-suppliers/types";
import { plural } from "@/lib/partner-1c-catalog/text";

type Props = {
  onOpenCatalog: (supplierId: string) => void;
};

const CONN_LABEL: Record<string, [string, string]> = {
  none: ["Не подключён", ""],
  pending: ["Запрос отправлен", "accent"],
  active: ["Сотрудничаете", "good"],
};

export function Partner1cSuppliersTab({ onOpenCatalog }: Props) {
  const [category, setCategory] = useState<SupplierCategoryId | "">("");
  const [suppliers, setSuppliers] = useState<PartnerSupplierSummary[]>([]);
  const [chips, setChips] = useState<{ id: SupplierCategoryId | ""; label: string; count: number }[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState<Set<string>>(() => new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPartnerSuppliers(category);
      setSuppliers(res.suppliers);
      setChips(
        res.categoryCounts.map((c) => ({
          id: c.id,
          label: c.id ? SUPPLIER_CATEGORY_LABELS[c.id as SupplierCategoryId] : "Все",
          count: c.count,
        })),
      );
    } catch (e) {
      setError(parseSupplierApiError(e));
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="stack" data-testid="pc-suppliers-tab">
      <section className="panel pc-site-head">
        <div className="stack">
          <h2>Поставщики по вашим категориям</h2>
          <p className="muted">
            Производители и поставщики размещают свой ассортимент в RemCard. Добавьте их модели в свой
            каталог — клиенты увидят их на вашей странице.
          </p>
        </div>
      </section>

      {error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}

      <div className="pc-chips" role="group" aria-label="Категория" data-testid="pc-sup-cats">
        {chips.map((chip) => (
          <button
            key={chip.id || "all"}
            type="button"
            className={category === chip.id ? "selected" : ""}
            aria-pressed={category === chip.id}
            onClick={() => setCategory(chip.id)}
          >
            {chip.label} <em>{chip.count}</em>
          </button>
        ))}
      </div>

      {loading ? <p className="muted">Загрузка…</p> : null}

      <section className="pc-sups" aria-label="Поставщики">
        {suppliers.map((x) => {
          const [connLabel, tone] = CONN_LABEL[x.connectionStatus] ?? CONN_LABEL.none;
          const stats = x.catalogStats;
          return (
            <article className="panel pc-sup" key={x.id} data-testid={`pc-sup-${x.id}`}>
              <div className="pc-sup-h">
                <span className="pc-sup-ico" aria-hidden>
                  🏭
                </span>
                <div>
                  <strong>{x.name}</strong>
                  <small>
                    {x.kind} · {x.city}
                  </small>
                </div>
                {x.catalogAvailable ? (
                  <span className={`pill ${tone} pc-status`}>{connLabel}</span>
                ) : null}
              </div>
              <p className="small">{x.about}</p>
              <div className="row pc-sup-cats">
                {x.categories.map((c) => (
                  <span className="pill" key={c}>
                    {SUPPLIER_CATEGORY_LABELS[c]}
                  </span>
                ))}
              </div>
              <dl className="pc-dl">
                {x.facts.map((f) => (
                  <div key={f.key}>
                    <dt>{f.key}</dt>
                    <dd>
                      {x.connectionStatus === "active" && f.key === "Дилерская цена"
                        ? "открыта для вас · на 22–30 % ниже РРЦ"
                        : f.value}
                    </dd>
                  </div>
                ))}
              </dl>
              {stats && x.catalogAvailable ? (
                <div className="pc-sup-nums">
                  <div>
                    <strong>{stats.totalModels}</strong>
                    <span>
                      {plural(stats.totalModels, "модель", "модели", "моделей")} в каталоге
                    </span>
                  </div>
                  <div>
                    <strong>{stats.ownModels}</strong>
                    <span>уже есть у вас</span>
                  </div>
                  <div>
                    <strong>{stats.availableToAdd}</strong>
                    <span>можно добавить</span>
                  </div>
                  <div>
                    <strong>{stats.addedByPartner}</strong>
                    <span>добавлено вами</span>
                  </div>
                </div>
              ) : null}
              <div className="row">
                {x.catalogAvailable ? (
                  <button
                    type="button"
                    className="btn primary"
                    data-testid={`pc-sup-open-${x.id}`}
                    onClick={() => onOpenCatalog(x.id)}
                  >
                    Открыть каталог
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn"
                    data-testid={`pc-sup-ask-${x.id}`}
                    disabled={asked.has(x.id)}
                    onClick={() => {
                      setAsked((prev) => new Set(prev).add(x.id));
                    }}
                  >
                    {asked.has(x.id) ? "Запрос отправлен" : "Запросить условия"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="panel stack" data-testid="pc-sup-how">
        <h3>Как это работает</h3>
        <ol className="pc-flow">
          <li>
            <strong>Поставщик</strong>
            <span>Выгружает ассортимент из своей 1С</span>
          </li>
          <li>
            <strong>Вы</strong>
            <span>Выбираете модели и публикуете у себя</span>
          </li>
          <li>
            <strong>Клиент</strong>
            <span>Видит товар на вашей странице и оставляет заявку</span>
          </li>
          <li>
            <strong>Продажа</strong>
            <span>Оплачиваете счёт поставщика, получаете товар и продаёте клиенту</span>
          </li>
        </ol>
        <p className="small">
          Карточку товара ведёт поставщик; цену клиенту и показ на сайте определяете вы. Расчёт с
          поставщиком идёт по его счёту напрямую: RemCard платёж не проводит. Дилерские цены видны
          только владельцу кабинета.
        </p>
      </section>
    </div>
  );
}