import { remcardFetch } from "@/lib/api-client";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

export async function fetchRepairProjects(): Promise<RepairProjectListResponse> {
  return remcardFetch<RepairProjectListResponse>("/api/pro/repair-projects");
}