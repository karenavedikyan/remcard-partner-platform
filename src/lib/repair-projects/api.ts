import type { ApiErrorBody } from "@/lib/api-client";
import { RemcardApiError, remcardFetch, remcardFetchBlob } from "@/lib/api-client";
import { fetchReceivingAppealsWorkspace } from "@/lib/clients-parity/receiving-appeals-api";
import {
  mapAppealsToWizardClients,
  wizardClientLabel,
} from "@/lib/repair-projects/wizard-mapper";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { mapRepairProjectDetailResponse } from "@/lib/repair-projects/detail-mapper";
import type {
  DeleteRepairProjectSubBody,
  PatchRepairProjectStageBody,
  PatchRepairProjectSubBody,
  PatchRepairProjectTaskBody,
  PostRepairProjectSubBody,
  PostRepairProjectTaskBody,
  PostRepairProjectTasksBulkBody,
} from "@/lib/repair-projects/stage-tasks-logic";
import {
  buildBulkBody,
  buildDeleteSubBody,
  buildPatchStageBody,
  buildPatchSubBody,
  buildPatchTaskBody,
  buildPostSubBody,
  buildPostTaskBody,
} from "@/lib/repair-projects/stage-tasks-logic";
import type {
  PatchRepairProjectCalcBody,
  PostRepairProjectCalcBody,
  RepairProjectCalcDto,
  RepairProjectCalcsListResponse,
  RepairProjectCalcsReference,
} from "@/lib/repair-projects/calc-types";
import type {
  PatchRepairProjectOfferBody,
  PatchRepairProjectOfferProfileBody,
  PostRepairProjectOfferSendBody,
  PostRepairProjectOfferSendResponse,
  RepairProjectOfferProfile,
  RepairProjectOfferResponse,
} from "@/lib/repair-projects/offer-types";
import type { PublicMaterialReplyBody } from "@/lib/repair-projects/material-reply-logic";
import type {
  MaterialRequestScreenResponse,
  MaterialRequestSellersResponse,
  PostMaterialRequestSendResponse,
  PostPublicMaterialReplyResponse,
  PublicMaterialRequestResponse,
  RepairProjectPurchasesBoardResponse,
  StagePurchasesPayload,
  StagePurchasesResponse,
} from "@/lib/repair-projects/purchase-types";
import type {
  PatchRepairProjectFileBody,
  RepairProjectFilesResponse,
} from "@/lib/repair-projects/files-types";
import type {
  PatchRepairProjectCustomerPaymentBody,
  PatchRepairProjectFundBody,
  PostRepairProjectCustomerPaymentBody,
  PostRepairProjectFundBody,
  RepairProjectMoneyResponse,
} from "@/lib/repair-projects/money-types";
import type {
  PatchRepairProjectStageExtraBody,
  PostPublicExtraAnswerBody,
  PostPublicExtraAnswerResponse,
  PostPublicStageAcceptResponse,
  PostPublicStageReturnBody,
  PostPublicStageReturnResponse,
  PostRepairProjectStageExtraBody,
  PostRepairProjectStageSubmitBody,
  PublicRepairProjectResponse,
  RepairProjectExtraDeleteResponse,
  RepairProjectExtraMutationResponse,
  RepairProjectProgressLinkResponse,
  RepairProjectSimpleOk,
} from "@/lib/repair-projects/customer-types";
import {
  assertPublicCustomerGetResponse,
  assertPublicMaterialReplyPostResponse,
  assertPublicMaterialRequestGetResponse,
} from "@/lib/repair-projects/public-guest-contract";
import type {
  PatchRepairProjectRateBody,
  PostRepairProjectRateBody,
  PostRepairProjectRatesIntegrationBody,
  RepairProjectRateDto,
  RepairProjectRatesImportCommitResponse,
  RepairProjectRatesImportPreviewResponse,
  RepairProjectRatesIntegrationDto,
  RepairProjectRatesResponse,
} from "@/lib/repair-projects/rates-types";
import {
  assertRepairProjectBulkResponse,
  assertRepairProjectEventsResponse,
  assertRepairProjectRightsPatchResponse,
} from "@/lib/repair-projects/lifecycle-contract";
import type {
  PatchRepairProjectRightsBody,
  PostRepairProjectExportBody,
  RepairProjectBulkResponse,
  RepairProjectEventDto,
  RepairProjectBulkAction,
  RepairProjectLifecycleOkResponse,
  RepairProjectListScope,
  RepairProjectRightsPatchResponse,
} from "@/lib/repair-projects/lifecycle-types";
import { mapRepairProjectPeopleResponse } from "@/lib/repair-projects/people-contract";
import type { RepairProjectPeopleResponse } from "@/lib/repair-projects/people-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import type {
  PostRepairProjectTransferBody,
  RepairProjectCopyResponse,
  RepairProjectIncomingTransfersResponse,
  RepairProjectTransferLinkInfo,
} from "@/lib/repair-projects/transfer-types";
import type {
  PatchRepairProjectMemberSeesBody,
  PostRepairProjectAssignBody,
  PostRepairProjectMemberBody,
  RepairProjectTasksBoardResponse,
  TasksBoardScope,
  TasksDueFilter,
} from "@/lib/repair-projects/team-types";
import { assertWorkerLinkResponse } from "@/lib/repair-projects/worker-contract";
import type { RepairProjectWorkerLinkResponse } from "@/lib/repair-projects/worker-types";
import {
  mapCalculatorWire,
  mapEstimateWire,
  mapNavigatorWire,
  type CalculatorWire,
  type EstimateWire,
  type NavigatorWire,
} from "@/lib/repair-projects/wizard-api";
import {
  mapHandoutWorkerPublicUrls,
  type CreateProjectRouteWire,
} from "@/lib/repair-projects/wizard-assignment-logic";
import type {
  CreateRepairProjectBody,
  PatchRepairProjectBody,
  CreateRepairProjectResponse,
  RepairCalculatorRef,
  RepairEstimateRequest,
  RepairEstimateResponse,
  RepairNavigatorRef,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";
import { mapRepairProjectStaffListWire } from "@/lib/repair-projects/staff-api-map";
import type { RepairProjectStaffListWireResponse } from "@/lib/repair-projects/staff-types";

const REPAIR_PROJECT_RATES_PATH = "/api/pro/repair-projects/rates";

const CALCULATOR_PATH = "/api/pro/repair-projects/reference/calculator";
const NAVIGATOR_PATH = "/api/pro/repair-projects/reference/navigator";
const ESTIMATE_PATH = "/api/pro/repair-projects/estimate";

export async function fetchRepairProjects(
  scope: RepairProjectListScope = "active",
): Promise<RepairProjectListResponse> {
  const qs = scope === "active" ? "" : `?scope=${encodeURIComponent(scope)}`;
  return remcardFetch<RepairProjectListResponse>(`/api/pro/repair-projects${qs}`);
}

export async function fetchRepairProjectStaffList() {
  const wire = await remcardFetch<RepairProjectStaffListWireResponse>(
    "/api/pro/repair-projects/staff",
  );
  return mapRepairProjectStaffListWire(wire);
}

export async function fetchRepairProjectsPeople(): Promise<RepairProjectPeopleResponse> {
  const wire = await remcardFetch<unknown>("/api/pro/repair-projects/people");
  return mapRepairProjectPeopleResponse(wire);
}

function repairProjectIdPath(projectId: string): string {
  return `/api/pro/repair-projects/${encodeURIComponent(projectId)}`;
}

export async function postRepairProjectArchive(
  projectId: string,
): Promise<RepairProjectLifecycleOkResponse> {
  return remcardFetch<RepairProjectLifecycleOkResponse>(`${repairProjectIdPath(projectId)}/archive`, {
    method: "POST",
  });
}

export async function postRepairProjectUnarchive(
  projectId: string,
): Promise<RepairProjectLifecycleOkResponse> {
  return remcardFetch<RepairProjectLifecycleOkResponse>(
    `${repairProjectIdPath(projectId)}/unarchive`,
    { method: "POST" },
  );
}

export async function postRepairProjectTrash(
  projectId: string,
): Promise<RepairProjectLifecycleOkResponse> {
  return remcardFetch<RepairProjectLifecycleOkResponse>(`${repairProjectIdPath(projectId)}/trash`, {
    method: "POST",
  });
}

export async function postRepairProjectRestore(
  projectId: string,
): Promise<RepairProjectLifecycleOkResponse> {
  return remcardFetch<RepairProjectLifecycleOkResponse>(`${repairProjectIdPath(projectId)}/restore`, {
    method: "POST",
  });
}

export async function deleteRepairProjectPurge(
  projectId: string,
): Promise<RepairProjectLifecycleOkResponse> {
  return remcardFetch<RepairProjectLifecycleOkResponse>(`${repairProjectIdPath(projectId)}/purge`, {
    method: "DELETE",
  });
}

export async function postRepairProjectsBulk(body: {
  action: RepairProjectBulkAction;
  ids: string[];
}): Promise<RepairProjectBulkResponse> {
  const payload = await remcardFetch<unknown>("/api/pro/repair-projects/bulk", {
    method: "POST",
    body,
  });
  assertRepairProjectBulkResponse(payload);
  return payload;
}

export async function patchRepairProjectRights(
  projectId: string,
  body: PatchRepairProjectRightsBody,
): Promise<RepairProjectRightsPatchResponse> {
  const payload = await remcardFetch<unknown>(`${repairProjectIdPath(projectId)}/rights`, {
    method: "PATCH",
    body,
  });
  assertRepairProjectRightsPatchResponse(payload);
  return payload;
}

export async function fetchRepairProjectEvents(projectId: string): Promise<RepairProjectEventDto[]> {
  const payload = await remcardFetch<unknown>(`${repairProjectIdPath(projectId)}/events`);
  assertRepairProjectEventsResponse(payload);
  return payload;
}

export async function postRepairProjectExport(
  projectId: string,
  body: PostRepairProjectExportBody,
): Promise<{ blob: Blob; filename: string | null }> {
  return remcardFetchBlob(`${repairProjectIdPath(projectId)}/export`, {
    method: "POST",
    body,
  });
}

export async function postRepairProjectCopy(projectId: string): Promise<RepairProjectCopyResponse> {
  return remcardFetch<RepairProjectCopyResponse>(`${repairProjectIdPath(projectId)}/copy`, {
    method: "POST",
  });
}

export async function postRepairProjectImport(file: File): Promise<RepairProjectCopyResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  return remcardMultipart<RepairProjectCopyResponse>("/api/pro/repair-projects/import", formData);
}

