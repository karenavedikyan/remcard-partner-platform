import type {
  DoorQuotesProbe,
  OrganizationDoorQuotesListResponse,
} from "@/lib/organization-door-quotes/types";

type LkPageMemory = {
  probe: DoorQuotesProbe | undefined;
  mine: OrganizationDoorQuotesListResponse | undefined;
};

const lkPageMemory: LkPageMemory = {
  probe: undefined,
  mine: undefined,
};

export function rememberDoorQuotesProbe(probe: DoorQuotesProbe): void {
  lkPageMemory.probe = probe;
}

export function rememberDoorQuotesMineList(data: OrganizationDoorQuotesListResponse): void {
  lkPageMemory.mine = data;
}

export function readDoorQuotesLkPageMemory(): Readonly<LkPageMemory> {
  return lkPageMemory;
}

export type DoorQuotesLkDeskBootstrap =
  | { status: "loading" }
  | { status: "no-tabs"; probe: DoorQuotesProbe }
  | { status: "tabs"; journalCount: number };

/** Whether the LK door calculator may paint step 1 with final tab chrome. */
export function doorQuotesLkDeskBootstrap(): DoorQuotesLkDeskBootstrap {
  const { probe, mine } = lkPageMemory;
  if (probe === undefined) return { status: "loading" };
  if (probe !== "allowed") return { status: "no-tabs", probe };
  if (mine === undefined) return { status: "loading" };
  return { status: "tabs", journalCount: mine.items.length };
}

export function initialLkQuotesVisibleFromMemory(): boolean {
  return lkPageMemory.probe === "allowed";
}

/** @internal vitest */
export function resetDoorQuotesLkPageMemoryForTests(): void {
  lkPageMemory.probe = undefined;
  lkPageMemory.mine = undefined;
}