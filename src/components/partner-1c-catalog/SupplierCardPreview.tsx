"use client";

import { partnerPreviewFromForm } from "@/lib/partner-supplier-card/form";
import type { SupplierCardFormFields } from "@/lib/partner-supplier-card/types";
import { categoriesForRole } from "@/lib/partner-supplier-card/dictionaries";

type Props = {
  form: SupplierCardFormFields & {
    supplierRole?: string;
    supplierFlags?: string[];
    categories?: string[];
    supplierMinOrder?: string;
    supplierPayment?: string[];
    supplierGeo?: string;
    supplierDelivery?: string[];
  };
  verified?: boolean;
};

export function SupplierCardPreview({ form, verified }: Props) {
  const catLabels = (form.categories ?? []).map((id) => {
    const hit = categoriesForRole(form.supplierRole).find((c) => c.id === id);
    return hit?.label ?? id;
  });
  const preview = partnerPreviewFromForm(form, { verified, categoryLabels: catLabels });
  const letter = preview.card.name.trim().charAt(0) || "П";

  return (
    <div className="pc-me-prev" data-testid="pc-me-preview">
      <small className="pc-me-cap">
        Так вас видят партнёры в списке «Поставщики». Название организации в карточке не показывается.
      </small>
      <article className="panel pc-sup pc-sup--prev">
        <div className="pc-sup-h">
          <span className="pc-sup-ico pc-sup-ico--logo" aria-hidden>
            {preview.card.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.card.logoUrl} alt="" width={44} height={44} />
            ) : (
              letter
            )}
          </span>
          <div>
            <strong>{preview.card.name}</strong>
            <small>
              {preview.roleLabel}
              {preview.card.city ? ` · ${preview.card.city}` : ""}
            </small>
          </div>
          {preview.verified ? <span className="pill good pc-status">Проверен RemCard</span> : null}
        </div>
        {preview.card.description ? <p className="small">{preview.card.description}</p> : null}
        <div className="row pc-sup-cats">
          {preview.categories.map((c) => (
            <span className="pill" key={c}>
              {c}
            </span>
          ))}
          {preview.flags.map((f) => (
            <span className="pill" key={f}>
              {f}
            </span>
          ))}
        </div>
        {preview.facts.length ? (
          <dl className="pc-dl">
            {preview.facts.map((f) => (
              <div key={f.key}>
                <dt>{f.key}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </article>
    </div>
  );
}
