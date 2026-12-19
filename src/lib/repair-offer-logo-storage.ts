import { appConfig } from "@/lib/config";

/** Хост объектного хранилища логотипов КП (подписанные URL после 307 с бэкенда). */
export function repairOfferLogoStorageHostname(): string {
  const fromEnv = process.env.REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST?.trim();
  if (fromEnv) return fromEnv;
  const fromPublic = process.env.NEXT_PUBLIC_REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST?.trim();
  if (fromPublic) return fromPublic;
  return "s3.twcstorage.ru";
}

/** Проверяет Location редиректа на хранилище (только https, точное совпадение хоста). */
export function parseRepairOfferLogoStorageUrl(location: string | null): URL | null {
  if (!location?.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(location.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.hostname !== repairOfferLogoStorageHostname()) return null;
  if (parsed.username || parsed.password) return null;
  return parsed;
}

export function isRepairOfferLogoProxyPath(method: string, pathname: string): boolean {
  return method.toUpperCase() === "GET" && /^\/api\/files\/repair-offer-logos\/[^/]+$/.test(pathname);
}

export function remcardPublicSiteOrigin(): string {
  const site = process.env.NEXT_PUBLIC_REMCARD_SITE_URL?.trim() || "https://remcard.ru";
  try {
    return new URL(site).origin;
  } catch {
    return "https://remcard.ru";
  }
}

/** Origin бэкенда API для абсолютных logoUrl в листе КП. */
export function repairOfferLogoBackendOrigin(): string {
  const base = appConfig.remcardApiBaseUrl;
  if (base) {
    try {
      return new URL(base).origin;
    } catch {
      /* fall through */
    }
  }
  return remcardPublicSiteOrigin();
}