import { remcardFetch } from "@/lib/api-client";
import type { CabinetVariantId } from "./types";

export type CabinetVariantOverrideResponse = {
  cabinetVariantOverride: CabinetVariantId | null;
};

export async function persistCabinetVariantOverride(
  cabinetVariantOverride: CabinetVariantId | null,
): Promise<CabinetVariantOverrideResponse> {
  return remcardFetch<CabinetVariantOverrideResponse>("/api/pro/cabinet-variant", {
    method: "PUT",
    body: { cabinetVariantOverride },
  });
}