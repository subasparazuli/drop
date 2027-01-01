import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CountryCode,
  HomeResponse,
  ScanHistoryItem,
  WatchlistItem,
} from './types';

const KEYS = {
  country: 'drop:country:v1',
  watchlist: 'drop:watchlist:v1',
  recentSearches: 'drop:recentSearches:v1',
  scanHistory: 'drop:scanHistory:v1',
  votedCodes: 'drop:votedCodes:v1',
  homeCachePrefix: 'drop:homeCache:v1:',
} as const;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors in restricted environments
  }
}

export async function loadCountry(): Promise<CountryCode> {
  const saved = await AsyncStorage.getItem(KEYS.country).catch(() => null);
  return saved === 'US' ? 'US' : 'AU';
}

export async function saveCountry(cc: CountryCode): Promise<void> {
  await AsyncStorage.setItem(KEYS.country, cc).catch(() => undefined);
}

export async function loadWatchlist(): Promise<WatchlistItem[]> {
  return readJson<WatchlistItem[]>(KEYS.watchlist, []);
}

export async function saveWatchlist(items: WatchlistItem[]): Promise<void> {
  await writeJson(KEYS.watchlist, items);
}

export async function loadRecentSearches(): Promise<string[]> {
  return readJson<string[]>(KEYS.recentSearches, []);
}

export async function saveRecentSearches(items: string[]): Promise<void> {
  await writeJson(KEYS.recentSearches, items.slice(0, 12));
}

export async function loadScanHistory(): Promise<ScanHistoryItem[]> {
  return readJson<ScanHistoryItem[]>(KEYS.scanHistory, []);
}

export async function saveScanHistory(items: ScanHistoryItem[]): Promise<void> {
  await writeJson(KEYS.scanHistory, items.slice(0, 20));
}

export async function loadVotedCodes(): Promise<Record<string, 'yes' | 'no'>> {
  return readJson<Record<string, 'yes' | 'no'>>(KEYS.votedCodes, {});
}

export async function saveVotedCodes(
  votes: Record<string, 'yes' | 'no'>
): Promise<void> {
  await writeJson(KEYS.votedCodes, votes);
}

export async function loadHomeCache(cc: CountryCode): Promise<HomeResponse | null> {
  return readJson<HomeResponse | null>(`${KEYS.homeCachePrefix}${cc}`, null);
}

export async function saveHomeCache(
  cc: CountryCode,
  data: HomeResponse
): Promise<void> {
  await writeJson(`${KEYS.homeCachePrefix}${cc}`, data);
}
