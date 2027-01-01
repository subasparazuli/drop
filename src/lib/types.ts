export type CountryCode = 'AU' | 'US';

export type CategoryKey = 'all' | 'pre' | 'protein' | 'creatine' | 'burner' | 'vitamins';

export interface ProductPhoto {
  src: string;
  store: string;
}

export interface HomeSizePreview {
  label: string;
  plus: boolean;
  stores: number;
  total: number;
}

export interface HomeProduct {
  brand: string;
  caps: boolean;
  from: number;
  name: string;
  photo: ProductPhoto | null;
  pick: number;
  q: string;
  short: string;
  sizes: HomeSizePreview[];
  sort: Exclude<CategoryKey, 'all'> | null;
  stores: number;
}

export interface PriceDrop {
  before: number;
  day: number;
  name: string;
  price: number;
  store: string;
  url: string;
}

export interface HomeResponse {
  stores: number;
  products: number;
  at: number;
  popular: HomeProduct[];
  drops: PriceDrop[];
}

export interface StoreOffer {
  store: string;
  host: string;
  url: string;
  title: string;
  price: number;
  was: number | null;
  ship: number | null;
  total: number;
  live: boolean;
  flavours: string[];
  at: number;
  past: [number, number][];
  best: string;
  guessed: boolean;
}

export interface SizeGroup {
  key: string;
  label: string;
  also: string;
  serves: number | null;
  offers: StoreOffer[];
}

export interface ProductSummary {
  brand: string;
  caps: boolean;
  from: number;
  name: string;
  photo: ProductPhoto | null;
  q: string;
  short: string;
  sort: Exclude<CategoryKey, 'all'> | null;
  stores: number;
}

export interface MineComparison {
  price: number | null;
  store: string;
  total: number | null;
  url: string;
}

export interface SearchResultResponse {
  kind: 'result';
  name: string;
  label: {
    brand: string;
    caps: boolean;
    photo: ProductPhoto | null;
    short: string;
    sort: Exclude<CategoryKey, 'all'> | null;
  };
  pick: number;
  asked: string;
  missing: string;
  mine: MineComparison | null;
  stores: number;
  at: number;
  sizes: SizeGroup[];
  similar: ProductSummary[];
}

export interface SearchChooseResponse {
  kind: 'choose';
  message: string;
  choices: ProductSummary[];
}

export interface SearchErrorResponse {
  kind: 'error';
  message: string;
}

export type SearchResponse =
  | SearchResultResponse
  | SearchChooseResponse
  | SearchErrorResponse;

export interface DiscountCode {
  code: string;
  host: string;
  pct: number | null;
  off: number | null;
  min: number | null;
  who: string;
  note: string;
  from: string;
  at: number;
  yes: number;
  no: number;
}

export interface VoteCodePayload {
  action: 'vote';
  host: string;
  code: string;
  worked: boolean;
}

export interface SubmitCodePayload {
  host: string;
  code: string;
  amount: string;
  kind: 'pct' | 'off';
  who: string;
  min: string;
}

export interface WatchlistItem {
  q: string;
  name: string;
  brand: string;
  short: string;
  photo: ProductPhoto | null;
  sort: Exclude<CategoryKey, 'all'> | null;
  cc: CountryCode;
  savedLowestPrice: number;
  latestLowestPrice: number;
  savedAt: number;
  lastCheckedAt: number;
  stores: number;
}

export interface ScanHistoryItem {
  barcode: string;
  resolvedQuery: string;
  productTitle: string;
  brand: string;
  scannedAt: number;
}

export interface BarcodeLookupResult {
  barcode: string;
  found: boolean;
  brand: string;
  title: string;
  suggestedQuery: string;
  source: 'openfoodfacts' | 'upcitemdb' | 'none';
}
