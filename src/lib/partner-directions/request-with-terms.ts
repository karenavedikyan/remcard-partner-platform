/**
 * Feature flag: recommender proposes own terms on INVITER_ISSUES («Рекомендовать»).
 * Default off — remcard-navigator currently refuses non-empty terms / certificatePolicy
 * for INVITER_ISSUES. Enable with NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED=1 after backend
 * accepts issuer-authored offers.
 */
export function requestWithTermsFeatureEnabled(): boolean {
  return process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED === "1";
}

/** Context suffix when the recommender fills their own terms. */
export const REQUEST_WITH_TERMS_CONTEXT_SUFFIX = "вы предлагаете свои условия";

export const REQUEST_WITH_TERMS_HINT =
  "Укажите условия, на которых хотите направлять клиентов. Партнёр сможет принять их, изменить и предложить свои, а итоговое согласование за вами.";

export const REQUEST_WITH_TERMS_PARTNER_HINT =
  "Можно принять как есть или изменить и предложить свои. Финально согласует рекомендатель.";

export const REQUEST_WITH_TERMS_SENT_NOTICE = "Ваш запрос отправлен с вашими условиями";
