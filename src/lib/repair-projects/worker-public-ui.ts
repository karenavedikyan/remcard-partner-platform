import { appConfig } from "@/lib/config";

/** Публичная страница мастера по ссылке — /w/:token (прототип project/master.html). */
export function repairProjectWorkerPublicUrl(token: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : appConfig.appUrl.replace(/\/$/, "");
  return `${origin}/w/${encodeURIComponent(token)}`;
}