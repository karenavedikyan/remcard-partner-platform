export type TrimKitItemKind = "box" | "nal" | "d100" | "d150" | "d200";

export type TrimKitStatus = "auto" | "confirmed" | "check";

export type TrimKitSource = "1c" | "file" | "manual";

export type TrimKitWireItem = {
  kind: TrimKitItemKind;
  name: string;
};

export type TrimKitWire = {
  id: string;
  title: string;
  path: string[];
  source: TrimKitSource;
  items: TrimKitWireItem[];
  doorKeys: string[];
  suggestedDoorKeys: string[];
  status: TrimKitStatus;
  why: string;
};

export type TrimCatalogDoorWire = {
  key: string;
  name: string;
  color: string;
};

export type TrimKitOnecItemWire = {
  name: string;
  price: number;
};

export type TrimKitOnecDoorWire = {
  key: string;
  name: string;
  color: string;
  items: TrimKitOnecItemWire[];
};

export type TrimKitsOnecWire = {
  doorsTotal: number;
  doorsWithKit: number;
  doors: TrimKitOnecDoorWire[];
};

export type TrimKitsWireResponse = {
  kits: TrimKitWire[];
  doors: TrimCatalogDoorWire[];
  oneC?: TrimKitsOnecWire;
};

export type TrimKitSaveBody = {
  doorKeys: string[];
};

export type TrimKitSaveResponse = {
  ok: boolean;
};