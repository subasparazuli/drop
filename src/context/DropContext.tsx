import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  fetchCodes,
  fetchHome,
  searchDrop,
  submitCode,
  voteCode,
} from '@/lib/api';
import {
  loadCountry,
  loadHomeCache,
  loadRecentSearches,
  loadScanHistory,
  loadVotedCodes,
  loadWatchlist,
  saveCountry,
  saveHomeCache,
  saveRecentSearches,
  saveScanHistory,
  saveVotedCodes,
  saveWatchlist,
} from '@/lib/storage';
import { KNOWN_STORES, normalizeHost } from '@/lib/stores';
import type {
  CountryCode,
  DiscountCode,
  HomeResponse,
  ScanHistoryItem,
  SubmitCodePayload,
  WatchlistItem,
} from '@/lib/types';

interface DropContextValue {
  country: CountryCode;
  setCountry: (cc: CountryCode) => void;
  homeData: HomeResponse | null;
  homeLoading: boolean;
  homeError: string | null;
  refreshAll: () => Promise<void>;
  codes: DiscountCode[];
  codesLoading: boolean;
  votedCodes: Record<string, 'yes' | 'no'>;
  handleVoteCode: (host: string, code: string, worked: boolean) => Promise<void>;
  handleSubmitCode: (payload: SubmitCodePayload) => Promise<string>;
  watchlist: WatchlistItem[];
  isSaved: (name: string, cc?: CountryCode) => boolean;
  toggleWatchlist: (item: Omit<WatchlistItem, 'savedAt' | 'lastCheckedAt' | 'latestLowestPrice'>) => void;
  removeWatchlistItem: (name: string, cc: CountryCode) => void;
  refreshWatchlistPrices: () => Promise<number>;
  watchlistRefreshing: boolean;
  recentSearches: string[];
  recordSearch: (query: string) => void;
  clearRecentSearches: () => void;
  scanHistory: ScanHistoryItem[];
  recordScan: (item: ScanHistoryItem) => void;
  observedHosts: string[];
  registerObservedHosts: (hosts: string[]) => void;
}

const DropContext = createContext<DropContextValue | null>(null);

export function makeVoteKey(host: string, code: string): string {
  return `${normalizeHost(host)}::${code.trim().toUpperCase()}`;
}

