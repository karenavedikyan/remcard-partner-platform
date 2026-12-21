export type CabinetVariantId = "c1" | "c2" | "c3" | "c4" | "c5" | "m3" | "k2" | "k3";

export type CabinetVariantRole = "specialist" | "store" | "company";

/** Icon id and visible label for the home-screen primary action (prototype `main`). */
export type CabinetVariantMainAction = readonly [icon: string, label: string];

export type CabinetVariant = {
  id: CabinetVariantId;
  code: string;
  page: number;
  role: CabinetVariantRole;
  format: string;
  list: string;
  section: string;
  sectionIcon: string;
  main: CabinetVariantMainAction;
  path: readonly string[];
  nav: readonly string[];
  pins: readonly string[];
  more: readonly string[];
  sectionKey?: string;
  week?: boolean;
  visit?: readonly number[];
  go?: readonly number[];
  item?: readonly [string, string, string];
  todo?: readonly string[];
  wait?: Readonly<Record<number, string>>;
  done?: readonly string[];
  mainNav?: string;
  navMore?: string;
  muted?: string;
  drawnFor?: string;
};

/** Input for automatic variant resolution (not wired to UI in О2-1). */
export type CabinetVariantProfile = {
  partnerType: string | null;
  /** Specialization ids in profile order (first match wins). */
  specializations: readonly string[];
};