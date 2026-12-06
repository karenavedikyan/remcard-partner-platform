import { remcardApiErrorMessage, remcardFetch, type ApiErrorBody } from "@/lib/api-client";

export const PARTNER_PORTFOLIO_MAX = 12;

export type PartnerPortfolioItem = {
  id: string;
  imageUrl: string;
  main?: boolean;
};

export type PartnerPortfolioListResponse = {
  items: PartnerPortfolioItem[];
};

function normalizeItem(raw: Record<string, unknown>): PartnerPortfolioItem | null {
  const id = typeof raw.id === "string" ? raw.id : null;
  const imageUrl =
    typeof raw.imageUrl === "string"
      ? raw.imageUrl
      : typeof raw.url === "string"
        ? raw.url
        : null;
  if (!id || !imageUrl) return null;
  return {
    id,
    imageUrl,
    main: raw.main === true,
  };
}

export function parsePartnerPortfolioList(payload: unknown): PartnerPortfolioItem[] {
  if (Array.isArray(payload)) {
    return payload
      .map((row) => (row && typeof row === "object" ? normalizeItem(row as Record<string, unknown>) : null))
      .filter((x): x is PartnerPortfolioItem => Boolean(x));
  }
  if (payload && typeof payload === "object") {
    const items = (payload as PartnerPortfolioListResponse).items;
    if (Array.isArray(items)) {
      return items
        .map((row) => normalizeItem(row as unknown as Record<string, unknown>))
        .filter((x): x is PartnerPortfolioItem => Boolean(x));
    }
  }
  return [];
}

export async function fetchPartnerPortfolio(): Promise<PartnerPortfolioItem[]> {
  const payload = await remcardFetch<unknown>("/api/pro/portfolio", { method: "GET" });
  return parsePartnerPortfolioList(payload);
}

export type PortfolioMutationResult =
  | { ok: true; item?: PartnerPortfolioItem; items?: PartnerPortfolioItem[] }
  | { ok: false; error: string; status?: number };

async function readUploadError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ApiErrorBody;
    return remcardApiErrorMessage(res.status, res.statusText, data);
  } catch {
    return remcardApiErrorMessage(res.status, res.statusText, null);
  }
}

export async function uploadPartnerPortfolioFile(file: File): Promise<PortfolioMutationResult> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  try {
    const res = await fetch("/api/remcard/api/pro/portfolio", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    if (!res.ok) {
      return { ok: false, status: res.status, error: await readUploadError(res) };
    }
    const payload = (await res.json()) as unknown;
    const item =
      payload && typeof payload === "object" && !Array.isArray(payload)
        ? normalizeItem(payload as Record<string, unknown>)
        : null;
    return item ? { ok: true, item } : { ok: true };
  } catch {
    return { ok: false, error: "Не удалось загрузить фото. Проверьте интернет." };
  }
}

export async function setPartnerPortfolioMain(id: string): Promise<PortfolioMutationResult> {
  try {
    await remcardFetch(`/api/pro/portfolio/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { main: true },
    });
    return { ok: true };
  } catch (e) {
    const status = e && typeof e === "object" && "status" in e ? Number((e as { status: number }).status) : undefined;
    const message =
      e && typeof e === "object" && "message" in e ? String((e as { message: string }).message) : "Ошибка";
    return { ok: false, status, error: message };
  }
}

export async function deletePartnerPortfolioItem(id: string): Promise<PortfolioMutationResult> {
  try {
    await remcardFetch(`/api/pro/portfolio/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return { ok: true };
  } catch (e) {
    const status = e && typeof e === "object" && "status" in e ? Number((e as { status: number }).status) : undefined;
    const message =
      e && typeof e === "object" && "message" in e ? String((e as { message: string }).message) : "Ошибка";
    return { ok: false, status, error: message };
  }
}