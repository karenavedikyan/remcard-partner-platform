import type { NavigatorCatalogAccessResponse } from "./navigator-types";

export type PartnerCatalogSource = "real" | "fixture";

export type FixtureFallbackReason =
  | "feature-off"
  | "no-access"
  | "empty-catalog"
  | "api-error";

export type PartnerCatalogLoadNotice = {
  kind: "demo" | "fixture" | "empty" | "error";
  title: string;
  detail: string;
  organizationId?: string;
  httpStatus?: number;
  fixtureReason?: FixtureFallbackReason;
};

export function fixtureReasonLabel(reason: FixtureFallbackReason): string {
  switch (reason) {
    case "feature-off":
      return "Раздел каталога выключен на этом окружении";
    case "no-access":
      return "Нет доступа к каталогу организации";
    case "empty-catalog":
      return "Каталог пока пуст — импортируйте номенклатуру из 1С";
    case "api-error":
      return "Ошибка ответа API каталога";
    default: {
      const _exhaustive: never = reason;
      return _exhaustive;
    }
  }
}

export function accessDeniedNotice(
  access: NavigatorCatalogAccessResponse | null,
): PartnerCatalogLoadNotice {
  const organizationId = access?.organizationId?.trim() || undefined;
  const code = access?.code?.trim();
  const message = access?.error?.trim();
  const detail = [fixtureReasonLabel("no-access"), code ? `код: ${code}` : null, message]
    .filter(Boolean)
    .join(" · ");
  return {
    kind: "fixture",
    title: "Демо-данные",
    detail,
    organizationId,
    fixtureReason: "no-access",
  };
}

export function formatCatalogUpstreamErrorMessage(input: {
  status: number;
  message: string;
  configured: boolean;
}): string {
  if (!input.configured) {
    return "Адрес бэкенда RemCard не настроен для этого окружения";
  }
  if (input.status === 503) {
    const text = input.message.toLowerCase();
    if (
      text.includes("upstream fetch failed") ||
      text.includes("fetch failed") ||
      text.includes("econnrefused") ||
      text.includes("network")
    ) {
      return "Бэкенд RemCard временно недоступен";
    }
  }
  if (input.status === 0) {
    return "Бэкенд RemCard недоступен";
  }
  const trimmed = input.message.trim();
  if (trimmed && trimmed.length < 240 && !trimmed.startsWith("{")) {
    return `${trimmed} (код ${input.status})`;
  }
  return `Ответ API с кодом ${input.status}`;
}

export function catalogApiErrorNotice(input: {
  httpStatus: number;
  message: string;
  organizationId?: string;
}): PartnerCatalogLoadNotice {
  return {
    kind: "error",
    title: "Не удалось загрузить каталог",
    detail: input.message,
    organizationId: input.organizationId,
    httpStatus: input.httpStatus,
    fixtureReason: "api-error",
  };
}

export function catalogUpstreamFailureNotice(
  failure: {
    status: number;
    message: string;
    configured: boolean;
  },
  organizationId?: string,
): PartnerCatalogLoadNotice {
  return catalogApiErrorNotice({
    httpStatus: failure.status,
    message: formatCatalogUpstreamErrorMessage(failure),
    organizationId,
  });
}

export function emptyCatalogNotice(organizationId?: string): PartnerCatalogLoadNotice {
  return {
    kind: "empty",
    title: "Каталог пока пуст",
    detail:
      "В организации ещё нет моделей из 1С. После импорта они появятся в этом разделе автоматически.",
    organizationId,
    fixtureReason: "empty-catalog",
  };
}

export function demoCatalogNotice(): PartnerCatalogLoadNotice {
  return {
    kind: "demo",
    title: "Демо-данные",
    detail: fixtureReasonLabel("feature-off"),
    fixtureReason: "feature-off",
  };
}