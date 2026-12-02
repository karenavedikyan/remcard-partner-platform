"use client";

import { useMemo, useRef, useState } from "react";
import {
  categoriesForRole,
  roleLabel,
  SUPPLIER_DELIVERY,
  SUPPLIER_FLAGS,
  SUPPLIER_GEO,
  SUPPLIER_PAYMENT,
  SUPPLIER_ROLES,
  SUPPLIER_SOURCE,
  supplierRoleRequiresProof,
} from "@/lib/partner-supplier-card/dictionaries";
import {
  applicationProblems,
  applicationToApiBody,
  cardOnlyApiBody,
  cardProblems,
  copyCardFromPartnerProfile,
  filterCategoriesForRole,
} from "@/lib/partner-supplier-card/form";
import type {
  PartnerProfileSeed,
  SupplierApplicationFormState,
  SupplierModerationStatus,
} from "@/lib/partner-supplier-card/types";
import { SupplierCardPreview } from "./SupplierCardPreview";
import { SupplierCardSection } from "./SupplierCardSection";

type Props = {
  initial: SupplierApplicationFormState;
  status: SupplierModerationStatus | null;
  profileSeed: PartnerProfileSeed;
  question?: string | null;
  saving?: boolean;
  error?: string | null;
  /** Явное подтверждение после PATCH /card */
  saveSuccess?: boolean;
  onCancel: () => void;
  onSaveDraft: (body: Record<string, unknown>) => Promise<void>;
  onSubmit: (body: Record<string, unknown>) => Promise<void>;
  /** APPROVED: сохранить карточку сразу через PATCH /card */
  onSaveCard?: (body: Record<string, unknown>) => Promise<void>;
};

function Check({
  name,
  value,
  checked,
  label,
  hint,
  type = "checkbox",
  onChange,
}: {
  name: string;
  value: string;
  checked: boolean;
  label: string;
  hint?: string;
  type?: "checkbox" | "radio";
  onChange: () => void;
}) {
  return (
    <label className="pc-check">
      <input type={type} name={name} value={value} checked={checked} onChange={onChange} />
      <span>
        <strong>{label}</strong>
        {hint ? <small>{hint}</small> : null}
      </span>
    </label>
  );
}

function scrollToCardIssue(field: string, fallback: HTMLElement | null) {
  if (typeof document === "undefined") return;
  const byTestId = document.querySelector(`[data-testid="pc-sme-${field}"]`);
  const target = (byTestId as HTMLElement | null) ?? fallback;
  target?.scrollIntoView({ behavior: "smooth", block: "center" });
}

