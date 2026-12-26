import { ApiErrorBody, RemcardApiError } from "@/lib/api-client";
import {
  PARTNER_CATALOG_UPLOAD_1C_PATH,
  partnerCatalogUploadUseFixtures,
} from "./constants";
import { fixturePartnerCatalog1cUpload } from "./fixtures";
import type {
  PartnerCatalog1cUploadMode,
  PartnerCatalog1cUploadResponse,
} from "./types";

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
      errorBody?.message?.trim() ||
        errorBody?.error?.trim() ||
        "Не удалось загрузить выгрузку",
      errorBody,
    );
  }
  return res.json() as Promise<T>;
}

function appendUploadFiles(formData: FormData, files: readonly File[]): void {
  if (files.length === 1) {
    formData.append("file", files[0]!, files[0]!.name);
    return;
  }
  const fieldNames = ["products", "products_group", "price", "stock"] as const;
  for (let i = 0; i < fieldNames.length; i++) {
    const file = files[i];
    if (file) formData.append(fieldNames[i]!, file, file.name);
  }
}

export async function postPartnerCatalog1cUpload(
  mode: PartnerCatalog1cUploadMode,
  files: readonly File[],
): Promise<PartnerCatalog1cUploadResponse> {
  if (partnerCatalogUploadUseFixtures()) {
    return fixturePartnerCatalog1cUpload(mode);
  }
  const formData = new FormData();
  formData.append("mode", mode);
  appendUploadFiles(formData, files);
  return remcardMultipart<PartnerCatalog1cUploadResponse>(
    PARTNER_CATALOG_UPLOAD_1C_PATH,
    formData,
  );
}