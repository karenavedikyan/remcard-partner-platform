import { getLegalSiteUrl } from "@/lib/auth-config";

const CATALOG_MEDIA_PREFIX = "/api/catalog-media";

/** Navigator returns catalog media paths relative to the public remcard.ru site. */
export function resolveCatalogMediaUrl(url: string | null | undefined): string | null {
  const raw = url?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith(CATALOG_MEDIA_PREFIX)) {
    return `${getLegalSiteUrl()}${raw}`;
  }
  return raw;
}

export function resolveCatalogMediaUrls(urls: string[] | null | undefined): string[] {
  if (!urls?.length) return [];
  return urls
    .map((src) => resolveCatalogMediaUrl(src))
    .filter((src): src is string => Boolean(src));
}