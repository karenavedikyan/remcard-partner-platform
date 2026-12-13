import type { AdminTaxonomyDecisionResponse, AdminTaxonomyProposalWire } from "./types";

/** Verbatim admin notices after POST (prototype `taxDecide`, lines 305–312). */
export function adminTaxonomyDecideNotice(
  proposal: Pick<AdminTaxonomyProposalWire, "originalName" | "authors">,
  response: AdminTaxonomyDecisionResponse,
  stageLabel: string,
): string {
  const who =
    proposal.authors.length > 1
      ? `${proposal.authors.length} партнёра получили`
      : "Партнёр получил";

  if (response.status === "rejected") {
    return `«${proposal.originalName}» отклонён: убран из профиля и новых приглашений. Уже выданные приглашения и сертификаты действуют на прежних условиях. ${who} уведомление с причиной.`;
  }

  if (response.status === "merged" && response.mergedInto) {
    return `Дубль: «${proposal.originalName}» заменён на «${response.mergedInto.label}». У партнёра обновилось везде. ${who} уведомление.`;
  }

  if (response.status === "approved" && response.finalName) {
    return `«${response.finalName}» добавлен в общий список, этап: ${stageLabel}. ${who} уведомление.`;
  }

  if (response.status === "renamed" && response.finalName) {
    return `Название исправлено: «${response.finalName}», этап: ${stageLabel}. У партнёра оно обновилось в профиле, каталоге, приглашениях и сертификатах. ${who} уведомление.`;
  }

  return "";
}