export async function postRepairProjectTransfer(
  projectId: string,
  body: PostRepairProjectTransferBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(`${repairProjectIdPath(projectId)}/transfer`, {
    method: "POST",
    body,
  });
}

export async function deleteRepairProjectTransfer(
  projectId: string,
): Promise<RepairProjectLifecycleOkResponse> {
  return remcardFetch<RepairProjectLifecycleOkResponse>(`${repairProjectIdPath(projectId)}/transfer`, {
    method: "DELETE",
  });
}

export async function fetchRepairProjectIncomingTransfers(): Promise<RepairProjectIncomingTransfersResponse> {
  return remcardFetch<RepairProjectIncomingTransfersResponse>(
    "/api/pro/repair-projects/transfers/incoming",
  );
}

export async function postRepairProjectTransferAccept(transferId: string): Promise<{ projectId: string }> {
  return remcardFetch<{ projectId: string }>(
    `/api/pro/repair-projects/transfers/${encodeURIComponent(transferId)}/accept`,
    { method: "POST" },
  );
}

export async function postRepairProjectTransferDecline(transferId: string): Promise<{ ok: true }> {
  return remcardFetch<{ ok: true }>(
    `/api/pro/repair-projects/transfers/${encodeURIComponent(transferId)}/decline`,
    { method: "POST" },
  );
}

export async function fetchRepairProjectTransferLink(
  token: string,
): Promise<RepairProjectTransferLinkInfo> {
  return remcardFetch<RepairProjectTransferLinkInfo>(
    `/api/pro/repair-projects/transfers/link/${encodeURIComponent(token)}`,
  );
}

