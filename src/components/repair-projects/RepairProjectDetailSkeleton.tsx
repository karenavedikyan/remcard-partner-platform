export function RepairProjectDetailSkeleton() {
  return (
    <div className="stack rt-detail-skeleton" aria-busy="true" data-testid="rt-detail-skeleton">
      <div className="panel rt-head rt-hero rt-skeleton-hero">
        <div className="rt-skeleton-block rt-skeleton-title" />
        <div className="rt-skeleton-block rt-skeleton-line" />
        <div className="rt-skeleton-block rt-skeleton-bar" />
      </div>
      <div className="panel rt-now rt-skeleton-block" style={{ minHeight: 160 }} />
    </div>
  );
}