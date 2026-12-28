import type { OfferPayload } from '@/lib/doorCalculator/types';

export type DoorOfferOpening = OfferPayload['per'][number];

export function DoorOfferOpenings({ openings }: { openings: DoorOfferOpening[] }) {
  return (
    <>
      <table className="openings-table">
        <thead>
          <tr>
            <th>№</th>
            <th>Проём</th>
            <th>Размер, мм</th>
            <th>Состав</th>
          </tr>
        </thead>
        <tbody>
          {openings.map((p) => (
            <tr key={p.n}>
              <td>{p.n}</td>
              <td>
                <b>{p.room || 'Проём'}</b>
                <br />
                {p.type}
              </td>
              <td>{p.size}</td>
              <td>{p.lines.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="openings-cards" aria-label="Проёмы">
        {openings.map((p) => (
          <article key={p.n} className="opening-card">
            <header className="opening-card__head">
              <span className="opening-card__num">№ {p.n}</span>
              <div className="opening-card__title">
                <b>{p.room || 'Проём'}</b>
                <span>{p.type}</span>
              </div>
            </header>
            <dl className="opening-card__rows">
              <div>
                <dt>Размер, мм</dt>
                <dd>{p.size}</dd>
              </div>
              <div>
                <dt>Состав</dt>
                <dd>{p.lines.join(', ')}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </>
  );
}