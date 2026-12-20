/**
 * П-М6 — единый клиент публичных маршрутов мастера по ссылке.
 */
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { assertPublicWorkerGetResponse } from "@/lib/repair-projects/worker-contract";
import type {
  PatchPublicWorkerTaskBody,
  PatchPublicWorkerTaskResponse,
  PostPublicWorkerCommentBody,
  PostPublicWorkerCommentResponse,
  PostPublicWorkerPhotoResponse,
  PostPublicWorkerReadyBody,
  PostPublicWorkerReadyResponse,
  PostWorkerLinkClaimResponse,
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
  const body = await remcardFetch<PublicWorkerRepairProjectResponse>(workerBase(token), {
    signal: options?.signal,
  });
  assertPublicWorkerGetResponse(body);
  return body;
}

export async function patchPublicWorkerRepairProjectTask(
  token: string,
  taskId: string,
  body: PatchPublicWorkerTaskBody,
): Promise<PatchPublicWorkerTaskResponse> {
  return remcardFetch<PatchPublicWorkerTaskResponse>(
    `${workerBase(token)}/tasks/${encodeURIComponent(taskId)}`,
    { method: "PATCH", body },
  );
}

export async function postPublicWorkerRepairProjectPhoto(
  token: string,
  file: File,
): Promise<PostPublicWorkerPhotoResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  return remcardWorkerMultipart<PostPublicWorkerPhotoResponse>(
    `${workerBase(token)}/photos`,
    formData,
  );
}

export async function postPublicWorkerRepairProjectComment(
  token: string,
  body: PostPublicWorkerCommentBody,
): Promise<PostPublicWorkerCommentResponse> {
  return remcardFetch<PostPublicWorkerCommentResponse>(`${workerBase(token)}/comment`, {
    method: "POST",
    body,
  });
}

export async function postPublicWorkerRepairProjectReady(
  token: string,
  body: PostPublicWorkerReadyBody,
): Promise<PostPublicWorkerReadyResponse> {
  return remcardFetch<PostPublicWorkerReadyResponse>(`${workerBase(token)}/ready`, {
    method: "POST",
    body,
  });
}

export async function postProRepairProjectWorkerLinkClaim(
  token: string,
): Promise<PostWorkerLinkClaimResponse> {
  return remcardFetch<PostWorkerLinkClaimResponse>(
    "/api/pro/repair-projects/worker-link/claim",
    { method: "POST", body: { token } },
  );
}