export type OrganizationCalcCrewTaskWorkLine = {
  k: string;
  name: string;
  qty: number;
  unit: string;
  price: number;
};

export type OrganizationCalcCrewTaskSaveBody = {
  quoteId: string;
  crew: string;
  works: OrganizationCalcCrewTaskWorkLine[];
  send?: boolean;
};

export type OrganizationCalcCrewTaskSaveResponse = {
  item: {
    id: string;
    token: string | null;
    crew: string;
  };
};