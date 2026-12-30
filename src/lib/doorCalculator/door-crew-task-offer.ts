import type { DoorCrewLine } from '@/lib/doorCalculator/door-crew';
import { formatDoorCrewQty } from '@/lib/doorCalculator/door-crew';
import { encodeOfferPayload } from '@/lib/doorCalculator/offer';
import type { OfferPayload } from '@/lib/doorCalculator/types';

export type DoorCrewTaskOfferInput = {
  obj: { client: string; phone: string; address: string };
  model: { name: string; maker: string };
  crew: string;
  quoteId: string;
  works: DoorCrewLine[];
  rooms: string[];
  link?: string;
};

export function buildDoorCrewTaskOfferPayload(input: DoorCrewTaskOfferInput): OfferPayload {
  const priced = input.works.filter((w) => w.effectivePay != null);
  const serviceRows = priced.map((w) => {
    const price = Math.round(w.effectivePay!);
    const sum = Math.round(w.qty * price);
    return {
      name: w.name,
      qty: w.qty,
      unit: w.unit,
      qtyLabel: formatDoorCrewQty(w.qty, w.unit),
      price,
      sum,
    };
  });
  const total = serviceRows.reduce((acc, r) => acc + (r.sum ?? 0), 0);
  const crewWorks = priced.map((w) => ({
    name: w.name,
    qty: w.qty,
    unit: w.unit,
    price: Math.round(w.effectivePay!),
  }));
  return {
    obj: input.obj,
    model: input.model,
    disc: 0,
    per: [],
    rows: [],
    doc: 'crew_task',
    crew: input.crew.trim(),
    quoteId: input.quoteId.trim(),
    crewWorks,
    crewRooms: input.rooms,
    services: {
      rows: serviceRows,
      sum: total,
      total,
      none: 0,
      adjMode: 'discount',
      adjPct: 0,
      adjShowSeparate: false,
      adjAmount: 0,
    },
    grandTotal: total,
    ...(input.link?.trim() ? { link: input.link.trim() } : {}),
  };
}

export function doorCrewTaskOfferHref(input: DoorCrewTaskOfferInput): string {
  return `/doors-calculator/offer#${encodeOfferPayload(buildDoorCrewTaskOfferPayload(input))}`;
}