export function PartnerSupplierApplicationForm({
  initial,
  status,
  profileSeed,
  question,
  saving,
  error,
  saveSuccess,
  onCancel,
  onSaveDraft,
  onSubmit,
  onSaveCard,
}: Props) {
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const actionMsgRef = useRef<HTMLDivElement>(null);
  const approvedEdit = status === "APPROVED";
  const problems = useMemo(() => {
    if (!tried) return [];
    return approvedEdit ? cardProblems(form) : applicationProblems(form);
  }, [tried, form, approvedEdit]);
  const cats = categoriesForRole(form.supplierRole);
  const needProof = supplierRoleRequiresProof(form.supplierRole);

  const setFormField = <K extends keyof SupplierApplicationFormState>(
    key: K,
    value: SupplierApplicationFormState[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const toggleIn = (key: "supplierFlags" | "supplierDelivery" | "supplierPayment" | "categories", id: string) => {
    setForm((prev) => {
      const set = new Set(prev[key]);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, [key]: [...set] };
    });
  };

  const handleSubmit = async () => {
    setTried(true);
    if (approvedEdit && onSaveCard) {
      const next = cardProblems(form);
      if (next.length) {
        queueMicrotask(() => scrollToCardIssue(next[0].field, actionMsgRef.current));
        return;
      }
      await onSaveCard(cardOnlyApiBody(form));
      return;
    }
    if (applicationProblems(form).length) return;
    await onSubmit(applicationToApiBody(form, { submit: true }));
  };

  return (
    <div className="stack pc-section pc-me-page" data-testid="pc-me-page">
      <button type="button" className="linkbtn pc-back" data-testid="pc-sme-back" onClick={onCancel}>
        ← Ко всем поставщикам
      </button>
      <section className="panel stack pc-supplier-head">
        <h2>Заявка на статус поставщика</h2>
        <p className="muted">
          Это отдельная заявка от публикации каталога на сайте. Администрация RemCard проверяет вас как
          поставщика по каждой категории. После одобрения ваши условия увидят партнёры, которые работают в
          этих категориях.
        </p>
        {question ? (
          <p className="notice pc-me-note" data-testid="pc-me-question">
            <span>
              <strong>Вопрос администрации:</strong> {question}
            </span>
          </p>
        ) : null}
        {approvedEdit ? (
          <p className="notice pc-me-note">
            <span>
              Карточка поставщика сохраняется сразу. Смена роли и категорий уходит на проверку отдельно.
            </span>
          </p>
        ) : null}
        {copyNotice ? <p className="small">{copyNotice}</p> : null}
      </section>

      <section className="panel stack pc-me-sec" data-testid="pc-sme-sec-role">
        <h3>
          <span className="pc-me-n">1</span>
          Кем вы являетесь
        </h3>
        {approvedEdit ? (
          <>
            <dl className="pc-dl pc-me-dl" data-testid="pc-sme-role-readonly">
              <div>
                <dt>Роль</dt>
                <dd>{form.supplierRole ? roleLabel(form.supplierRole) : "—"}</dd>
              </div>
            </dl>
            <p className="small" data-testid="pc-sme-moderation-hint">
              Роль и категории меняются через модерацию RemCard
            </p>
          </>
        ) : (
          <fieldset className="pc-sup-modes">
            <legend>Роль</legend>
            {SUPPLIER_ROLES.map((r) => (
              <Check
                key={r.id}
                type="radio"
                name="supplierRole"
                value={r.id}
                checked={form.supplierRole === r.id}
                label={r.label}
                hint={r.hint + (r.proof ? " · нужен документ" : "")}
                onChange={() => {
                  setForm((prev) => ({
                    ...prev,
                    supplierRole: r.id,
                    categories: filterCategoriesForRole(prev.categories, r.id),
                  }));
                }}
              />
            ))}
          </fieldset>
        )}
        <fieldset className="pc-sup-modes">
          <legend>Особенности</legend>
          {SUPPLIER_FLAGS.map(([id, label]) => (
            <Check
              key={id}
              name="supplierFlags"
              value={id}
              checked={form.supplierFlags.includes(id)}
              label={label}
              onChange={() => toggleIn("supplierFlags", id)}
            />
          ))}
        </fieldset>
      </section>

      <SupplierCardSection
        sectionNumber={2}
        value={form}
        onChange={(card) => setForm((prev) => ({ ...prev, ...card }))}
        onCopyFromProfile={() => {
          setForm((prev) => ({ ...prev, ...copyCardFromPartnerProfile(prev, profileSeed) }));
          setCopyNotice(
            "Скопировано из профиля один раз. Отредактируйте под поставщика: профиль партнёра не изменится.",
          );
        }}
      />

      <section className="panel stack pc-me-sec" data-testid="pc-sme-sec-categories">
        <h3>
          <span className="pc-me-n">3</span>
          Что вы поставляете
        </h3>
        {approvedEdit ? (
          <>
            <dl className="pc-dl pc-me-dl" data-testid="pc-sme-categories-readonly">
              <div>
                <dt>Категории</dt>
                <dd>
                  {form.categories.length
                    ? form.categories
                        .map((id) => cats.find((c) => c.id === id)?.label ?? id)
                        .join(", ")
                    : "—"}
                </dd>
              </div>
            </dl>
            <p className="small" data-testid="pc-sme-moderation-hint-cats">
              Роль и категории меняются через модерацию RemCard
            </p>
          </>
        ) : (
          <fieldset className="pc-sup-modes">
            <legend>Категории</legend>
            <div className="pc-me-cats">
              {cats.map((c) => (
                <Check
                  key={c.id}
                  name="categories"
                  value={c.id}
                  checked={form.categories.includes(c.id)}
                  label={c.label}
                  onChange={() => toggleIn("categories", c.id)}
                />
              ))}
            </div>
          </fieldset>
        )}
        <label className="field">
          <span>Бренды и производители</span>
          <input
            type="text"
            value={form.supplierBrands}
            maxLength={80}
            placeholder="Например: Tandoor, Профильдорс"
            data-testid="pc-sme-brands"
            onChange={(e) => setFormField("supplierBrands", e.target.value)}
          />
        </label>
        <fieldset className="pc-sup-modes">
          <legend>Откуда ассортимент</legend>
          {SUPPLIER_SOURCE.map(([id, label]) => (
            <Check
              key={id}
              type="radio"
              name="supplierSource"
              value={id}
              checked={form.supplierSource === id}
              label={label}
              onChange={() => setFormField("supplierSource", id)}
            />
          ))}
        </fieldset>
      </section>

      <section className="panel stack pc-me-sec">
        <h3>
          <span className="pc-me-n">4</span>
          Куда и как поставляете
        </h3>
        <fieldset className="pc-sup-modes">
          <legend>География</legend>
          {SUPPLIER_GEO.map(([id, label]) => (
            <Check
              key={id}
              type="radio"
              name="supplierGeo"
              value={id}
              checked={form.supplierGeo === id}
              label={label}
              onChange={() => setFormField("supplierGeo", id)}
            />
          ))}
        </fieldset>
        <fieldset className="pc-sup-modes">
          <legend>Получение</legend>
          {SUPPLIER_DELIVERY.map(([id, label]) => (
            <Check
              key={id}
              name="supplierDelivery"
              value={id}
              checked={form.supplierDelivery.includes(id)}
              label={label}
              onChange={() => toggleIn("supplierDelivery", id)}
            />
          ))}
        </fieldset>
      </section>

      <section className="panel stack pc-me-sec">
        <h3>
          <span className="pc-me-n">5</span>
          Условия для партнёров
        </h3>
        <div className="pc-me-two">
          <label className="field">
            <span>Минимальный заказ</span>
            <input
              type="text"
              value={form.supplierMinOrder}
              maxLength={80}
              placeholder="Например: от 5 000 ₽"
              data-testid="pc-sme-min"
              onChange={(e) => setFormField("supplierMinOrder", e.target.value)}
            />
          </label>
        </div>
        <fieldset className="pc-sup-modes">
          <legend>Оплата</legend>
          {SUPPLIER_PAYMENT.map(([id, label]) => (
            <Check
              key={id}
              name="supplierPayment"
              value={id}
              checked={form.supplierPayment.includes(id)}
              label={label}
              onChange={() => toggleIn("supplierPayment", id)}
            />
          ))}
        </fieldset>
      </section>

      {!approvedEdit ? (
        <section className="panel stack pc-me-sec" data-testid="pc-sme-sec-docs">
          <h3>
            <span className="pc-me-n">6</span>
            Документы
          </h3>
          <div className="pc-me-docs">
            {(
              [
                ["req", "Реквизиты организации", true, form.supplierDocReq, () => setFormField("supplierDocReq", !form.supplierDocReq)],
                [
                  "proof",
                  "Договор дистрибуции или письмо производителя",
                  needProof,
                  form.supplierDocProof,
                  () => setFormField("supplierDocProof", !form.supplierDocProof),
                ],
                [
                  "price",
                  "Прайс-лист",
                  false,
                  form.supplierDocPrice,
                  () => setFormField("supplierDocPrice", !form.supplierDocPrice),
                ],
              ] as const
            ).map(([id, label, required, on, toggle]) => (
              <div className="pc-me-doc" key={id} data-testid={`pc-sme-doc-${id}`}>
                <span>
                  <span>
                    <strong>{label}</strong>
                    <small>
                      {required ? "обязательно" : "по желанию"}
                      {on ? " · приложен (демо)" : ""}
                    </small>
                  </span>
                </span>
                <button type="button" className="btn pc-btn-sm" onClick={toggle}>
                  {on ? "Убрать" : "Приложить"}
                </button>
              </div>
            ))}
          </div>
          <p className="small">Файлы видны только администрации RemCard.</p>
        </section>
      ) : null}

      {!approvedEdit ? (
        <section className="panel stack pc-me-sec" data-testid="pc-sme-sec-consent">
          <h3>
            <span className="pc-me-n">7</span>
            Согласие
          </h3>
          <Check
            name="consent"
            value="1"
            checked={form.supplierConsent}
            label="Согласен показывать условия партнёрам"
            hint="Название, категории, география, сроки и оплата будут видны партнёрам в списке «Поставщики»."
            onChange={() => setFormField("supplierConsent", !form.supplierConsent)}
          />
        </section>
      ) : null}

      <div className="pc-me-live" data-testid="pc-sme-live">
        {!approvedEdit && problems.length ? (
          <div className="notice pc-me-err" role="alert" data-testid="pc-sme-errors">
            <span>
              <strong>Чтобы отправить заявку:</strong>
              <ul>
                {problems.map((p) => (
                  <li key={`${p.field}-${p.message}`}>{p.message}</li>
                ))}
              </ul>
            </span>
          </div>
        ) : null}
        <SupplierCardPreview form={form} verified={status === "APPROVED"} />
      </div>

      {!approvedEdit && error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}

      <div className="pc-me-actions" data-testid="pc-sme-actions">
        <div ref={actionMsgRef} className="pc-me-actions-msg">
          {approvedEdit && problems.length ? (
            <div className="notice pc-me-err" role="alert" data-testid="pc-sme-card-errors">
              <span>
                <strong>Исправьте карточку:</strong>
                <ul>
                  {problems.map((p) => (
                    <li key={`${p.field}-${p.message}`}>{p.message}</li>
                  ))}
                </ul>
              </span>
            </div>
          ) : null}
          {approvedEdit && error ? (
            <p className="notice accent" role="alert" data-testid="pc-sme-save-error">
              {error}
            </p>
          ) : null}
          {approvedEdit && saveSuccess ? (
            <p className="notice pc-sup-ok" role="status" data-testid="pc-sme-save-ok">
              Карточка сохранена
            </p>
          ) : null}
        </div>
        <div className="row">
          <button
            type="button"
            className="btn primary"
            data-testid="pc-sme-submit"
            disabled={saving}
            onClick={() => void handleSubmit()}
          >
            {approvedEdit ? "Сохранить карточку" : "Отправить на модерацию"}
          </button>
          {!approvedEdit ? (
            <button
              type="button"
              className="btn"
              data-testid="pc-sme-draft"
              disabled={saving}
              onClick={() => void onSaveDraft(applicationToApiBody(form, { submit: false }))}
            >
              Сохранить черновик
            </button>
          ) : null}
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>
            Отмена
          </button>
        </div>
      </div>
      <p className="small">
        Отправка заявки ничего не меняет в вашем каталоге для клиентов, ценах и заявках.
      </p>
    </div>
  );
}
