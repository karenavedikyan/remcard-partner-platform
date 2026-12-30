import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";

export type DoorOpeningType = 'inter' | 'entry' | 'arch';

export type DoorCalcMode = 'doors_and_install' | 'doors_only' | 'install_only';

export type DoorInterKind = 'swing' | 'double' | 'sliding' | 'hidden';

export type DoorInstallOpening = 'normal' | 'reverse';

export type DoorHiddenSwing = 'toward' | 'away';

export type DoorFloorType = 'finish' | 'screed';

export type DoorInstallWork = 'demount_old' | 'widen' | 'narrow' | 'trim_blade';

export type DoorCatalogSection = 'inter' | 'entry';

export type BladeGridRow = { w: number; from: number; to?: number };

export type DoorCatalogModel = {
  id: string;
  /** Ключ двери для привязки комплекта погонажа */
  doorKey?: string;
  name: string;
  maker: string;
  color?: string;
  colors?: string[];
  /** Покрытие двери (из каталога), может быть пустым */
  coat?: string;
  /** Тип погонажа двери (из каталога) */
  trimType?: string;
  photoUrl?: string | null;
  price: number;
  /** Закупочная цена модели (только кабинет владельца, из каталога). */
  purchasePrice?: number | null;
  blades: BladeGridRow[] | null;
  /** Высота полотна / двери по каталогу, мм */
  leafHeightMm?: number | null;
  dobors?: number[];
  section?: DoorCatalogSection;
  manual?: boolean;
};

export type DoorOpening = {
  id: number;
  room: string;
  type: DoorOpeningType;
  w: string;
  h: string;
  depth: string;
  side: 'left' | 'right';
  nalF: boolean;
  nalB: boolean;
  dobor: boolean | null;
  zav: boolean;
  hinge: boolean;
  handle: boolean;
  lock: boolean;
  sill: boolean;
  blade: string;
  note: string;
  interKind: DoorInterKind;
  installOpening: DoorInstallOpening;
  hiddenSwing: DoorHiddenSwing;
  leftLeafMm: string;
  rightLeafMm: string;
  mainLeaf: 'left' | 'right';
  withQuarter: boolean;
  floorType: DoorFloorType;
  installWorks: DoorInstallWork[];
};

export type PriceKey =
  | 'blade'
  | 'entry'
  | 'box'
  | 'd100'
  | 'd150'
  | 'd200'
  | 'planka'
  | 'nal'
  | 'sill'
  | 'hinge'
  | 'handle'
  | 'lock'
  | 'zav'
  | 'coupe';

export type DoorPrices = Partial<Record<PriceKey, number | '' | null>>;

export type CalcRow = {
  k: string;
  name: string;
  q: number;
  pk: PriceKey | 'blade';
  /** false — строка в спецификации и PDF без цены (полотно без модели по проёму). */
  billable?: boolean;
  /** Заголовок строки спецификации (как r.t в прототипе). */
  specTitle?: string;
  /** Подзаголовок перед количеством (как r.s в прототипе). */
  specSub?: string;
};

export type DobInfo = {
  size: number;
  sets: number;
  planks: number;
  shared?: boolean;
  mate?: number;
  split?: boolean;
};

export type OpeningCalcInfo = {
  i: number;
  o: DoorOpening;
  lines: string[];
  R?: number;
  dob?: DobInfo;
};

export type CalcResult = {
  per: OpeningCalcInfo[];
  rows: CalcRow[];
};

export type Totals = {
  sum: number;
  none: number;
  dp: number;
  dsc: number;
  total: number;
};

export type DoorAccessoryPicks = Partial<Record<Exclude<PriceKey, 'blade'>, string>>;

export type { DoorGroupPick, DoorMainPicks, DoorGroupKey } from './door-main-picks';

export type ModelVariantSnapshot = {
  modelId: string | null;
  manual: { on: boolean; name: string; maker: string };
  main?: import('./door-main-picks').DoorMainPicks | null;
  openingPicks?: import('./door-opening-models').DoorOpeningPicks | null;
  prices: DoorPrices;
  pricesFor: string | null;
  accessoryPicks: DoorAccessoryPicks;
  bl: Record<number, string>;
  catalogColor?: string | null;
};

export type OfferGoodsBlock = {
  sum: number;
  total: number;
  none: number;
  disc: number;
  discAmount: number;
};

export type OfferServiceRow = {
  name: string;
  qty: number;
  unit: string;
  /** Текст колонки «Кол-во» в предложении */
  qtyLabel: string;
  price: number | null;
  sum: number | null;
  kind?: 'height_surcharge' | 'custom' | 'rate';
};

export type OfferServicesBlock = {
  rows: OfferServiceRow[];
  sum: number;
  total: number;
  none: number;
  adjMode: 'discount' | 'surcharge';
  adjPct: number;
  adjShowSeparate: boolean;
  adjAmount: number;
};

export type OfferPurchaseLine = {
  k: string;
  name: string;
  qty: number;
  unit: string;
};

export type OfferPayload = {
  obj: { client: string; phone: string; address: string };
  model: { name: string; maker: string };
  disc: number;
  per: Array<{
    n: number;
    room: string;
    type: string;
    size: string;
    lines: string[];
  }>;
  rows: Array<[string, number, number | null]>;
  installOnly?: boolean;
  goods?: OfferGoodsBlock;
  services?: OfferServicesBlock;
  grandTotal?: number;
  grandNone?: number;
  executor?: { company: string; phone: string };
  /** Документ «Заявка продавцу» или «Задание монтажникам» в том же листе предложения. */
  doc?: "seller_request" | "crew_task";
  seller?: string;
  crewTaskExecutor?: string;
  crewTaskMeta?: string;
  crewTaskTitle?: string;
  hideMe?: boolean;
  quoteId?: string;
  showCustomerInDoc?: boolean;
  showPartnerInDoc?: boolean;
  purchaseLines?: OfferPurchaseLine[];
  /** Публичная ссылка на заявку для QR в документе «Заявка продавцу». */
  link?: string;
  /** Профиль организации в клиентском КП (публичная ссылка). */
  partner?: DoorOfferPartnerFields;
};

export type DoorModelSource = {
  listModels(): DoorCatalogModel[];
};