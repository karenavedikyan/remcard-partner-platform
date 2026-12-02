/**
 * Maps mini-app certificate create blocked states to a title, next step, and CTA.
 * Keeps copy in one place so the panel and tests stay aligned.
 */

export type MiniCertBlockedActionKind =
  | "select_branch"
  | "open_full_cabinet"
  | "open_partners"
  | "open_profile_directions"
  | "none";

export type MiniCertBlockedView = {
  title: string;
  body: string;
  actionLabel: string | null;
  actionKind: MiniCertBlockedActionKind;
  /** Path under fullCabinetUrl (no leading slash required). */
  cabinetPath?: string;
  /** Who to contact when there is nowhere to navigate. */
  contactHint?: string;
};

export const MINI_CERT_NO_BRANCH_CATALOG_BODY =
  "У вас пока нет филиала. Добавьте адрес магазина в полном кабинете";

export const MINI_CERT_SELECT_BRANCH_BODY =
  "Выберите филиал выпуска на главном экране.";

const NO_CLIENTS_MESSAGE = "Нет клиентов для выпуска. Добавьте клиента в кабинете PROF.";
const NO_PROGRAMS_MESSAGE =
  "Нет доступных программ для выпуска. Добавьте партнёрство в полном кабинете.";

export function profileBranchesCabinetPath(): string {
  return "profile?section=branches";
}

export function clientsCabinetPath(): string {
  return "clients";
}

export function partnersCabinetPath(): string {
  return "partners";
}

/** Human labels for programMissing codes from available-partners. */
export function programMissingLabels(missing: string[]): string[] {
  const map: Record<string, string> = {
    city: "город",
    categories: "категории",
    publicName: "название",
    name: "название",
    displayName: "название",
    storeName: "название",
  };
  const labels: string[] = [];
  for (const code of missing) {
    const key = code.trim();
    if (!key) continue;
    labels.push(map[key] ?? key);
  }
  return labels;
}

export function programIncompleteMessage(_storeName: string, missing: string[]): string {
  const labels = programMissingLabels(missing);
  const filled = labels.length ? labels.join("/") : "профиль";
  return `Партнёр не заполнил: ${filled}. Попросите его заполнить профиль`;
}

export function resolveNeedsBranchBlocked(hasBranchesInCatalog: boolean): MiniCertBlockedView {
  if (!hasBranchesInCatalog) {
    return {
      title: "Нет филиала для выпуска",
      body: MINI_CERT_NO_BRANCH_CATALOG_BODY,
      actionLabel: "Открыть полный кабинет",
      actionKind: "open_full_cabinet",
      cabinetPath: profileBranchesCabinetPath(),
    };
  }
  return {
    title: "Филиал выпуска не выбран",
    body: MINI_CERT_SELECT_BRANCH_BODY,
    actionLabel: "Выбрать филиал",
    actionKind: "select_branch",
  };
}

export function resolveNoClientsBlocked(): MiniCertBlockedView {
  return {
    title: "Нет клиентов для выпуска",
    body: "Добавьте клиента в полном кабинете PROF, затем вернитесь к выпуску.",
    actionLabel: "Открыть полный кабинет",
    actionKind: "open_full_cabinet",
    cabinetPath: clientsCabinetPath(),
  };
}

export function resolveNoProgramsBlocked(): MiniCertBlockedView {
  return {
    title: "Нет доступных программ",
    body: "Добавьте партнёрство в полном кабинете — после согласования условий партнёр появится здесь.",
    actionLabel: "Открыть полный кабинет",
    actionKind: "open_partners",
    cabinetPath: partnersCabinetPath(),
  };
}

export function resolveIssuerNotReadyBlocked(
  message: string,
  isDirections: boolean,
): MiniCertBlockedView {
  if (isDirections) {
    return {
      title: "Не указаны рабочие направления",
      body: message,
      actionLabel: "Открыть профиль",
      actionKind: "open_profile_directions",
    };
  }
  return {
    title: "Профиль выпускающего не готов",
    body: message,
    actionLabel: "Открыть полный кабинет",
    actionKind: "open_full_cabinet",
    cabinetPath: "profile",
  };
}

/** Heuristic mapping for opaque miniOptionsBlocked strings from the API. */
export function resolveMiniOptionsBlocked(message: string): MiniCertBlockedView {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (/филиал/i.test(text) && (/выбер/i.test(text) || /не выбран/i.test(text))) {
    return resolveNeedsBranchBlocked(true);
  }
  if (/нет филиал/i.test(text) || /добавьте адрес/i.test(text)) {
    return resolveNeedsBranchBlocked(false);
  }
  if (/клиент/i.test(text)) {
    return {
      title: "Нет клиентов для выпуска",
      body: text || NO_CLIENTS_MESSAGE,
      actionLabel: "Открыть полный кабинет",
      actionKind: "open_full_cabinet",
      cabinetPath: clientsCabinetPath(),
    };
  }
  if (/прав/i.test(text) || /доступ/i.test(text) || /руководител/i.test(text)) {
    return {
      title: "Нет прав на выпуск",
      body: text,
      actionLabel: null,
      actionKind: "none",
      contactHint: "Обратитесь к руководителю организации — он выдаст доступ на выпуск сертификатов.",
    };
  }
  if (/программ/i.test(text) || /партнёрств/i.test(text) || /партнерств/i.test(text)) {
    return {
      title: "Нет доступных программ",
      body: text || NO_PROGRAMS_MESSAGE,
      actionLabel: "Открыть полный кабинет",
      actionKind: "open_partners",
      cabinetPath: partnersCabinetPath(),
    };
  }
  if (/направлен/i.test(lower)) {
    return resolveIssuerNotReadyBlocked(text, true);
  }

  return {
    title: "Выпуск временно недоступен",
    body: text || "Сейчас выпустить сертификат нельзя.",
    actionLabel: null,
    actionKind: "none",
    contactHint: "Обратитесь в поддержку RemCard или к администратору организации.",
  };
}

export function resolveLoadErrorBlocked(message: string): MiniCertBlockedView {
  return {
    title: "Не удалось загрузить данные",
    body: message,
    actionLabel: null,
    actionKind: "none",
    contactHint: "Проверьте подключение и повторите позже. Если ошибка останется — обратитесь в поддержку RemCard.",
  };
}

/** Backend copy for an already-active directional partnership (match by text). */
export const PARTNERSHIP_ALREADY_EXISTS_MESSAGE = "Партнёрство уже существует";

export const PARTNERSHIP_ALREADY_EXISTS_GUIDANCE =
  "С этим партнёром это направление уже действует. Чтобы изменить условия — откройте партнёрство в списке. Чтобы добавить обратное направление — выберите другой вариант в «Кто кого рекомендует»";

export function isPartnershipAlreadyExistsMessage(message: string): boolean {
  return /партнёрство уже существует|партнерство уже существует/i.test(message.trim());
}
