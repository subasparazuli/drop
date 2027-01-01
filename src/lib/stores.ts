import type { CountryCode, DiscountCode, StoreOffer } from './types';

export interface StoreDirectoryEntry {
  host: string;
  name: string;
  cc: CountryCode;
}

export const KNOWN_STORES: StoreDirectoryEntry[] = [
  { host: 'www.mrvitamins.com.au', name: 'Mr Vitamins', cc: 'AU' },
  { host: 'supps247.com.au', name: 'Supps247', cc: 'AU' },
  { host: 'www.supplementmart.com.au', name: 'Supplement Mart', cc: 'AU' },
  { host: 'www.australiansportsnutrition.com.au', name: 'Australian Sports Nutrition', cc: 'AU' },
  { host: 'www.nutritionwarehouse.com.au', name: 'Nutrition Warehouse', cc: 'AU' },
  { host: 'www.eliteSupps.com.au'.toLowerCase(), name: 'Elite Supps', cc: 'AU' },
  { host: 'www.megahealth.com.au', name: 'Mega Health', cc: 'AU' },
  { host: 'www.chemistwarehouse.com.au', name: 'Chemist Warehouse', cc: 'AU' },
  { host: 'www.aminoz.com.au', name: 'Amino Z', cc: 'AU' },
  { host: 'www.fatburnersonly.com.au', name: 'Fat Burners Only', cc: 'AU' },
  { host: 'www.bulknutrients.com.au', name: 'Bulk Nutrients', cc: 'AU' },
  { host: 'www.iherb.com', name: 'iHerb', cc: 'US' },
  { host: 'www.bodybuilding.com', name: 'Bodybuilding.com', cc: 'US' },
  { host: 'www.gnc.com', name: 'GNC', cc: 'US' },
  { host: 'www.vitaminshoppe.com', name: 'The Vitamin Shoppe', cc: 'US' },
  { host: 'www.nutricost.com', name: 'Nutricost', cc: 'US' },
  { host: 'www.campusprotein.com', name: 'Campus Protein', cc: 'US' },
  { host: 'www.muscleandstrength.com', name: 'Muscle & Strength', cc: 'US' },
];

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/^www\./, '');
}

export function formatStoreNameFromHost(host: string): string {
  const normalized = normalizeHost(host);
  const found = KNOWN_STORES.find((store) => normalizeHost(store.host) === normalized);
  if (found) return found.name;

  const base = normalized.split('.')[0] ?? normalized;
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export interface CodeEvaluation {
  applicable: boolean;
  discountAmount: number;
  discountedItemPrice: number;
  discountedTotal: number;
  reason?: string;
}

export function evaluateCodeForOffer(
  code: DiscountCode,
  offer: Pick<StoreOffer, 'price' | 'ship' | 'total'>
): CodeEvaluation {
  if (code.min != null && offer.price < code.min) {
    return {
      applicable: false,
      discountAmount: 0,
      discountedItemPrice: offer.price,
      discountedTotal: offer.total,
      reason: `Requires minimum spend of ${code.min.toFixed(2)}`,
    };
  }

  let discount = 0;
  if (code.pct != null && code.pct > 0) {
    discount = (offer.price * code.pct) / 100;
  } else if (code.off != null && code.off > 0) {
    discount = code.off;
  }

  const clampedDiscount = Math.min(offer.price, Math.max(0, discount));
  const discountedItemPrice = Math.max(0, offer.price - clampedDiscount);
  const shipping = offer.ship ?? 0;
  const discountedTotal = discountedItemPrice + shipping;

  return {
    applicable: clampedDiscount > 0,
    discountAmount: clampedDiscount,
    discountedItemPrice,
    discountedTotal,
  };
}

export function getBestCodeForOffer(
  codes: DiscountCode[],
  offer: Pick<StoreOffer, 'host' | 'price' | 'ship' | 'total'>
): { code: DiscountCode; evaluation: CodeEvaluation } | null {
  const offerHost = normalizeHost(offer.host);
  const matching = codes.filter((c) => normalizeHost(c.host) === offerHost);
  if (matching.length === 0) return null;

  let best: { code: DiscountCode; evaluation: CodeEvaluation } | null = null;
  for (const code of matching) {
    const evaluation = evaluateCodeForOffer(code, offer);
    if (!evaluation.applicable) continue;
    if (!best || evaluation.discountAmount > best.evaluation.discountAmount) {
      best = { code, evaluation };
    }
  }
  return best;
}

export function describeDiscountCode(code: DiscountCode, currencySymbol: string): string {
  if (code.pct != null) {
    return `${code.pct}% off`;
  }
  if (code.off != null) {
    return `${currencySymbol}${code.off.toFixed(2)} off`;
  }
  return 'Discount';
}
