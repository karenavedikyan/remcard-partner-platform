const MAX_BYTES = 10 * 1024 * 1024;

export const PARTNER_LOGO_ACCEPT = "image/jpeg,image/png,image/webp" as const;

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export type PartnerLogoUploadResult =
  | { ok: true; url: string }
  | { ok: false; error: string; status?: number };

export function validatePartnerLogoFile(file: File): string | null {
  const mime = (file.type || "").toLowerCase();
  const extOk = /\.(jpe?g|png|webp)$/i.test(file.name);
  const okType =
    (mime && ALLOWED_MIME.has(mime)) || (extOk && (!mime || mime === "application/octet-stream"));
  if (!okType) return "Выберите изображение (JPG, PNG или WEBP)";
  if (file.size > MAX_BYTES) return "Файл слишком большой (макс. 10 МБ)";
  return null;
}

/** Partner public card logo via BFF → navigator `/api/upload`. */
export async function uploadPartnerLogoImage(file: File): Promise<PartnerLogoUploadResult> {
  const v = validatePartnerLogoFile(file);
  if (v) return { ok: false, error: v };

  const formData = new FormData();
  formData.append("file", file, file.name);

  try {
    const res = await fetch("/api/remcard/api/upload", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 503) {
        return {
          ok: false,
          status: res.status,
          error: "Хранилище временно недоступно. Попробуйте позже.",
        };
      }
      return {
        ok: false,
        status: res.status,
        error: errData.error || `Ошибка загрузки (${res.status})`,
      };
    }
    const data = (await res.json()) as { url?: string };
    if (data.url) return { ok: true, url: data.url };
    return { ok: false, error: "Сервер не вернул URL изображения" };
  } catch {
    return { ok: false, error: "Не удалось загрузить изображение. Проверьте интернет." };
  }
}