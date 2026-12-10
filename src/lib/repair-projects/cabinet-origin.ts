import { appConfig } from "@/lib/config";

/** Origin кабинета: в браузере — текущий origin, на сервере — NEXT_PUBLIC_APP_URL. */
export function repairProjectCabinetOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return appConfig.appUrl.replace(/\/$/, "");
}

export function repairProjectCabinetUrl(pathAndQuery: string): string {
  const path = pathAndQuery.startsWith("/") ? pathAndQuery : `/${pathAndQuery}`;
  return `${repairProjectCabinetOrigin()}${path}`;
}