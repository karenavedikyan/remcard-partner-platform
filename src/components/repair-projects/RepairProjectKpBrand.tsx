"use client";

export function repairProjectKpBrandInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

type Props = {
  name: string;
  logoUrl: string | null;
};

/** Логотип или инициалы и название — как в шапке листа КП (.rt-kp-brand), без подписи «о компании · город». */
export function RepairProjectKpBrand({ name, logoUrl }: Props) {
  const showLogo = Boolean(logoUrl);
  return (
    <span className="rt-kp-brand" data-testid="rt-kp-brand">
      {showLogo ? (
        <span className="rt-kp-logo is-file">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoUrl!} alt="" data-testid="rt-kp-logo-img" />
        </span>
      ) : (
        <span className="rt-kp-logo" aria-hidden="true">
          {repairProjectKpBrandInitials(name)}
        </span>
      )}
      <span>
        <strong>{name}</strong>
      </span>
    </span>
  );
}