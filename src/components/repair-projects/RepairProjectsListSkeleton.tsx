export function RepairProjectsListSkeleton() {
  return (
    <div
      className="rt-list rt-list--rows rt-list-skeleton"
      aria-busy="true"
      role="status"
      data-testid="rt-list-skeleton"
    >
      <span className="sr-only">Загрузка проектов</span>
      {[0, 1, 2].map((key) => (
        <div key={key} className="rt-card rt-rr rt-skeleton-row" aria-hidden="true">
          <div className="rt-skeleton-block rt-skeleton-title" />
          <div className="rt-skeleton-block rt-skeleton-line" />
          <div className="rt-skeleton-block rt-skeleton-bar" />
          <div className="rt-skeleton-block rt-skeleton-pill" />
        </div>
      ))}
    </div>
  );
}
