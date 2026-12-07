type Props = {
  percent: number;
};

export function RtProgressBar({ percent }: Props) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="rt-bar" role="img" aria-label={`Готово ${p}%`}>
      <span style={{ width: `${p}%` }} />
    </div>
  );
}