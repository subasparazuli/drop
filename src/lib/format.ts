import type { CategoryKey, CountryCode, HomeProduct, MineComparison, StoreOffer } from './types';

export const CATEGORY_OPTIONS: { key: CategoryKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pre', label: 'Pre-workout' },
  { key: 'protein', label: 'Protein' },
  { key: 'creatine', label: 'Creatine' },
  { key: 'burner', label: 'Fat burners' },
  { key: 'vitamins', label: 'Vitamins' },
];

export const CATEGORY_LABELS: Record<Exclude<CategoryKey, 'all'>, string> = {
  pre: 'Pre-workout',
  protein: 'Protein',
  creatine: 'Creatine',
  burner: 'Fat burners',
  vitamins: 'Vitamins',
};

export const COUNTRY_META: Record<
  CountryCode,
  { name: string; label: string; currencySymbol: string; serveUnit: string; defaultStores: number }
> = {
  AU: {
    name: 'Australia',
    label: 'Australia',
    currencySymbol: 'A$',
    serveUnit: 'serve',
    defaultStores: 19,
  },
  US: {
    name: 'United States',
    label: 'the United States',
    currencySymbol: '$',
    serveUnit: 'serving',
    defaultStores: 33,
  },
};

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMoney(amount: number, cc: CountryCode): string {
  const symbol = COUNTRY_META[cc].currencySymbol;
  return `${symbol}${amount.toFixed(2)}`;
}

export function formatTotal(total: number, ship: number | null, cc: CountryCode): string {
  return `${formatMoney(total, cc)}${ship == null ? '+' : ''}`;
}

export function formatPerServe(
  total: number,
  serves: number | null,
  cc: CountryCode
): string | null {
  if (!serves || serves <= 0) return null;
  const per = total / serves;
  return `${formatMoney(per, cc)} / ${COUNTRY_META[cc].serveUnit}`;
}

export function formatEpochMsDate(ms: number, cc: CountryCode): string {
  const date = new Date(ms);
  const day = date.getUTCDate();
  const month = MONTHS_SHORT[date.getUTCMonth()];
  return cc === 'US' ? `${month} ${day}` : `${day} ${month}`;
}

export function formatEpochDayDate(epochDay: number, cc: CountryCode): string {
  return formatEpochMsDate(epochDay * 86_400_000, cc);
}

export function summarizePriceHistory(
  past: [number, number][],
  currentPrice: number,
  cc: CountryCode
): { latestChangeText: string | null; lowestSeenText: string | null; isDrop: boolean } {
  if (!past || past.length === 0) {
    return { latestChangeText: null, lowestSeenText: null, isDrop: false };
  }

  const lastEntry = past[past.length - 1];
  const prevPrice = lastEntry[1];
  const prevDate = formatEpochDayDate(lastEntry[0], cc);
  const lowestSeen = Math.min(currentPrice, ...past.map((entry) => entry[1]));

  let latestChangeText: string | null = null;
  let isDrop = false;

  if (Math.abs(currentPrice - prevPrice) > 0.01) {
    if (currentPrice < prevPrice) {
      latestChangeText = `Dropped from ${formatMoney(prevPrice, cc)} after ${prevDate}`;
      isDrop = true;
    } else {
      latestChangeText = `Went up from ${formatMoney(prevPrice, cc)} after ${prevDate}`;
    }
  }

  const lowestSeenText =
    lowestSeen < currentPrice - 0.01
      ? `Lowest seen ${formatMoney(lowestSeen, cc)}`
      : null;

  return { latestChangeText, lowestSeenText, isDrop };
}

export function computeMineSavings(
  mine: MineComparison | null,
  cheapest: StoreOffer | undefined,
  cc: CountryCode
): { text: string; tone: 'ok' | 'neutral' } | null {
  if (!mine) return null;
  if (mine.price == null) {
    return {
      text: `Drop cannot read prices from ${mine.store}, so compare this with the price on your page.`,
      tone: 'neutral',
    };
  }
  if (!cheapest) return null;

  const savings =
    mine.total != null && cheapest.ship != null
      ? mine.total - cheapest.total
      : mine.price - cheapest.price;

  if (savings > 0.01) {
    return {
      text: `That is ${formatMoney(savings, cc)} less than your link at ${mine.store}.`,
      tone: 'ok',
    };
  }
  return {
    text: 'Your link is already the lowest price.',
    tone: 'ok',
  };
}

export function filterHomeMatches(
  popular: HomeProduct[],
  query: string,
  limit = 5
): HomeProduct[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed || looksLikeUrl(trimmed)) return [];
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  return popular
    .filter((item) => {
      const category = item.sort ? CATEGORY_LABELS[item.sort] : '';
      const haystack = `${item.name} ${item.brand} ${category}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    })
    .slice(0, limit);
}

export function filterByCategory(
  popular: HomeProduct[],
  category: CategoryKey,
  limit = 10
): HomeProduct[] {
  const filtered =
    category === 'all'
      ? popular
      : popular.filter((item) => item.sort === category);
  return filtered.slice(0, limit);
}

export function extractUrlFromText(input: string): string | null {
  const match = input.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
  if (!match) return null;
  return match[0].replace(/[),.!?;:]+$/, '');
}

export function looksLikeUrl(input: string): boolean {
  return /^https?:\/\//i.test(input.trim()) || /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(input.trim());
}

export function parseIncomingDeepLink(url: string): {
  q?: string;
  cc?: CountryCode;
  view?: 'popular' | 'home' | 'watchlist' | 'scan';
} | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Plain shared store URL (e.g. from Android ACTION_SEND share sheet)
  const extracted = extractUrlFromText(trimmed);
  if (
    extracted &&
    !extracted.includes('shopdrop.online') &&
    !extracted.startsWith('drop://')
  ) {
    return { q: extracted };
  }

  try {
    const normalized = trimmed.startsWith('drop://')
      ? trimmed.replace('drop://', 'https://drop.local/')
      : trimmed;
    const parsed = new URL(normalized);
    const params = parsed.searchParams;
    const rawCc = params.get('cc')?.toUpperCase();
    const cc: CountryCode | undefined =
      rawCc === 'AU' || rawCc === 'US' ? rawCc : undefined;
    const q = params.get('q') || params.get('url') || undefined;
    const viewParam = params.get('view');

    if (q) {
      return { q, cc };
    }
    if (viewParam === 'popular' || parsed.pathname.includes('popular')) {
      return { view: 'popular', cc };
    }
    if (parsed.pathname.includes('watchlist')) {
      return { view: 'watchlist', cc };
    }
    if (parsed.pathname.includes('scan')) {
      return { view: 'scan', cc };
    }
    if (cc) {
      return { view: 'home', cc };
    }
  } catch {
    if (extracted) {
      return { q: extracted };
    }
  }

  return null;
}

export function cleanBarcodeProductQuery(brand: string, title: string): string {
  const cleanBrand = brand.split(',')[0]?.trim() ?? '';
  let cleanTitle = title
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:kg|g|mg|lb|lbs|oz|ml|l|caps|capsules|tablets|tabs|serves|servings)\b/gi, ' ')
    .replace(/[-|–]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanBrand && !cleanTitle.toLowerCase().includes(cleanBrand.toLowerCase())) {
    cleanTitle = `${cleanBrand} ${cleanTitle}`.trim();
  }

  // Keep top ~6 words so Drop's query matcher has crisp signal without flavour noise
  const words = cleanTitle.split(' ').filter(Boolean);
  return words.slice(0, 6).join(' ');
}
