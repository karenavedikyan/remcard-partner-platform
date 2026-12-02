"use client";

import {
  SUPPLIER_STATUS_LABELS,
} from "@/lib/partner-supplier-card/dictionaries";
import type {
  SupplierCategoryDecisionWire,
  SupplierProfileWire,
} from "@/lib/partner-supplier-card/types";
import { SupplierCardPreview } from "./SupplierCardPreview";
import { cardFieldsFromProfile } from "@/lib/partner-supplier-card/form";

type Props = {
  profile: SupplierProfileWire | null;
  categories: SupplierCategoryDecisionWire[];
  onOpenForm: () => void;
};

export function PartnerSupplierStatusBlock({ profile, categories, onOpenForm }: Props) {
  const status = profile?.status ?? null;
  const label = status ? SUPPLIER_STATUS_LABELS[status] ?? status : "Не подавали";
  const approved = categories.filter((c) => c.approved);
  const card = cardFieldsFromProfile(profile);

  const head = (title: string, body: React.ReactNode, tools?: React.ReactNode) => (
    <section className="panel stack pc-me" data-testid="pc-me" data-status={status ?? "none"}>
      <div className="row between pc-me-h">
        <div className="pc-me-t">
          <div>
            <h3>{title}</h3>
            <small>Вы как поставщик для других партнёров RemCard</small>
          </div>
        </div>
        {status ? <span className="pill pc-status">{label}</span> : null}
      </div>
      {body}
      {tools ? <div className="row">{tools}</div> : null}
    </section>
  );

  if (!profile || status === "DRAFT" || status === "REJECTED") {
    const again = status === "REJECTED";
    return head(
      again ? "Заявка отклонена" : "Хотите продавать другим партнёрам?",
      <>
        {again && profile?.moderationReason ? (
          <p className="notice pc-me-note" data-testid="pc-me-reason">
            <span>{profile.moderationReason}</span>
          </p>
        ) : (
          <p className="muted pc-me-lead">
            Любой партнёр может стать поставщиком после проверки RemCard. Ваш каталог увидят партнёры
            сети в ваших категориях и добавят позиции себе без заявки.
          </p>
        )}
        <ol className="pc-me-steps">
          <li>
            <b>1</b>
            <span>
              Заявка<small>роль, категории, условия</small>
            </span>
          </li>
          <li>
            <b>2</b>
            <span>
              Проверка RemCard<small>до двух рабочих дней</small>
            </span>
          </li>
          <li>
            <b>3</b>
            <span>
              Вас видят партнёры<small>добавляют ваши позиции</small>
            </span>
          </li>
        </ol>
        <p className="small pc-me-cap">
          Публикация каталога на сайте проверяется отдельно и на эту заявку не влияет.
        </p>
      </>,
      <button type="button" className="btn primary" data-testid="pc-me-apply" onClick={onOpenForm}>
        {status === "DRAFT" ? "Продолжить заявку" : again ? "Подать заново" : "Подать заявку"}
      </button>,
    );
  }

  if (status === "PENDING") {
    return head(
      "Заявка на проверке",
      <>
        <p className="muted">
          Администрация RemCard проверяет роль, категории и документы. Обычно это занимает до двух
          рабочих дней.
        </p>
        <dl className="pc-dl pc-me-dl">
          <div>
            <dt>Роль</dt>
            <dd>{profile.supplierRoleLabel || "—"}</dd>
          </div>
          <div>
            <dt>Категории</dt>
            <dd>{categories.map((c) => c.categoryLabel).join(", ") || "—"}</dd>
          </div>
        </dl>
        <SupplierCardPreview
          form={{
            ...card,
            supplierRole: profile.supplierRole ?? "",
            supplierFlags: profile.supplierFlags,
            categories: categories.map((c) => c.category),
            supplierMinOrder: profile.supplierMinOrder ?? "",
            supplierPayment: profile.supplierPayment,
            supplierGeo: profile.supplierGeo ?? "",
            supplierDelivery: profile.supplierDelivery,
          }}
        />
      </>,
    );
  }

  if (status === "REVISED") {
    return head(
      "Администрация задала вопрос",
      <>
        <p className="notice pc-me-note" data-testid="pc-me-question">
          <span>{profile.moderationReason || "Нужны уточнения по заявке."}</span>
        </p>
        <p className="small">Исправьте заявку и отправьте повторно.</p>
      </>,
      <button type="button" className="btn primary" data-testid="pc-me-fix" onClick={onOpenForm}>
        Исправить заявку
      </button>,
    );
  }

  if (status === "REVOKED") {
    return head(
      "Статус поставщика отозван",
      <p className="notice accent pc-me-note" data-testid="pc-me-revoked">
        <span>
          <strong>Администрация RemCard отозвала статус поставщика.</strong>{" "}
          {profile.revokeReason || "Ваши позиции скрыты у партнёров."}
        </span>
      </p>,
    );
  }

  /* APPROVED */
  return head(
    "Вы поставщик в RemCard",
    <>
      <p className="notice pc-sup-ok pc-me-note">
        <span>
          <strong>Заявка одобрена.</strong> Партнёры сети видят вас в категориях ниже и добавляют ваши
          модели без заявки.
        </span>
      </p>
      <div className="row pc-sup-cats">
        {approved.map((c) => (
          <span className="pill" key={c.category}>
            {c.categoryLabel}
          </span>
        ))}
      </div>
      <SupplierCardPreview
        form={{
          ...card,
          supplierRole: profile.supplierRole ?? "",
          supplierFlags: profile.supplierFlags,
          categories: approved.map((c) => c.category),
          supplierMinOrder: profile.supplierMinOrder ?? "",
          supplierPayment: profile.supplierPayment,
          supplierGeo: profile.supplierGeo ?? "",
          supplierDelivery: profile.supplierDelivery,
        }}
        verified
      />
    </>,
    <button type="button" className="btn" data-testid="pc-me-edit" onClick={onOpenForm}>
      Править условия
    </button>,
  );
}
