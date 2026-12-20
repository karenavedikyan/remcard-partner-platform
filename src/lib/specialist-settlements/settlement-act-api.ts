import { remcardFetch, remcardFetchBlob } from "@/lib/api-client";
import {
  assertSettlementActPayload,
  type SettlementActPayload,
} from "@/lib/specialist-settlements/settlement-act-types";

export type FetchSettlementActInput = {
  counterpartyId: string;
  from: string;
  to: string;
};

function buildActQuery(input: FetchSettlementActInput): string {
  const params = new URLSearchParams();
  params.set("counterpartyId", input.counterpartyId);
  params.set("from", input.from);
  params.set("to", input.to);
  return params.toString();
}

export async function fetchSettlementAct(
  input: FetchSettlementActInput,
): Promise<SettlementActPayload> {
  const qs = buildActQuery(input);
  const body = await remcardFetch<unknown>(`/api/pro/wallet/settlements/act?${qs}`);
  assertSettlementActPayload(body);
  return body;
}

export async function downloadSettlementActXlsx(
  input: FetchSettlementActInput,
): Promise<void> {
  const qs = buildActQuery(input);
  const { blob, filename } = await remcardFetchBlob(
    `/api/pro/wallet/settlements/act/export?${qs}`,
    { method: "GET" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? "Акт сверки.xlsx";
  a.click();
  URL.revokeObjectURL(url);
}