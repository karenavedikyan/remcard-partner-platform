import { appConfig } from "@/lib/config";

/** Страница мастера — `/w/:publicToken` (не `publicUrl` бэкенда). */
export function repairProjectWorkerPublicUrl(publicToken: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : appConfig.appUrl.replace(/\/$/, "");
  return `${origin}/w/${encodeURIComponent(publicToken)}`;
}