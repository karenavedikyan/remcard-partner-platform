import {
  cleanTaxonomyProposalText,
} from "@/lib/taxonomy-proposal-normalize";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import { findCatalogTwin } from "./catalog-twin";
import { taxonomySimilarCatalogNames } from "./similar";
import type { AdminTaxonomyCatalogRefWire, AdminTaxonomyProposalKind } from "./types";

export type TaxonomyDecisionForm = {
  mode: "add" | "reject";
  kind: AdminTaxonomyProposalKind;
  originalName: string;
  catalogName: string;
  stageId: string;
  rejectReason: string;
  taxonomy: PartnerTaxonomyResponse | null;
};

export type TaxonomyDecisionValidation =
  | { ok: true; catalogName: string; stageId: string | null; twin: AdminTaxonomyCatalogRefWire | null }
  | { ok: false; message: string; field?: "catalogName" | "stageId" | "rejectReason" };

export function validateTaxonomyDecisionForm(form: TaxonomyDecisionForm): TaxonomyDecisionValidation {
  if (form.mode === "reject") {
    const why = form.rejectReason.trim();
    if (!why) {
      return {
        ok: false,
        field: "rejectReason",
        message: "Укажите причину отказа: партнёр увидит её в уведомлении.",
      };
    }
    return { ok: true, catalogName: "", stageId: null, twin: null };
  }

  const catalogName = cleanTaxonomyProposalText(form.catalogName);
  if (catalogName.length < 2 || catalogName.length > 80) {
    return {
      ok: false,
      field: "catalogName",
      message: "Введите название от 2 до 80 символов.",
    };
  }

  const twin =
    form.taxonomy && form.kind !== "STAGE"
      ? findCatalogTwin(catalogName, form.kind, form.taxonomy)
      : null;
  if (twin) {
    return { ok: true, catalogName: twin.label, stageId: null, twin };
  }

  const stageId = String(form.stageId ?? "").trim();
  if (!stageId) {
    return {
      ok: false,
      field: "stageId",
      message: "Выберите этап: на нём специальность появится на «Пути ремонта».",
    };
  }

  return { ok: true, catalogName, stageId, twin: null };
}

export function taxonomyDecisionSummary(input: {
  originalName: string;
  catalogName: string;
  kind: AdminTaxonomyProposalKind;
  taxonomy: PartnerTaxonomyResponse | null;
  contributorCount?: number;
  similarLabels?: readonly string[];
}): string {
  const name = cleanTaxonomyProposalText(input.catalogName);
  if (name.length < 2) return "Введите название от 2 до 80 символов.";

  const twin =
    input.taxonomy && input.kind !== "STAGE"
      ? findCatalogTwin(name, input.kind, input.taxonomy)
      : null;
  const who =
    (input.contributorCount ?? 1) > 1
      ? `${input.contributorCount} партнёров`
      : "партнёра";

  if (twin) {
    return `Дубль: такой пункт уже есть. Новый не создаётся. У ${who} «${input.originalName}» заменится на «${twin.label}» — в профиле, приглашениях и сертификатах.`;
  }
  if (name === cleanTaxonomyProposalText(input.originalName)) {
    return `Подтвердить как есть. «${name}» появится в общем списке. У партнёра ничего не меняется, метка «на проверке» снимается.`;
  }
  return `Исправить и добавить. У ${who} в профиле, каталоге, приглашениях и сертификатах название станет «${name}». Оно же появится в общем списке.`;
}

export function taxonomySimilarForPicker(
  originalName: string,
  kind: AdminTaxonomyProposalKind,
  taxonomy: PartnerTaxonomyResponse | null,
  wireSimilar: readonly AdminTaxonomyCatalogRefWire[],
): string[] {
  if (wireSimilar.length) return wireSimilar.map((s) => s.label);
  if (!taxonomy || kind === "STAGE") return [];
  const dictionary =
    kind === "PRODUCT"
      ? taxonomy.products.map((p) => p.label)
      : taxonomy.services.map((s) => s.label);
  return taxonomySimilarCatalogNames(originalName, dictionary);
}