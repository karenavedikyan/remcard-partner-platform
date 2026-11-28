import type { PartnerCatalogLoadNotice } from "@/lib/partner-1c-catalog/snapshot-load";
import { PcIconInfo } from "./Partner1cIcons";

type Props = {
  notice: PartnerCatalogLoadNotice;
  onRetry?: () => void;
  retrying?: boolean;
};

export function Partner1cCatalogDataNotice({ notice, onRetry, retrying }: Props) {
  const orgLine =
    notice.organizationId && notice.kind !== "demo"
      ? `Организация: ${notice.organizationId}`
      : null;

  if (notice.kind === "error") {
    return (
      <section className="panel stack" role="alert" data-testid="pc-catalog-error">
        <h2>{notice.title}</h2>
        <p className="small">{notice.detail}</p>
        {orgLine ? <p className="small muted">{orgLine}</p> : null}
        {onRetry ? (
          <button
            type="button"
            className="btn primary"
            data-testid="pc-catalog-retry"
            disabled={retrying}
            onClick={onRetry}
          >
            {retrying ? "Повторяем…" : "Повторить"}
          </button>
        ) : null}
      </section>
    );
  }

  if (notice.kind === "empty") {
    return (
      <p className="notice" role="status" data-testid="pc-catalog-empty">
        <PcIconInfo />
        <span>
          <strong>{notice.title}.</strong> {notice.detail}
          {orgLine ? ` ${orgLine}.` : null}
        </span>
      </p>
    );
  }

  return (
    <p className="notice pc-demo" data-testid="pc-catalog-demo-notice">
      <PcIconInfo />
      <span>
        <strong>{notice.title}.</strong> {notice.detail}
        {orgLine ? ` ${orgLine}.` : null}
      </span>
    </p>
  );
}