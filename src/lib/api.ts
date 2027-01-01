import { cleanBarcodeProductQuery } from './format';
import type {
  BarcodeLookupResult,
  CountryCode,
  DiscountCode,
  HomeResponse,
  SearchResponse,
  SubmitCodePayload,
  VoteCodePayload,
} from './types';

export const DROP_BASE_URL = 'https://www.shopdrop.online';

const REQUEST_TIMEOUT_MS = 15_000;

async function fetchWithTimeout(
  url: string,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHome(cc: CountryCode): Promise<HomeResponse> {
  const res = await fetchWithTimeout(
    `${DROP_BASE_URL}/api/search?home=1&cc=${encodeURIComponent(cc)}`
  );
  if (!res.ok) {
    throw new Error(`Could not load Drop prices (${res.status}).`);
  }
  return (await res.json()) as HomeResponse;
}

export async function searchDrop(
  query: string,
  cc: CountryCode
): Promise<SearchResponse> {
  const trimmed = query.trim();
  const res = await fetchWithTimeout(
    `${DROP_BASE_URL}/api/search?q=${encodeURIComponent(trimmed)}&cc=${encodeURIComponent(cc)}`
  );
  if (!res.ok) {
    throw new Error(`Search failed (${res.status}).`);
  }
  return (await res.json()) as SearchResponse;
}

export async function fetchCodes(): Promise<DiscountCode[]> {
  const res = await fetchWithTimeout(`${DROP_BASE_URL}/api/codes`);
  if (!res.ok) {
    throw new Error(`Could not load discount codes (${res.status}).`);
  }
  return (await res.json()) as DiscountCode[];
}

export async function voteCode(payload: VoteCodePayload): Promise<{ message?: string }> {
  const res = await fetchWithTimeout(`${DROP_BASE_URL}/api/codes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Vote failed (${res.status}).`);
  }
  return data;
}

export async function submitCode(payload: SubmitCodePayload): Promise<{ message?: string }> {
  const res = await fetchWithTimeout(`${DROP_BASE_URL}/api/codes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Could not add code (${res.status}).`);
  }
  return data;
}

export async function lookupBarcode(barcode: string): Promise<BarcodeLookupResult> {
  const cleanCode = barcode.replace(/\s+/g, '').trim();
  if (!cleanCode) {
    return {
      barcode: cleanCode,
      found: false,
      brand: '',
      title: '',
      suggestedQuery: '',
      source: 'none',
    };
  }

  // 1. Try Open Food Facts (great coverage for protein powders, creatine, bars, vitamins)
  try {
    const offRes = await fetchWithTimeout(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cleanCode)}.json?fields=product_name,product_name_en,brands,generic_name`
    );
    if (offRes.ok) {
      const offJson = (await offRes.json()) as {
        status?: number;
        product?: {
          product_name?: string;
          product_name_en?: string;
          brands?: string;
        };
      };
      const title =
        offJson.product?.product_name_en ||
        offJson.product?.product_name ||
        '';
      const brand = offJson.product?.brands || '';
      if (offJson.status === 1 && (title || brand)) {
        return {
          barcode: cleanCode,
          found: true,
          brand: brand.split(',')[0]?.trim() ?? '',
          title: title.trim(),
          suggestedQuery: cleanBarcodeProductQuery(brand, title),
          source: 'openfoodfacts',
        };
      }
    }
  } catch {
    // Fall through to secondary UPC lookup
  }

  // 2. Fallback to UPCitemdb public trial endpoint
  try {
    const upcRes = await fetchWithTimeout(
      `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(cleanCode)}`
    );
    if (upcRes.ok) {
      const upcJson = (await upcRes.json()) as {
        items?: { title?: string; brand?: string }[];
      };
      const first = upcJson.items?.[0];
      if (first?.title || first?.brand) {
        const brand = first.brand?.trim() ?? '';
        const title = first.title?.trim() ?? '';
        return {
          barcode: cleanCode,
          found: true,
          brand,
          title,
          suggestedQuery: cleanBarcodeProductQuery(brand, title),
          source: 'upcitemdb',
        };
      }
    }
  } catch {
    // Return not found
  }

  return {
    barcode: cleanCode,
    found: false,
    brand: '',
    title: '',
    suggestedQuery: '',
    source: 'none',
  };
}
