const UNSAFE_DISPOSITION = /[\u0000-\u001F\u007F]/;

/** Upstream file responses we may forward Content-Disposition for. */
export function proxyPathForwardsContentDisposition(pathname: string, method: string): boolean {
  const upper = method.toUpperCase();
  if (upper === "POST" && /^\/api\/pro\/repair-projects\/[^/]+\/export$/.test(pathname)) {
    return true;
  }
  if (upper === "GET" && pathname === "/api/pro/repair-projects/rates/export") {
    return true;
  }
  if (upper === "GET" && pathname === "/api/pro/wallet/settlements/act/export") {
    return true;
  }
  if (upper === "GET" && pathname === "/api/pro/repair-projects/rates/template") {
    return true;
  }
  if (
    upper === "GET" &&
    /^\/api\/pro\/repair-projects\/[^/]+\/stages\/[^/]+\/material-request\/pdf$/.test(pathname)
  ) {
    return true;
  }
  return false;
}

/**
 * Allow only attachment dispositions with filename / filename*=UTF-8'' (no newlines).
 */
export function validateProxyContentDisposition(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  if (UNSAFE_DISPOSITION.test(raw)) {
    return null;
  }
  const value = raw.trim();
  if (!value) {
    return null;
  }
  if (!/^attachment\b/i.test(value)) {
    return null;
  }
  const hasFilename = /(?:^|;)\s*filename\s*=/i.test(value);
  const hasUtf8Star = /(?:^|;)\s*filename\*\s*=\s*UTF-8''/i.test(value);
  if (!hasFilename && !hasUtf8Star) {
    return null;
  }
  return value;
}

export function parseContentDispositionFilename(disposition: string | null): string | null {
  if (!disposition) {
    return null;
  }
  const starMatch = disposition.match(/(?:^|;)\s*filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (starMatch?.[1]) {
    const encoded = starMatch[1].trim();
    try {
      return decodeURIComponent(encoded);
    } catch {
      return null;
    }
  }
  const quoted = disposition.match(/(?:^|;)\s*filename\s*=\s*"([^"]*)"/i);
  if (quoted) {
    return quoted[1] || null;
  }
  const bare = disposition.match(/(?:^|;)\s*filename\s*=\s*([^;\s]+)/i);
  return bare?.[1]?.trim() ?? null;
}