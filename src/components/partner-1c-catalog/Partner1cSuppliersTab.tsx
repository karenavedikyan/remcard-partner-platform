"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPartnerSuppliers } from "@/lib/partner-catalog-suppliers/api";
import { parseSupplierApiError } from "@/lib/partner-catalog-suppliers/errors";
import {
  categoryChipsFromSuppliers,
  conditionsRows,
  filterSuppliersByCategory,
  freeModelsCount,
  supplierCategoryDisplayLabel,
  supplierContactRows,
} from "@/lib/partner-catalog-suppliers/presentation";
import type { PartnerSupplierListItemWire } from "@/lib/partner-catalog-suppliers/types";
import { plural } from "@/lib/partner-1c-catalog/text";
import { PcIconFactory } from "./Partner1cIcons";
import { PartnerSupplierMe } from "./PartnerSupplierMe";

type Props = {
  onOpenCatalog: (supplierOrganizationId: string) => void;
};

export function Partner1cSuppliersTab({ onOpenCatalog }: Props) {
  const [category, setCategory] = useState("");
  const [allSuppliers, setAllSuppliers] = useState<PartnerSupplierListItemWire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meFormOpen, setMeFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPartnerSuppliers();
      setAllSuppliers(res.suppliers);
    } catch (e) {
      setError(parseSupplierApiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const chips = useMemo(() => categoryChipsFromSuppliers(allSuppliers), [allSuppliers]);
  const suppliers = useMemo(
    () => filterSuppliersByCategory(allSuppliers, category),
    [allSuppliers, category],
  );

  return (
    <div className="stack" data-testid="pc-suppliers-tab">
      <PartnerSupplierMe onFormOpenChange={setMeFormOpen} />

      {meFormOpen ? null : (
        <>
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
              {error}{" "}
              <button type="button" className="btn pc-btn-sm" onClick={() => void load()}>
                Повторить
              </button>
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

          {!loading && !suppliers.length && !error ? (
            <p className="muted">Пока нет поставщиков по вашим категориям</p>
          ) : null}

          <section className="pc-sups" aria-label="Поставщики">
            {suppliers.map((x) => {
              const free = freeModelsCount(x);
              const conditions = conditionsRows(x.conditions);
              const contacts = supplierContactRows(x);
              return (
                <article
                  className="panel pc-sup"
                  key={x.organizationId}
                  data-testid={`pc-sup-${x.organizationId}`}
                >
                  <div className="pc-sup-h">
                    <span className="pc-sup-ico" aria-hidden>
                      {x.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={x.logoUrl} alt="" width={44} height={44} />
                      ) : (
                        <PcIconFactory width={22} height={22} />
                      )}
                    </span>
                    <div>
                      <strong>{x.name}</strong>
                      <small>
                        {x.supplierRoleLabel}
                        {x.city ? ` · ${x.city}` : ""}
                      </small>
                    </div>
                  </div>
                  {x.description ? <p className="small">{x.description}</p> : null}
                  <div className="row pc-sup-cats">
                    {x.approvedCategories.map((c) => (
                      <span className="pill" key={c}>
                        {supplierCategoryDisplayLabel(c)}
                      </span>
                    ))}
                  </div>
                  {contacts.length || conditions.length ? (
                    <dl className="pc-dl">
                      {contacts.map((f) => (
                        <div key={f.key}>
                          <dt>{f.key}</dt>
                          <dd>{f.value}</dd>
                        </div>
                      ))}
                      {conditions.map((f) => (
                        <div key={f.key}>
                          <dt>{f.key}</dt>
                          <dd>{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {x.catalogModelsCount > 0 ? (
                    <div className="pc-sup-nums">
                      <div>
                        <strong>{x.catalogModelsCount}</strong>
                        <span>
                          {plural(x.catalogModelsCount, "модель", "модели", "моделей")} в каталоге
                        </span>
                      </div>
                      <div>
                        <strong>{x.alreadyYoursCount}</strong>
                        <span>уже есть у вас</span>
                      </div>
                      <div>
                        <strong>{free}</strong>
                        <span>можно добавить</span>
                      </div>
                      <div>
                        <strong>{x.addedCount}</strong>
                        <span>добавлено вами</span>
                      </div>
                    </div>
                  ) : null}
                  {x.catalogModelsCount > 0 ? (
                    <div className="row pc-sup-actions">
                      <button
                        type="button"
                        className="btn primary"
                        data-testid={`pc-sup-open-${x.organizationId}`}
                        onClick={() => onOpenCatalog(x.organizationId)}
                      >
                        Открыть каталог
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </section>

          <section className="panel stack" data-testid="pc-sup-how">
            <h3>Как это работает</h3>
            <ol className="pc-flow">
              <li>
                <strong>Поставщик</strong>
                <span>Размещает ассортимент в RemCard</span>
              </li>
              <li>
                <strong>Вы</strong>
                <span>Выбираете модели и публикуете у себя</span>
              </li>
              <li>
                <strong>Клиент</strong>
                <span>Видит товар на вашей странице</span>
              </li>
            </ol>
            <p className="small">
              Карточку товара ведёт поставщик; цену клиенту и показ на сайте определяете вы. Расчёт с
              поставщиком идёт по его счёту напрямую: RemCard платёж не проводит. Закупку и доход видит
              только владелец кабинета.
            </p>
          </section>
        </>
      )}
    </div>
  );
}