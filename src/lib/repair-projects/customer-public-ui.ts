import { appConfig } from "@/lib/config";

/** Публичная страница «Ход ремонта по ссылке» — /p/:token (как КП на /kp/:token). */
export function repairProjectPublicUrl(token: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : appConfig.appUrl.replace(/\/$/, "");
  return `${origin}/p/${encodeURIComponent(token)}`;
}