export async function postRepairProjectTransferLinkAccept(
  token: string,
): Promise<{ projectId: string }> {
  return remcardFetch<{ projectId: string }>(
    `/api/pro/repair-projects/transfers/link/${encodeURIComponent(token)}/accept`,
    { method: "POST" },
  );
}

export async function postRepairProjectTransferLinkDecline(token: string): Promise<{ ok: true }> {
  return remcardFetch<{ ok: true }>(
    `/api/pro/repair-projects/transfers/link/${encodeURIComponent(token)}/decline`,
    { method: "POST" },
  );
}

export async function fetchRepairProjectDetail(
  id: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectDetailResponse> {
  const wire = await remcardFetch<unknown>(
    `/api/pro/repair-projects/${encodeURIComponent(id)}`,
    { signal: options?.signal },
  );
  return mapRepairProjectDetailResponse(wire);
}

export async function patchRepairProject(
  projectId: string,
  body: PatchRepairProjectBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}`,
    { method: "PATCH", body },
  );
}

export type PatchRepairProjectEstimateBody = {
  plan?: Record<string, unknown>;
  calculatorAnswers?: Record<string, unknown>;
  resetCalculator?: boolean;
  resetPlan?: boolean;
};

export async function patchRepairProjectEstimate(
  projectId: string,
  body: PatchRepairProjectEstimateBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/estimate`,
    { method: "PATCH", body },
  );
}

function stageBasePath(projectId: string, stageId: string): string {
  return `/api/pro/repair-projects/${encodeURIComponent(projectId)}/stages/${encodeURIComponent(stageId)}`;
}

function projectTasksBasePath(projectId: string): string {
  return `/api/pro/repair-projects/${encodeURIComponent(projectId)}/tasks`;
}

export async function patchRepairProjectStage(
  projectId: string,
  stageId: string,
  body: PatchRepairProjectStageBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(stageBasePath(projectId, stageId), {
    method: "PATCH",
    body: buildPatchStageBody(body),
  });
}

export async function patchRepairProjectStageStart(
  projectId: string,
  stageId: string,
): Promise<RepairProjectDetailResponse> {
  return patchRepairProjectStage(projectId, stageId, { start: true });
}

export async function postRepairProjectSub(
  projectId: string,
  stageId: string,
  body: PostRepairProjectSubBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(`${stageBasePath(projectId, stageId)}/subs`, {
    method: "POST",
    body: buildPostSubBody(body),
  });
}

export async function patchRepairProjectSub(
  projectId: string,
  stageId: string,
  subId: string,
  body: PatchRepairProjectSubBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/subs/${encodeURIComponent(subId)}`,
    { method: "PATCH", body: buildPatchSubBody(body) },
  );
}

export async function deleteRepairProjectSub(
  projectId: string,
  stageId: string,
  subId: string,
  body: DeleteRepairProjectSubBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/subs/${encodeURIComponent(subId)}`,
    { method: "DELETE", body: buildDeleteSubBody(body) },
  );
}

export async function postRepairProjectTask(
  projectId: string,
  body: PostRepairProjectTaskBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(projectTasksBasePath(projectId), {
    method: "POST",
    body: buildPostTaskBody(body),
  });
}

