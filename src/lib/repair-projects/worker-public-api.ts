/**
 * П-М6 — единый клиент публичных маршрутов мастера по ссылке.
 * GET/PATCH/POST /api/public/repair-projects/worker/:token/...
 */
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import type {
  PatchPublicWorkerTaskBody,
  PostPublicWorkerCommentBody,
  PostPublicWorkerReadyBody,
  PublicWorkerRepairProjectResponse,
} from "@/lib/repair-projects/worker-types";

const workerBase = (token: string) =>
  `/api/public/repair-projects/worker/${encodeURIComponent(token)}`;

async function remcardWorkerMultipart<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`/api/remcard${path}`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (!res.ok) {
    let errorBody: { error?: string; message?: string; errorCode?: string } | null = null;
    try {
      const text = await res.text();
      errorBody = text ? (JSON.parse(text) as { error?: string }) : null;
    } catch {
      // ignore
    }
    throw new RemcardApiError(
      res.status,
      errorBody?.error?.trim() || errorBody?.message?.trim() || "Не удалось загрузить файл",
      errorBody,
    );
  }
  return res.json() as Promise<T>;
}

export async function fetchPublicWorkerRepairProject(
  token: string,
  options?: { signal?: AbortSignal },
): Promise<PublicWorkerRepairProjectResponse> {
  return remcardFetch<PublicWorkerRepairProjectResponse>(workerBase(token), {
    signal: options?.signal,
  });
}

export async function patchPublicWorkerRepairProjectTask(
  token: string,
  taskId: string,
  body: PatchPublicWorkerTaskBody,
): Promise<PublicWorkerRepairProjectResponse> {
  return remcardFetch<PublicWorkerRepairProjectResponse>(
    `${workerBase(token)}/tasks/${encodeURIComponent(taskId)}`,
    { method: "PATCH", body },
  );
}

export async function postPublicWorkerRepairProjectPhoto(
  token: string,
  file: File,
): Promise<PublicWorkerRepairProjectResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  return remcardWorkerMultipart<PublicWorkerRepairProjectResponse>(
    `${workerBase(token)}/photos`,
    formData,
  );
}

export async function postPublicWorkerRepairProjectComment(
  token: string,
  body: PostPublicWorkerCommentBody,
): Promise<PublicWorkerRepairProjectResponse> {
  return remcardFetch<PublicWorkerRepairProjectResponse>(`${workerBase(token)}/comment`, {
    method: "POST",
    body,
  });
}

export async function postPublicWorkerRepairProjectReady(
  token: string,
  body: PostPublicWorkerReadyBody,
): Promise<PublicWorkerRepairProjectResponse> {
  return remcardFetch<PublicWorkerRepairProjectResponse>(`${workerBase(token)}/ready`, {
    method: "POST",
    body,
  });
}