export function DropProvider({ children }: { children: React.ReactNode }) {
  const [country, setCountryState] = useState<CountryCode>('AU');
  const [homeByCountry, setHomeByCountry] = useState<Partial<Record<CountryCode, HomeResponse>>>({});
  const [homeLoading, setHomeLoading] = useState<boolean>(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [codesLoading, setCodesLoading] = useState<boolean>(false);
  const [votedCodes, setVotedCodes] = useState<Record<string, 'yes' | 'no'>>({});

  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [watchlistRefreshing, setWatchlistRefreshing] = useState<boolean>(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([]);
  const [extraHosts, setExtraHosts] = useState<string[]>([]);

  const mountedRef = useRef(true);

  const loadCountryHome = useCallback(async (cc: CountryCode) => {
    setHomeLoading(true);
    setHomeError(null);

    const cached = await loadHomeCache(cc);
    if (cached && mountedRef.current) {
      setHomeByCountry((prev) => ({ ...prev, [cc]: cached }));
    }

    try {
      const fresh = await fetchHome(cc);
      if (!mountedRef.current) return;
      setHomeByCountry((prev) => ({ ...prev, [cc]: fresh }));
      await saveHomeCache(cc, fresh);
    } catch (err) {
      if (!mountedRef.current) return;
      const msg = err instanceof Error ? err.message : 'Unable to reach Drop.';
      setHomeError(msg);
    } finally {
      if (mountedRef.current) {
        setHomeLoading(false);
      }
    }
  }, []);

  const loadCodesList = useCallback(async () => {
    setCodesLoading(true);
    try {
      const list = await fetchCodes();
      if (mountedRef.current) {
        setCodes(list);
      }
    } catch {
      // Keep previously loaded codes if offline
    } finally {
      if (mountedRef.current) {
        setCodesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      const [savedCc, savedWatch, savedRecent, savedScans, savedVotes] =
        await Promise.all([
          loadCountry(),
          loadWatchlist(),
          loadRecentSearches(),
          loadScanHistory(),
          loadVotedCodes(),
        ]);

      if (!mountedRef.current) return;
      setCountryState(savedCc);
      setWatchlist(savedWatch);
      setRecentSearches(savedRecent);
      setScanHistory(savedScans);
      setVotedCodes(savedVotes);

      await Promise.all([loadCountryHome(savedCc), loadCodesList()]);
    })();

    return () => {
      mountedRef.current = false;
    };
  }, [loadCodesList, loadCountryHome]);

  const setCountry = useCallback(
    (cc: CountryCode) => {
      setCountryState(cc);
      void saveCountry(cc);
      void loadCountryHome(cc);
    },
    [loadCountryHome]
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([loadCountryHome(country), loadCodesList()]);
  }, [country, loadCodesList, loadCountryHome]);

  const handleVoteCode = useCallback(
    async (host: string, code: string, worked: boolean) => {
      const key = makeVoteKey(host, code);
      const nextVote: 'yes' | 'no' = worked ? 'yes' : 'no';

      await voteCode({ action: 'vote', host, code, worked });

      setVotedCodes((prev) => {
        const updated = { ...prev, [key]: nextVote };
        void saveVotedCodes(updated);
        return updated;
      });

      setCodes((prev) =>
        prev.map((item) => {
          if (
            normalizeHost(item.host) === normalizeHost(host) &&
            item.code.toUpperCase() === code.trim().toUpperCase()
          ) {
            return {
              ...item,
              yes: worked ? item.yes + 1 : item.yes,
              no: !worked ? item.no + 1 : item.no,
            };
          }
          return item;
        })
      );
    },
    []
  );

  const handleSubmitCode = useCallback(
    async (payload: SubmitCodePayload): Promise<string> => {
      const res = await submitCode(payload);
      await loadCodesList();
      return res.message || 'Code submitted. Thanks for sharing!';
    },
    [loadCodesList]
  );

  const isSaved = useCallback(
    (name: string, cc: CountryCode = country) =>
      watchlist.some(
        (item) =>
          item.cc === cc &&
          item.name.toLowerCase() === name.trim().toLowerCase()
      ),
    [country, watchlist]
  );

  const toggleWatchlist = useCallback(
    (
      item: Omit<
        WatchlistItem,
        'savedAt' | 'lastCheckedAt' | 'latestLowestPrice'
      >
    ) => {
      setWatchlist((prev) => {
        const exists = prev.some(
          (w) =>
            w.cc === item.cc &&
            w.name.toLowerCase() === item.name.toLowerCase()
        );
        const now = Date.now();
        const next = exists
          ? prev.filter(
              (w) =>
                !(
                  w.cc === item.cc &&
                  w.name.toLowerCase() === item.name.toLowerCase()
                )
            )
          : [
              {
                ...item,
                latestLowestPrice: item.savedLowestPrice,
                savedAt: now,
                lastCheckedAt: now,
              },
              ...prev,
            ];
        void saveWatchlist(next);
        return next;
      });
    },
    []
  );

  const removeWatchlistItem = useCallback((name: string, cc: CountryCode) => {
    setWatchlist((prev) => {
      const next = prev.filter(
        (w) =>
          !(w.cc === cc && w.name.toLowerCase() === name.toLowerCase())
      );
      void saveWatchlist(next);
      return next;
    });
  }, []);

  const refreshWatchlistPrices = useCallback(async (): Promise<number> => {
    if (watchlist.length === 0) return 0;
    setWatchlistRefreshing(true);
    let dropsFound = 0;

    try {
      const updated = await Promise.all(
        watchlist.map(async (item) => {
          try {
            const res = await searchDrop(item.q, item.cc);
            if (res.kind !== 'result') return item;
            const liveTotals = res.sizes
              .flatMap((size) => size.offers.filter((o) => o.live))
              .map((o) => o.total);
            if (liveTotals.length === 0) return item;
            const minPrice = Math.min(...liveTotals);
            if (minPrice < item.savedLowestPrice - 0.01) {
              dropsFound += 1;
            }
            return {
              ...item,
              latestLowestPrice: minPrice,
              lastCheckedAt: Date.now(),
              stores: res.sizes.reduce(
                (max, s) => Math.max(max, s.offers.filter((o) => o.live).length),
                item.stores
              ),
            };
          } catch {
            return item;
          }
        })
      );

      if (mountedRef.current) {
        setWatchlist(updated);
        void saveWatchlist(updated);
      }
      return dropsFound;
    } finally {
      if (mountedRef.current) {
        setWatchlistRefreshing(false);
      }
    }
  }, [watchlist]);

  const recordSearch = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const deduped = prev.filter(
        (item) => item.toLowerCase() !== trimmed.toLowerCase()
      );
      const next = [trimmed, ...deduped].slice(0, 12);
      void saveRecentSearches(next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    void saveRecentSearches([]);
  }, []);

  const recordScan = useCallback((item: ScanHistoryItem) => {
    setScanHistory((prev) => {
      const deduped = prev.filter((s) => s.barcode !== item.barcode);
      const next = [item, ...deduped].slice(0, 20);
      void saveScanHistory(next);
      return next;
    });
  }, []);

  const registerObservedHosts = useCallback((hosts: string[]) => {
    setExtraHosts((prev) => {
      const seen = new Set(prev.map(normalizeHost));
      const additions: string[] = [];
      for (const host of hosts) {
        if (host && !seen.has(normalizeHost(host))) {
          seen.add(normalizeHost(host));
          additions.push(host);
        }
      }
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
  }, []);

  const observedHosts = useMemo(() => {
    const map = new Map<string, string>();
    for (const store of KNOWN_STORES) {
      if (store.cc === country) {
        map.set(normalizeHost(store.host), store.host);
      }
    }
    for (const code of codes) {
      map.set(normalizeHost(code.host), code.host);
    }
    for (const host of extraHosts) {
      map.set(normalizeHost(host), host);
    }
    return Array.from(map.values());
  }, [codes, country, extraHosts]);

  const value = useMemo<DropContextValue>(
    () => ({
      country,
      setCountry,
      homeData: homeByCountry[country] ?? null,
      homeLoading,
      homeError,
      refreshAll,
      codes,
      codesLoading,
      votedCodes,
      handleVoteCode,
      handleSubmitCode,
      watchlist,
      isSaved,
      toggleWatchlist,
      removeWatchlistItem,
      refreshWatchlistPrices,
      watchlistRefreshing,
      recentSearches,
      recordSearch,
      clearRecentSearches,
      scanHistory,
      recordScan,
      observedHosts,
      registerObservedHosts,
    }),
    [
      clearRecentSearches,
      codes,
      codesLoading,
      country,
      handleSubmitCode,
      handleVoteCode,
      homeByCountry,
      homeError,
      homeLoading,
      isSaved,
      observedHosts,
      recentSearches,
      recordScan,
      recordSearch,
      refreshAll,
      refreshWatchlistPrices,
      registerObservedHosts,
      removeWatchlistItem,
      scanHistory,
      setCountry,
      toggleWatchlist,
      votedCodes,
      watchlist,
      watchlistRefreshing,
    ]
  );

  return <DropContext.Provider value={value}>{children}</DropContext.Provider>;
}

export function useDrop(): DropContextValue {
  const ctx = useContext(DropContext);
  if (!ctx) {
    throw new Error('useDrop must be used inside DropProvider');
  }
  return ctx;
}