export async function patchRepairProjectTask(
  projectId: string,
  taskId: string,
  body: PatchRepairProjectTaskBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${projectTasksBasePath(projectId)}/${encodeURIComponent(taskId)}`,
    { method: "PATCH", body: buildPatchTaskBody(body) },
  );
}

export async function deleteRepairProjectTask(
  projectId: string,
  taskId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${projectTasksBasePath(projectId)}/${encodeURIComponent(taskId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectTasksBulk(
  projectId: string,
  body: PostRepairProjectTasksBulkBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(`${projectTasksBasePath(projectId)}/bulk`, {
    method: "POST",
    body: buildBulkBody(body),
  });
}

export { projectTasksBasePath };

function calcsBasePath(projectId: string): string {
  return `/api/pro/repair-projects/${encodeURIComponent(projectId)}/calcs`;
}

export async function fetchRepairProjectCalcs(
  projectId: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectCalcsListResponse> {
  return remcardFetch<RepairProjectCalcsListResponse>(calcsBasePath(projectId), {
    signal: options?.signal,
  });
}

export async function fetchRepairProjectCalcsReference(
  projectId: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectCalcsReference> {
  return remcardFetch<RepairProjectCalcsReference>(`${calcsBasePath(projectId)}/reference`, {
    signal: options?.signal,
  });
}

export async function fetchRepairProjectCalc(
  projectId: string,
  calcId: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectCalcDto> {
  return remcardFetch<RepairProjectCalcDto>(
    `${calcsBasePath(projectId)}/${encodeURIComponent(calcId)}`,
    { signal: options?.signal },
  );
}

export async function postRepairProjectCalc(
  projectId: string,
  body: PostRepairProjectCalcBody,
): Promise<RepairProjectCalcDto> {
  return remcardFetch<RepairProjectCalcDto>(calcsBasePath(projectId), {
    method: "POST",
    body,
  });
}

export async function patchRepairProjectCalc(
  projectId: string,
  calcId: string,
  body: PatchRepairProjectCalcBody,
): Promise<RepairProjectCalcDto> {
  return remcardFetch<RepairProjectCalcDto>(
    `${calcsBasePath(projectId)}/${encodeURIComponent(calcId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectCalc(
  projectId: string,
  calcId: string,
): Promise<void> {
  await remcardFetch<unknown>(
    `${calcsBasePath(projectId)}/${encodeURIComponent(calcId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectCalcVersion(
  projectId: string,
  calcId: string,
  note: string,
): Promise<RepairProjectCalcDto> {
  return remcardFetch<RepairProjectCalcDto>(
    `${calcsBasePath(projectId)}/${encodeURIComponent(calcId)}/versions`,
    { method: "POST", body: { note } },
  );
}

export async function postRepairProjectCalcSend(
  projectId: string,
  calcId: string,
): Promise<RepairProjectCalcDto> {
  return remcardFetch<RepairProjectCalcDto>(
    `${calcsBasePath(projectId)}/${encodeURIComponent(calcId)}/send`,
    { method: "POST", body: {} },
  );
}

export async function postRepairProjectCalcApplyRates(
  projectId: string,
  calcId: string,
): Promise<RepairProjectCalcDto> {
  return remcardFetch<RepairProjectCalcDto>(
    `${calcsBasePath(projectId)}/${encodeURIComponent(calcId)}/apply-rates`,
    { method: "POST", body: {} },
  );
}

export async function fetchRepairProjectRates(): Promise<RepairProjectRatesResponse> {
  return remcardFetch<RepairProjectRatesResponse>(REPAIR_PROJECT_RATES_PATH);
}

export async function postRepairProjectRate(
  body: PostRepairProjectRateBody,
): Promise<RepairProjectRateDto> {
  return remcardFetch<RepairProjectRateDto>(REPAIR_PROJECT_RATES_PATH, {
    method: "POST",
    body,
  });
}

export async function patchRepairProjectRate(
  rateId: string,
  body: PatchRepairProjectRateBody,
): Promise<RepairProjectRateDto> {
  return remcardFetch<RepairProjectRateDto>(
    `${REPAIR_PROJECT_RATES_PATH}/${encodeURIComponent(rateId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectRate(rateId: string): Promise<{ ok: true }> {
  return remcardFetch<{ ok: true }>(
    `${REPAIR_PROJECT_RATES_PATH}/${encodeURIComponent(rateId)}`,
    { method: "DELETE" },
  );
}

async function postRepairProjectRatesImportMode(
  file: File,
  mode: "preview" | "commit",
): Promise<RepairProjectRatesImportPreviewResponse | RepairProjectRatesImportCommitResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  const path = `/api/remcard${REPAIR_PROJECT_RATES_PATH}/import?mode=${mode}`;
  const res = await fetch(path, { method: "POST", body: formData, credentials: "include" });
  if (!res.ok) {
    let errorBody: { error?: string; message?: string } | null = null;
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
  return res.json() as Promise<
    RepairProjectRatesImportPreviewResponse | RepairProjectRatesImportCommitResponse
  >;
}

export async function postRepairProjectRatesImportPreview(
  file: File,
): Promise<RepairProjectRatesImportPreviewResponse> {
  return postRepairProjectRatesImportMode(file, "preview") as Promise<RepairProjectRatesImportPreviewResponse>;
}

export async function postRepairProjectRatesImportCommit(
  file: File,
): Promise<RepairProjectRatesImportCommitResponse> {
  return postRepairProjectRatesImportMode(file, "commit") as Promise<RepairProjectRatesImportCommitResponse>;
}

export function repairProjectRatesTemplateHref(): string {
  return `/api/remcard${REPAIR_PROJECT_RATES_PATH}/template`;
}

export function repairProjectRatesExportHref(format: "csv" | "xlsx" = "csv"): string {
  return `/api/remcard${REPAIR_PROJECT_RATES_PATH}/export?format=${format}`;
}

export async function postRepairProjectRatesIntegration(
  body: PostRepairProjectRatesIntegrationBody,
): Promise<RepairProjectRatesIntegrationDto> {
  return remcardFetch<RepairProjectRatesIntegrationDto>(
    `${REPAIR_PROJECT_RATES_PATH}/integration-request`,
    { method: "POST", body },
  );
}

export async function deleteRepairProjectRatesIntegration(): Promise<{ ok: true }> {
  return remcardFetch<{ ok: true }>(`${REPAIR_PROJECT_RATES_PATH}/integration-request`, {
    method: "DELETE",
  });
}

export async function postRepairProjectSendEstimate(
  projectId: string,
): Promise<RepairProjectCalcsListResponse> {
  return remcardFetch<RepairProjectCalcsListResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/send-estimate`,
    { method: "POST", body: {} },
  );
}

export async function fetchCalculatorRef(): Promise<RepairCalculatorRef> {
  const wire = await remcardFetch<CalculatorWire>(CALCULATOR_PATH);
  return mapCalculatorWire(wire);
}

export async function fetchNavigatorRef(
  objectType: string,
  roomType: string | null,
): Promise<RepairNavigatorRef> {
  const params = new URLSearchParams({ objectType });
  if (roomType) params.set("roomType", roomType);
  const wire = await remcardFetch<NavigatorWire>(`${NAVIGATOR_PATH}?${params.toString()}`);
  return mapNavigatorWire(wire);
}

export async function postRepairEstimate(
  body: RepairEstimateRequest,
  options?: { signal?: AbortSignal },
): Promise<RepairEstimateResponse> {
  const wire = await remcardFetch<EstimateWire>(ESTIMATE_PATH, {
    method: "POST",
    body,
    signal: options?.signal,
  });
  return mapEstimateWire(wire);
}

export async function createRepairProject(
  body: CreateRepairProjectBody,
): Promise<CreateRepairProjectResponse> {
  const wire = await remcardFetch<{
    r: CreateProjectRouteWire & { id: string; name?: string };
    handout?: CreateRepairProjectResponse["handout"];
  }>("/api/pro/repair-projects", {
    method: "POST",
    body,
  });
  return {
    id: wire.r.id,
    name: wire.r.name ?? body.name ?? "Проект",
    handout: mapHandoutWorkerPublicUrls(wire.handout, wire.r),
  };
}

/** Clients picker — same visible label as ReceivingAppealsProfTable primary name cell. */
export async function fetchWizardClients(): Promise<WizardClientOption[]> {
  const loaded = await fetchReceivingAppealsWorkspace({ bucket: "active" });
  if (!loaded.ok) return [];
  const rows = loaded.data.profAppeals ?? loaded.data.appeals;
  return mapAppealsToWizardClients(
    rows.map((row) => {
      const prof = row as {
        id: string;
        appealTitle?: string | null;
        clientName?: string | null;
        clientDisplayName?: string | null;
      };
      return {
        id: prof.id,
        appealTitle: prof.appealTitle ?? null,
        clientName: prof.clientName ?? null,
        clientDisplayName: prof.clientDisplayName ?? null,
      };
    }),
  );
}

export { wizardClientLabel };

export async function fetchRepairProjectOffer(
  projectId: string,
): Promise<RepairProjectOfferResponse> {
  return remcardFetch<RepairProjectOfferResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/offer`,
  );
}

export async function patchRepairProjectOffer(
  projectId: string,
  body: PatchRepairProjectOfferBody,
): Promise<RepairProjectOfferResponse> {
  return remcardFetch<RepairProjectOfferResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/offer`,
    { method: "PATCH", body },
  );
}

export async function postRepairProjectOfferSend(
  projectId: string,
  body: PostRepairProjectOfferSendBody = {},
): Promise<PostRepairProjectOfferSendResponse> {
  return remcardFetch<PostRepairProjectOfferSendResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/offer/send`,
    { method: "POST", body },
  );
}

export async function postRepairProjectOfferRevoke(
  projectId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/offer/revoke`,
    { method: "POST", body: {} },
  );
}

export async function fetchRepairProjectOfferProfile(): Promise<RepairProjectOfferProfile> {
  return remcardFetch<RepairProjectOfferProfile>("/api/pro/repair-projects/profile/offer");
}

export async function patchRepairProjectOfferProfile(
  body: PatchRepairProjectOfferProfileBody,
): Promise<RepairProjectOfferProfile> {
  return remcardFetch<RepairProjectOfferProfile>("/api/pro/repair-projects/profile/offer", {
    method: "PATCH",
    body,
  });
}

export async function postRepairProjectOfferContact(body: {
  kind: string;
  value: string;
  base?: string;
}): Promise<{ profile: RepairProjectOfferProfile; contact: { id: string } }> {
  return remcardFetch("/api/pro/repair-projects/profile/offer/contacts", {
    method: "POST",
    body,
  });
}

export async function deleteRepairProjectOfferContact(
  id: string,
): Promise<RepairProjectOfferProfile> {
  return remcardFetch<RepairProjectOfferProfile>(
    "/api/pro/repair-projects/profile/offer/contacts",
    { method: "DELETE", body: { id } },
  );
}

export async function postRepairProjectOfferStaff(body: {
  name: string;
}): Promise<{ profile: RepairProjectOfferProfile; staff: { id: string; name: string } }> {
  return remcardFetch("/api/pro/repair-projects/profile/offer/staff", {
    method: "POST",
    body,
  });
}

export async function deleteRepairProjectOfferLogo(): Promise<RepairProjectOfferProfile> {
  return remcardFetch<RepairProjectOfferProfile>("/api/pro/repair-projects/profile/offer/logo", {
    method: "DELETE",
    body: {},
  });
}

export type PostRepairProjectStagePhotoBody = {
  file: File;
  category: string;
  title?: string;
  stepId?: string | null;
  subStageId?: string | null;
};

export type PatchRepairProjectStagePhotoBody = {
  category?: string;
  title?: string | null;
  showToCustomer?: boolean;
  stepId?: string | null;
  subStageId?: string | null;
};

export type PostRepairProjectStageExpenseBody = {
  kind: "m" | "w";
  title: string;
  sum: number;
  date?: string;
  stepId?: string | null;
  subStageId?: string | null;
  hasBill?: boolean;
};

export type PatchRepairProjectStageExpenseBody = Partial<
  Omit<PostRepairProjectStageExpenseBody, "kind" | "title" | "sum">
> & {
  kind?: "m" | "w";
  title?: string;
  sum?: number;
  showToCustomer?: boolean;
};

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
        "Не удалось загрузить файл",
      errorBody,
    );
  }
  return res.json() as Promise<T>;
}

export async function postRepairProjectStagePhoto(
  projectId: string,
  stageId: string,
  body: PostRepairProjectStagePhotoBody,
): Promise<RepairProjectDetailResponse> {
  const formData = new FormData();
  formData.append("file", body.file, body.file.name);
  formData.append("category", body.category);
  if (body.title) formData.append("title", body.title);
  if (body.stepId) formData.append("stepId", body.stepId);
  if (body.subStageId) formData.append("subStageId", body.subStageId);
  return remcardMultipart<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/photos`,
    formData,
  );
}

export async function patchRepairProjectStagePhoto(
  projectId: string,
  stageId: string,
  photoId: string,
  body: PatchRepairProjectStagePhotoBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/photos/${encodeURIComponent(photoId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectStagePhoto(
  projectId: string,
  stageId: string,
  photoId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/photos/${encodeURIComponent(photoId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectStageExpense(
  projectId: string,
  stageId: string,
  body: PostRepairProjectStageExpenseBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/expenses`,
    { method: "POST", body },
  );
}

export async function patchRepairProjectStageExpense(
  projectId: string,
  stageId: string,
  expenseId: string,
  body: PatchRepairProjectStageExpenseBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/expenses/${encodeURIComponent(expenseId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectStageExpense(
  projectId: string,
  stageId: string,
  expenseId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/expenses/${encodeURIComponent(expenseId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectStageTimerStart(
  projectId: string,
  stageId: string,
  taskId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/timers/${encodeURIComponent(taskId)}/start`,
    { method: "POST", body: {} },
  );
}

export async function postRepairProjectStageTimerStop(
  projectId: string,
  stageId: string,
  taskId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `${stageBasePath(projectId, stageId)}/timers/${encodeURIComponent(taskId)}/stop`,
    { method: "POST", body: {} },
  );
}

export async function fetchRepairProjectStagePurchases(
  projectId: string,
  stageId: string,
): Promise<StagePurchasesResponse> {
  return remcardFetch<StagePurchasesResponse>(`${stageBasePath(projectId, stageId)}/purchases`);
}

export type PostStagePurchaseBody =
  | { title: string; qty?: string; unit?: string }
  | { memoMaterialId: string; qty?: string };

export async function postRepairProjectStagePurchase(
  projectId: string,
  stageId: string,
  body: PostStagePurchaseBody,
): Promise<StagePurchasesResponse> {
  return remcardFetch<StagePurchasesResponse>(`${stageBasePath(projectId, stageId)}/purchases`, {
    method: "POST",
    body,
  });
}

export type PatchStagePurchaseBody = { title?: string; qty?: string | null; unit?: string | null };

export async function patchRepairProjectStagePurchase(
  projectId: string,
  stageId: string,
  purchaseId: string,
  body: PatchStagePurchaseBody,
): Promise<{ purchases: StagePurchasesPayload }> {
  return remcardFetch<{ purchases: StagePurchasesPayload }>(
    `${stageBasePath(projectId, stageId)}/purchases/${encodeURIComponent(purchaseId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectStagePurchase(
  projectId: string,
  stageId: string,
  purchaseId: string,
): Promise<{ purchases: StagePurchasesPayload }> {
  return remcardFetch<{ purchases: StagePurchasesPayload }>(
    `${stageBasePath(projectId, stageId)}/purchases/${encodeURIComponent(purchaseId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectStagePurchaseBought(
  projectId: string,
  stageId: string,
  body: { key: string; bought?: boolean },
): Promise<{ purchases: StagePurchasesPayload }> {
  return remcardFetch<{ purchases: StagePurchasesPayload }>(
    `${stageBasePath(projectId, stageId)}/purchases/bought`,
    { method: "POST", body },
  );
}

function purchasesQuery(params: {
  show?: "todo" | "done";
  stageL1Id?: string | null;
  projectId?: string | null;
}): string {
  const q = new URLSearchParams();
  if (params.show === "done") q.set("show", "done");
  if (params.stageL1Id) q.set("stageL1Id", params.stageL1Id);
  if (params.projectId) q.set("projectId", params.projectId);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function fetchRepairProjectsPurchasesBoard(params?: {
  show?: "todo" | "done";
  projectId?: string | null;
  stageL1Id?: string | null;
}): Promise<RepairProjectPurchasesBoardResponse> {
  return remcardFetch<RepairProjectPurchasesBoardResponse>(
    `/api/pro/repair-projects/purchases${purchasesQuery(params ?? {})}`,
  );
}

export async function fetchRepairProjectPurchasesBoard(
  projectId: string,
  params?: { show?: "todo" | "done"; stageL1Id?: string | null },
): Promise<RepairProjectPurchasesBoardResponse> {
  return remcardFetch<RepairProjectPurchasesBoardResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/purchases${purchasesQuery(params ?? {})}`,
  );
}

export async function fetchRepairProjectMaterialRequest(
  projectId: string,
  stageId: string,
): Promise<MaterialRequestScreenResponse> {
  return remcardFetch<MaterialRequestScreenResponse>(
    `${stageBasePath(projectId, stageId)}/material-request`,
  );
}

export async function fetchRepairProjectMaterialRequestSellers(
  projectId: string,
): Promise<MaterialRequestSellersResponse> {
  return remcardFetch(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/material-request/sellers`,
  );
}

export type PatchMaterialRequestBody = {
  fulfillment?: "delivery" | "pickup";
  needDate?: string | null;
  comment?: string | null;
  lines?: Array<{ key: string; qty?: string | null; qtyNumber?: number | null }>;
  sellerIds?: string[];
};

export async function patchRepairProjectMaterialRequest(
  projectId: string,
  stageId: string,
  body: PatchMaterialRequestBody,
): Promise<{ request: MaterialRequestScreenResponse["request"] }> {
  return remcardFetch(`${stageBasePath(projectId, stageId)}/material-request`, {
    method: "PATCH",
    body,
  });
}

export async function postRepairProjectMaterialRequestSend(
  projectId: string,
  stageId: string,
  body?: { sellerIds?: string[] },
): Promise<PostMaterialRequestSendResponse> {
  return remcardFetch<PostMaterialRequestSendResponse>(
    `${stageBasePath(projectId, stageId)}/material-request/send`,
    { method: "POST", body: body ?? {} },
  );
}

export async function postRepairProjectMaterialRequestRevoke(
  projectId: string,
  stageId: string,
): Promise<{ request: MaterialRequestScreenResponse["request"] }> {
  return remcardFetch(`${stageBasePath(projectId, stageId)}/material-request/revoke`, {
    method: "POST",
    body: {},
  });
}

export function repairProjectMaterialRequestPdfPath(
  projectId: string,
  stageId: string,
): string {
  return `/api/pro/repair-projects/${encodeURIComponent(projectId)}/stages/${encodeURIComponent(stageId)}/material-request/pdf`;
}

export async function postRepairProjectMaterialRequestChoose(
  projectId: string,
  stageId: string,
  body: { replyId: string },
): Promise<{ request: MaterialRequestScreenResponse["request"] }> {
  return remcardFetch(`${stageBasePath(projectId, stageId)}/material-request/choose`, {
    method: "POST",
    body,
  });
}

export async function postRepairProjectMaterialRequestBought(
  projectId: string,
  stageId: string,
): Promise<{ request: MaterialRequestScreenResponse["request"] }> {
  return remcardFetch(`${stageBasePath(projectId, stageId)}/material-request/bought`, {
    method: "POST",
    body: {},
  });
}

export async function fetchPublicMaterialRequest(
  token: string,
  options?: { signal?: AbortSignal },
): Promise<PublicMaterialRequestResponse> {
  const body = await remcardFetch<PublicMaterialRequestResponse>(
    `/api/public/repair-material-requests/${encodeURIComponent(token)}`,
    { signal: options?.signal },
  );
  assertPublicMaterialRequestGetResponse(body);
  return body;
}

export async function postPublicMaterialRequestReply(
  token: string,
  body: PublicMaterialReplyBody,
): Promise<PostPublicMaterialReplyResponse> {
  const res = await remcardFetch<PostPublicMaterialReplyResponse>(
    `/api/public/repair-material-requests/${encodeURIComponent(token)}/reply`,
    { method: "POST", body },
  );
  assertPublicMaterialReplyPostResponse(res);
  return res;
}

export async function fetchRepairProjectsTasksBoard(params?: {
  scope?: TasksBoardScope;
  route?: string;
  who?: string;
  due?: TasksDueFilter;
}): Promise<RepairProjectTasksBoardResponse> {
  const qs = new URLSearchParams();
  if (params?.scope) qs.set("scope", params.scope);
  if (params?.route) qs.set("route", params.route);
  if (params?.who) qs.set("who", params.who);
  if (params?.due) qs.set("due", params.due);
  const tail = qs.toString();
  return remcardFetch<RepairProjectTasksBoardResponse>(
    `/api/pro/repair-projects/tasks${tail ? `?${tail}` : ""}`,
  );
}

export async function postRepairProjectMember(
  projectId: string,
  body: PostRepairProjectMemberBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/members`,
    { method: "POST", body },
  );
}

export async function postRepairProjectAssign(
  projectId: string,
  body: PostRepairProjectAssignBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/assign`,
    { method: "POST", body },
  );
}

export async function patchRepairProjectMemberSees(
  projectId: string,
  memberId: string,
  body: PatchRepairProjectMemberSeesBody,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(memberId)}`,
    { method: "PATCH", body },
  );
}

export async function postRepairProjectMemberAccept(
  projectId: string,
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/members/accept`,
    { method: "POST", body: {} },
  );
}

export async function postRepairProjectStageSubmit(
  projectId: string,
  stageId: string,
  body: PostRepairProjectStageSubmitBody = {},
): Promise<RepairProjectSimpleOk> {
  return remcardFetch<RepairProjectSimpleOk>(
    `${stageBasePath(projectId, stageId)}/submit`,
    { method: "POST", body },
  );
}

export async function postRepairProjectStageRecall(
  projectId: string,
  stageId: string,
): Promise<RepairProjectSimpleOk> {
  return remcardFetch<RepairProjectSimpleOk>(
    `${stageBasePath(projectId, stageId)}/recall`,
    { method: "POST", body: {} },
  );
}

export async function postRepairProjectStageExtra(
  projectId: string,
  stageId: string,
  body: PostRepairProjectStageExtraBody,
): Promise<RepairProjectExtraMutationResponse> {
  return remcardFetch<RepairProjectExtraMutationResponse>(
    `${stageBasePath(projectId, stageId)}/extras`,
    { method: "POST", body },
  );
}

export async function patchRepairProjectStageExtra(
  projectId: string,
  stageId: string,
  extraId: string,
  body: PatchRepairProjectStageExtraBody,
): Promise<RepairProjectExtraMutationResponse> {
  return remcardFetch<RepairProjectExtraMutationResponse>(
    `${stageBasePath(projectId, stageId)}/extras/${encodeURIComponent(extraId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectStageExtra(
  projectId: string,
  stageId: string,
  extraId: string,
): Promise<RepairProjectExtraDeleteResponse> {
  return remcardFetch<RepairProjectExtraDeleteResponse>(
    `${stageBasePath(projectId, stageId)}/extras/${encodeURIComponent(extraId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectProgressLinkSend(
  projectId: string,
): Promise<RepairProjectProgressLinkResponse> {
  return remcardFetch<RepairProjectProgressLinkResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/progress-link/send`,
    { method: "POST", body: {} },
  );
}

export async function postRepairProjectProgressLinkRevoke(
  projectId: string,
): Promise<RepairProjectProgressLinkResponse> {
  return remcardFetch<RepairProjectProgressLinkResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/progress-link/revoke`,
    { method: "POST", body: {} },
  );
}

/** После мутаций, которые отдают только ok/extra/link, подтягиваем карточку проекта. */
export async function refreshRepairProjectDetail(
  projectId: string,
  mutate: () => Promise<unknown>,
): Promise<RepairProjectDetailResponse> {
  await mutate();
  return fetchRepairProjectDetail(projectId);
}

export function mergeProgressLinkIntoDetail(
  detail: RepairProjectDetailResponse,
  link: RepairProjectProgressLinkResponse,
): RepairProjectDetailResponse {
  return {
    ...detail,
    r: {
      ...detail.r,
      progressLink: link,
    },
  };
}

const teamMemberBase = (projectId: string, memberId: string) =>
  `/api/pro/repair-projects/${encodeURIComponent(projectId)}/team/${encodeURIComponent(memberId)}`;

export async function postRepairProjectWorkerLink(
  projectId: string,
  memberId: string,
): Promise<RepairProjectWorkerLinkResponse> {
  const body = await remcardFetch<RepairProjectWorkerLinkResponse>(
    `${teamMemberBase(projectId, memberId)}/worker-link`,
    { method: "POST", body: {} },
  );
  assertWorkerLinkResponse(body);
  return body;
}

export async function postRepairProjectWorkerLinkRevoke(
  projectId: string,
  memberId: string,
): Promise<RepairProjectWorkerLinkResponse> {
  const body = await remcardFetch<RepairProjectWorkerLinkResponse>(
    `${teamMemberBase(projectId, memberId)}/worker-link/revoke`,
    { method: "POST", body: {} },
  );
  assertWorkerLinkResponse(body);
  return body;
}

export async function postRepairProjectTeamMemberRemind(
  projectId: string,
  memberId: string,
): Promise<RepairProjectSimpleOk> {
  return remcardFetch<RepairProjectSimpleOk>(`${teamMemberBase(projectId, memberId)}/remind`, {
    method: "POST",
    body: {},
  });
}

export function mergeWorkerLinkIntoDetail(
  detail: RepairProjectDetailResponse,
  memberId: string,
  link: RepairProjectWorkerLinkResponse,
): RepairProjectDetailResponse {
  const prev =
    detail.r.team?.members.find((m) => m.id === memberId)?.workerLink ??
    detail.r.members.find((m) => m.id === memberId)?.workerLink ??
    null;
  const workerLink = {
    publicToken: link.publicToken,
    publicUrl: link.publicUrl,
    tokenRevokedAt: link.tokenRevokedAt,
    workerLinkSentAt: link.workerLinkSentAt,
    readyAt: prev?.readyAt ?? null,
    comment: prev?.comment ?? null,
  };
  const patchMember = <T extends { id: string; workerLink?: unknown }>(m: T) =>
    m.id === memberId ? { ...m, workerLink } : m;
  const teamMembers = (detail.r.team?.members ?? []).map(patchMember);
  return {
    ...detail,
    r: {
      ...detail.r,
      members: detail.r.members.map(patchMember),
      team: detail.r.team ? { ...detail.r.team, members: teamMembers } : detail.r.team,
    },
  };
}

export async function fetchPublicRepairProject(
  token: string,
  options?: { signal?: AbortSignal },
): Promise<PublicRepairProjectResponse> {
  const body = await remcardFetch<PublicRepairProjectResponse>(
    `/api/public/repair-projects/${encodeURIComponent(token)}`,
    { signal: options?.signal },
  );
  assertPublicCustomerGetResponse(body);
  return body;
}

export async function postPublicRepairProjectStageAccept(
  token: string,
  stageId: string,
): Promise<PostPublicStageAcceptResponse> {
  return remcardFetch<PostPublicStageAcceptResponse>(
    `/api/public/repair-projects/${encodeURIComponent(token)}/stages/${encodeURIComponent(stageId)}/accept`,
    { method: "POST", body: {} },
  );
}

export async function postPublicRepairProjectStageReturn(
  token: string,
  stageId: string,
  body: PostPublicStageReturnBody,
): Promise<PostPublicStageReturnResponse> {
  return remcardFetch<PostPublicStageReturnResponse>(
    `/api/public/repair-projects/${encodeURIComponent(token)}/stages/${encodeURIComponent(stageId)}/return`,
    { method: "POST", body },
  );
}

export async function postPublicRepairProjectExtraAnswer(
  token: string,
  extraId: string,
  body: PostPublicExtraAnswerBody,
): Promise<PostPublicExtraAnswerResponse> {
  return remcardFetch<PostPublicExtraAnswerResponse>(
    `/api/public/repair-projects/${encodeURIComponent(token)}/extras/${encodeURIComponent(extraId)}/answer`,
    { method: "POST", body },
  );
}

const repairProjectBase = (projectId: string) =>
  `/api/pro/repair-projects/${encodeURIComponent(projectId)}`;

export async function fetchRepairProjectMoney(
  projectId: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectMoneyResponse> {
  return remcardFetch<RepairProjectMoneyResponse>(`${repairProjectBase(projectId)}/money`, {
    signal: options?.signal,
  });
}

export async function postRepairProjectCustomerPayment(
  projectId: string,
  body: PostRepairProjectCustomerPaymentBody,
): Promise<RepairProjectMoneyResponse> {
  return remcardFetch<RepairProjectMoneyResponse>(
    `${repairProjectBase(projectId)}/customer-payments`,
    { method: "POST", body },
  );
}

export async function patchRepairProjectCustomerPayment(
  projectId: string,
  paymentId: string,
  body: PatchRepairProjectCustomerPaymentBody,
): Promise<RepairProjectMoneyResponse> {
  return remcardFetch<RepairProjectMoneyResponse>(
    `${repairProjectBase(projectId)}/customer-payments/${encodeURIComponent(paymentId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectCustomerPayment(
  projectId: string,
  paymentId: string,
): Promise<RepairProjectMoneyResponse> {
  return remcardFetch<RepairProjectMoneyResponse>(
    `${repairProjectBase(projectId)}/customer-payments/${encodeURIComponent(paymentId)}`,
    { method: "DELETE" },
  );
}

export async function postRepairProjectFundEntry(
  projectId: string,
  body: PostRepairProjectFundBody,
): Promise<RepairProjectMoneyResponse> {
  return remcardFetch<RepairProjectMoneyResponse>(`${repairProjectBase(projectId)}/fund`, {
    method: "POST",
    body,
  });
}

export async function patchRepairProjectFundEntry(
  projectId: string,
  fundId: string,
  body: PatchRepairProjectFundBody,
): Promise<RepairProjectMoneyResponse> {
  return remcardFetch<RepairProjectMoneyResponse>(
    `${repairProjectBase(projectId)}/fund/${encodeURIComponent(fundId)}`,
    { method: "PATCH", body },
  );
}

export async function fetchRepairProjectFiles(
  projectId: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectFilesResponse> {
  return remcardFetch<RepairProjectFilesResponse>(`${repairProjectBase(projectId)}/files`, {
    signal: options?.signal,
  });
}

export async function postRepairProjectFile(
  projectId: string,
  formData: FormData,
): Promise<RepairProjectFilesResponse> {
  return remcardMultipart<RepairProjectFilesResponse>(
    `${repairProjectBase(projectId)}/files`,
    formData,
  );
}

export async function patchRepairProjectFile(
  projectId: string,
  fileId: string,
  body: PatchRepairProjectFileBody,
): Promise<RepairProjectFilesResponse> {
  return remcardFetch<RepairProjectFilesResponse>(
    `${repairProjectBase(projectId)}/files/${encodeURIComponent(fileId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteRepairProjectFile(
  projectId: string,
  fileId: string,
): Promise<RepairProjectFilesResponse> {
  return remcardFetch<RepairProjectFilesResponse>(
    `${repairProjectBase(projectId)}/files/${encodeURIComponent(fileId)}`,
    { method: "DELETE" },
  );
}

export async function uploadRepairProjectOfferLogo(
  file: File,
): Promise<{ logoUrl: string; profile: RepairProjectOfferProfile }> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  const res = await fetch("/api/remcard/api/pro/repair-projects/profile/offer/logo", {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (!res.ok) {
    let errorBody: { error?: string; message?: string } | null = null;
    try {
      const text = await res.text();
      errorBody = text ? (JSON.parse(text) as { error?: string }) : null;
    } catch {
      // ignore
    }
    throw new RemcardApiError(
      res.status,
      errorBody?.error?.trim() || errorBody?.message?.trim() || "Не удалось загрузить логотип",
      errorBody,
    );
  }
  return res.json() as Promise<{ logoUrl: string; profile: RepairProjectOfferProfile }>;
}