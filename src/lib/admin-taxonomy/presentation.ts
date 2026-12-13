import { partnerTypeLabel } from "@/lib/profile-overview-display";
import type { PartnerTaxonomyPath } from "@/lib/types";
import type {
  AdminTaxonomyAuthorWire,
  AdminTaxonomyCatalogRefWire,
  AdminTaxonomyProposalKind,
  AdminTaxonomyProposalWire,
} from "./types";

export function taxonomyUsageLine(item: AdminTaxonomyProposalWire): string {
  if (item.status === "rejected") {
    const issued = item.usage.invites + item.usage.certificates;
    return issued
      ? `убран из профиля · выданные действуют: ${issued}`
      : "убран из профиля";
  }
  return `в профиле: ${item.usage.profiles} · приглашений: ${item.usage.invites} · сертификатов: ${item.usage.certificates}`;
}

export function taxonomyAuthorsShort(item: AdminTaxonomyProposalWire): string {
  if (!item.authors.length) return "—";
  const first = item.authors[0]!;
  if (item.authors.length === 1) return first.name;
  return `${first.name} и ещё ${item.authors.length - 1}`;
}

export function taxonomyAuthorLine(author: AdminTaxonomyAuthorWire): string {
  const type = partnerTypeLabel(author.partnerType);
  return `${author.name} · ${type}${author.city ? `, ${author.city}` : ""}`;
}

export function taxonomyKindSectionLabel(kind: AdminTaxonomyProposalKind): string {
  if (kind === "PRODUCT") return "Товары";
  if (kind === "STAGE") return "Этап (старая заявка)";
  return "Специальности и виды работ";
}

export function taxonomyKindRowHint(kind: AdminTaxonomyProposalKind): string {
  if (kind === "PRODUCT") return "товары";
  if (kind === "STAGE") return "этап";
  return "виды работ";
}

export function taxonomyStageLabel(
  stageId: string | null | undefined,
  path: PartnerTaxonomyPath | null | undefined,
): string {
  if (stageId === "" || stageId == null) return "";
  if (stageId === "all") return "На всех этапах";
  const stage = path?.stages.find((s) => s.id === stageId);
  if (stage) return `${stage.n} · ${stage.title}`;
  return "";
}

export function taxonomyStageOptions(path: PartnerTaxonomyPath | null | undefined): Array<{
  value: string;
  label: string;
}> {
  const stages =
    path?.stages.map((s) => ({ value: s.id, label: `${s.n} · ${s.title}` })) ?? [];
  return [...stages, { value: "all", label: "На всех этапах" }];
}

export function taxonomyCatalogColumnText(
  item: AdminTaxonomyProposalWire,
  similar?: readonly AdminTaxonomyCatalogRefWire[],
): string {
  if (item.finalName) return item.finalName;
  const sim = similar ?? item.similar;
  if (item.status === "pending" && sim.length) {
    return `похоже на: ${sim.map((s) => s.label).join(", ")}`;
  }
  return "—";
}