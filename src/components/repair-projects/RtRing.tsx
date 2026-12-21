type Props = {
  percent: number;
  ariaLabel: string;
  /** Компактное кольцо для карточек на главной. */
  compact?: boolean;
};

export function RtRing({ percent, ariaLabel, compact = false }: Props) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const c = 2 * Math.PI * 52;
  const dash = `${((c * p) / 100).toFixed(1)} ${c.toFixed(1)}`;
  return (
    <div
      className={compact ? "rt-ring rt-ring--sm" : "rt-ring"}
      role="img"
      aria-label={ariaLabel}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="rt-ring-bg" cx="60" cy="60" r="52" />
        {p ? <circle className="rt-ring-fg" cx="60" cy="60" r="52" strokeDasharray={dash} transform="rotate(-90 60 60)" /> : null}
      </svg>
      <span>
        <strong>
          {p}
          <i>%</i>
        </strong>
        <small>готово</small>
      </span>
    </div>
  );
}