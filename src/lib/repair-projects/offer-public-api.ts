import { remcardFetch } from "@/lib/api-client";
import type {
  PostPublicRepairOfferAnswerBody,
  PublicRepairOfferResponse,
} from "@/lib/repair-projects/offer-public-types";
import { assertPublicOfferGetResponse } from "@/lib/repair-projects/public-guest-contract";

const base = (token: string) =>
  `/api/public/repair-offers/${encodeURIComponent(token)}`;

export async function fetchPublicRepairOffer(
  token: string,
  options?: { signal?: AbortSignal },
): Promise<PublicRepairOfferResponse> {
  const body = await remcardFetch<PublicRepairOfferResponse>(base(token), {
    signal: options?.signal,
  });
  assertPublicOfferGetResponse(body);
  return body;
}

export async function postPublicRepairOfferAnswer(
  token: string,
  body: PostPublicRepairOfferAnswerBody,
): Promise<unknown> {
  return remcardFetch(`${base(token)}/answer`, { method: "POST", body });
}