import { ApiErrorBody, RemcardApiError } from "@/lib/api-client";
import {
  PARTNER_OWN_CATALOG_PATH,
  PARTNER_OWN_CATALOG_TEMPLATE_PATH,
  PARTNER_OWN_CATALOG_UPLOAD_PATH,
  partnerOwnCatalogUseFixtures,
} from "./constants";
import {
  fixturePartnerOwnCatalogManual,
  fixturePartnerOwnCatalogUpload,
} from "./fixtures";
import type {
  PartnerOwnCatalogManualPayload,
  PartnerOwnCatalogManualResponse,
  PartnerOwnCatalogUploadApplyResponse,
  PartnerOwnCatalogUploadCheckResponse,
  PartnerOwnCatalogUploadMode,
  PartnerOwnCatalogUploadResponse,
} from "./types";

async function remcardJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/remcard${path}`, {
    credentials: "include",
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let errorBody: ApiErrorBody | null = null;
    try {
      const text = await res.text();
      errorBody = text ? (JSON.parse(text) as ApiErrorBody) : null;
    } catch {
      // ignore
    }
    throw new RemcardApiError(
      res.status,
      errorBody?.message?.trim() || errorBody?.error?.trim() || "Ошибка запроса",
      errorBody,
    );
  }
  return res.json() as Promise<T>;
}

async function remcardMultipart<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`/api/remcard${path}`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (!res.ok) {
    let errorBody: ApiErrorBody | null = null;
    try {
      const text = await res.text();
      errorBody = text ? (JSON.parse(text) as ApiErrorBody) : null;
    } catch {
      // ignore
    }
    throw new RemcardApiError(
      res.status,
      errorBody?.message?.trim() || errorBody?.error?.trim() || "Не удалось загрузить файл",
      errorBody,
    );
  }
  return res.json() as Promise<T>;
}

export async function postPartnerOwnCatalogManual(
  payload: PartnerOwnCatalogManualPayload,
): Promise<PartnerOwnCatalogManualResponse> {
  if (partnerOwnCatalogUseFixtures()) {
    return fixturePartnerOwnCatalogManual(payload);
  }
  return remcardJson<PartnerOwnCatalogManualResponse>(PARTNER_OWN_CATALOG_PATH, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function downloadPartnerOwnCatalogTemplate(): Promise<void> {
  if (partnerOwnCatalogUseFixtures()) {
    const blob = new Blob(["fixture"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "own-catalog-template.xlsx";
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const res = await fetch(`/api/remcard${PARTNER_OWN_CATALOG_TEMPLATE_PATH}`, {
    credentials: "include",
  });
  if (!res.ok) {
    let message = "Не удалось скачать шаблон";
    try {
      const text = await res.text();
      const parsed = text ? (JSON.parse(text) as ApiErrorBody) : null;
      message = parsed?.message?.trim() || message;
    } catch {
      // ignore
    }
    throw new RemcardApiError(res.status, message);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename\*=UTF-8''([^;]+)|filename="([^"]+)"/i.exec(disposition);
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || "own-catalog-template.xlsx");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export async function postPartnerOwnCatalogUpload(
  mode: PartnerOwnCatalogUploadMode,
  file: File,
): Promise<PartnerOwnCatalogUploadResponse> {
  if (partnerOwnCatalogUseFixtures()) {
    return fixturePartnerOwnCatalogUpload(mode);
  }
  const formData = new FormData();
  formData.append("mode", mode);
  formData.append("file", file, file.name);
  return remcardMultipart<PartnerOwnCatalogUploadResponse>(
    PARTNER_OWN_CATALOG_UPLOAD_PATH,
    formData,
  );
}

export function isOwnCatalogUploadCheck(
  res: PartnerOwnCatalogUploadResponse,
): res is PartnerOwnCatalogUploadCheckResponse {
  return "rows" in res && Array.isArray(res.rows);
}

export function isOwnCatalogUploadApply(
  res: PartnerOwnCatalogUploadResponse,
): res is PartnerOwnCatalogUploadApplyResponse {
  return "report" in res && res.report != null;
}