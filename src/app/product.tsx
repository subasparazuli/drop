import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CodesSection } from '@/components/CodesSection';
import {
  ArrowBackIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  ShareIcon,
  WatchlistIcon,
} from '@/components/DropIcons';
import { ProductTubImage } from '@/components/ProductTubImage';
import { SearchAndPasteBar } from '@/components/SearchAndPasteBar';
import { useDrop } from '@/context/DropContext';
import { DROP_BASE_URL, searchDrop } from '@/lib/api';
import {
  CATEGORY_LABELS,
  computeMineSavings,
  formatEpochMsDate,
  formatMoney,
  formatPerServe,
  formatTotal,
  summarizePriceHistory,
} from '@/lib/format';
import { describeDiscountCode, getBestCodeForOffer } from '@/lib/stores';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';
import type {
  CountryCode,
  SearchResponse,
  SearchResultResponse,
  StoreOffer,
} from '@/lib/types';

function StoreOfferRow({
  offer,
  country,
  serves,
  bestCode,
}: {
  offer: StoreOffer;
  country: CountryCode;
  serves: number | null;
  bestCode: ReturnType<typeof getBestCodeForOffer>;
}) {
  const history = summarizePriceHistory(offer.past, offer.price, country);
  const perServe = formatPerServe(offer.total, serves, country);
  const shipLabel =
    offer.ship === 0
      ? 'Free delivery'
      : offer.ship != null
        ? `+ ${formatMoney(offer.ship, country)} delivery`
        : 'Delivery added at checkout';

  return (
    <Pressable
      onPress={() => void Linking.openURL(offer.url)}
      style={({ pressed }) => [styles.offerRow, pressed && styles.rowPressed]}
    >
      <View style={styles.offerTop}>
        <View style={styles.offerLeft}>
          <Text style={styles.offerStore}>{offer.store}</Text>
          <Text style={styles.offerShip}>{shipLabel}</Text>
        </View>
        <View style={styles.offerRight}>
          <Text style={styles.offerTotal}>
            {formatTotal(offer.total, offer.ship, country)}
          </Text>
          {perServe ? <Text style={styles.offerPer}>{perServe}</Text> : null}
        </View>
      </View>

      {bestCode ? (
        <Text style={styles.offerCodeHint}>
          Code {bestCode.code.code}:{' '}
          {formatTotal(bestCode.evaluation.discountedTotal, offer.ship, country)}
        </Text>
      ) : null}

      {offer.guessed ? (
        <Text style={styles.warnInline}>
          Size not stated — matched by price, check before buying.
        </Text>
      ) : null}

      {offer.best ? (
        <Text style={styles.warnInline}>Best before {offer.best}</Text>
      ) : null}

      {history.latestChangeText ? (
        <Text
          style={[
            styles.historyLine,
            history.isDrop && styles.historyDrop,
          ]}
        >
          {history.latestChangeText}
          {history.lowestSeenText ? ` · ${history.lowestSeenText}` : ''}
        </Text>
      ) : history.lowestSeenText ? (
        <Text style={styles.historyLine}>{history.lowestSeenText}</Text>
      ) : null}

      {offer.flavours && offer.flavours.length > 0 ? (
        <Text style={styles.flavoursLine} numberOfLines={2}>
          In stock: {offer.flavours.slice(0, 6).join(' · ')}
          {offer.flavours.length > 6
            ? ` +${offer.flavours.length - 6} more`
            : ''}
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function ProductScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; cc?: string }>();
  const {
    country,
    homeData,
    codes,
    isSaved,
    toggleWatchlist,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    registerObservedHosts,
  } = useDrop();

  const query = typeof params.q === 'string' ? params.q : '';
  const effectiveCc: CountryCode =
    params.cc === 'US' || params.cc === 'AU' ? params.cc : country;

  const [reloadTick, setReloadTick] = useState(0);
  const requestKey = `${effectiveCc}:${query.trim()}:${reloadTick}`;
  const [fetchState, setFetchState] = useState<{
    key: string;
    response: SearchResponse | null;
    error: string | null;
  }>({ key: '', response: null, error: null });

  const [sizeIndex, setSizeIndex] = useState(0);
  const [showAllOther, setShowAllOther] = useState(false);
  const [showSoldOut, setShowSoldOut] = useState(false);

  const loading = Boolean(query.trim()) && fetchState.key !== requestKey;
  const response = fetchState.key === requestKey ? fetchState.response : null;
  const networkError = fetchState.key === requestKey ? fetchState.error : null;

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    let cancelled = false;

    searchDrop(trimmed, effectiveCc)
      .then((data) => {
        if (cancelled) return;
        const pick =
          data.kind === 'result' &&
          data.pick >= 0 &&
          data.pick < data.sizes.length
            ? data.pick
            : 0;
        setSizeIndex(pick);
        setShowAllOther(false);
        setShowSoldOut(false);
        setFetchState({ key: requestKey, response: data, error: null });
        if (data.kind === 'result') {
          const hosts = data.sizes.flatMap((s) => s.offers.map((o) => o.host));
          registerObservedHosts(hosts);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setFetchState({
          key: requestKey,
          response: null,
          error:
            err instanceof Error ? err.message : 'Unable to fetch comparison.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveCc, query, registerObservedHosts, requestKey]);

  const loadProduct = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  const navigateToQuery = (nextQuery: string) => {
    const trimmed = nextQuery.trim();
    if (!trimmed) return;
    recordSearch(trimmed);
    router.push({
      pathname: '/product',
      params: { q: trimmed, cc: effectiveCc },
    });
  };

  const resultData: SearchResultResponse | null =
    response?.kind === 'result' ? response : null;

  const activeSize = resultData?.sizes[sizeIndex];

  const { liveOffers, soldOutOffers } = useMemo(() => {
    if (!activeSize) {
      return { liveOffers: [] as StoreOffer[], soldOutOffers: [] as StoreOffer[] };
    }
    const live = activeSize.offers
      .filter((o) => o.live)
      .slice()
      .sort((a, b) => a.total - b.total);
    const sold = activeSize.offers.filter((o) => !o.live);
    return { liveOffers: live, soldOutOffers: sold };
  }, [activeSize]);

  const cheapest = liveOffers[0];
  const otherStores = liveOffers.slice(1);
  const visibleOtherStores = showAllOther
    ? otherStores
    : otherStores.slice(0, 4);

  const cheapestKnownTotal = useMemo(
    () => liveOffers.find((o) => o.ship != null),
    [liveOffers]
  );

  const showKnownTotalNote =
    cheapest &&
    cheapest.ship == null &&
    cheapestKnownTotal &&
    cheapestKnownTotal.store !== cheapest.store;

  const allResultHosts = useMemo(() => {
    if (!resultData) return [];
    return Array.from(
      new Set(
        resultData.sizes.flatMap((s) => s.offers.map((o) => o.host)).filter(Boolean)
      )
    );
  }, [resultData]);

  const popularInCategory = useMemo(() => {
    if (!resultData || !homeData?.popular) return [];
    const cat = resultData.label.sort;
    if (!cat) return [];
    const similarNames = new Set(resultData.similar.map((s) => s.name));
    return homeData.popular
      .filter(
        (p) =>
          p.sort === cat &&
          p.name !== resultData.name &&
          !similarNames.has(p.name)
      )
      .slice(0, 5);
  }, [homeData, resultData]);

  const saved = resultData ? isSaved(resultData.name, effectiveCc) : false;

  const handleToggleSave = () => {
    if (!resultData) return;
    const allLivePrices = resultData.sizes
      .flatMap((s) => s.offers.filter((o) => o.live))
      .map((o) => o.total);
    const minPrice =
      allLivePrices.length > 0
        ? Math.min(...allLivePrices)
        : cheapest?.total ?? 0;

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleWatchlist({
      q: resultData.name,
      name: resultData.name,
      brand: resultData.label.brand,
      short: resultData.label.short,
      photo: resultData.label.photo,
      sort: resultData.label.sort,
      cc: effectiveCc,
      savedLowestPrice: minPrice,
      stores: liveOffers.length,
    });
  };

  const handleShare = async () => {
    if (!resultData) return;
    const shareUrl = `${DROP_BASE_URL}/?q=${encodeURIComponent(resultData.name)}&cc=${effectiveCc}`;
    const pricePart = cheapest
      ? ` from ${formatTotal(cheapest.total, cheapest.ship, effectiveCc)} at ${cheapest.store}`
      : '';
    await Share.share({
      title: resultData.name,
      message: `${resultData.name}${pricePart} on Drop: ${shareUrl}`,
      url: shareUrl,
    });
  };

  const cheapestBestCode = cheapest
    ? getBestCodeForOffer(codes, cheapest)
    : null;
  const cheapestHistory = cheapest
    ? summarizePriceHistory(cheapest.past, cheapest.price, effectiveCc)
    : null;
  const mineSavings =
    resultData && sizeIndex === resultData.pick
      ? computeMineSavings(resultData.mine, cheapest, effectiveCc)
      : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={styles.navBtn}
          accessibilityLabel="Go back"
        >
          <ArrowBackIcon size={22} color={COLORS.ink} />
        </Pressable>

        <Text style={styles.topBarTitle} numberOfLines={1}>
          {resultData ? resultData.label.short || resultData.name : 'Compare'}
        </Text>

        <View style={styles.topBarActions}>
          {resultData ? (
            <>
              <Pressable
                onPress={handleToggleSave}
                hitSlop={8}
                style={styles.navBtn}
                accessibilityLabel={
                  saved ? 'Remove from watchlist' : 'Save to watchlist'
                }
              >
                <WatchlistIcon size={21} color={COLORS.ink} filled={saved} />
              </Pressable>
              <Pressable
                onPress={handleShare}
                hitSlop={8}
                style={styles.navBtn}
                accessibilityLabel="Share product comparison"
              >
                <ShareIcon size={20} color={COLORS.ink} />
              </Pressable>
            </>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.ink} />
          <Text style={styles.loadingText}>Checking store prices…</Text>
        </View>
      ) : networkError ? (
        <View style={styles.contentPad}>
          <View style={styles.callout}>
            <Text style={styles.calloutTitle}>Connection issue</Text>
            <Text style={styles.calloutText}>{networkError}</Text>
            <Pressable onPress={loadProduct} style={styles.blackBtn}>
              <Text style={styles.blackBtnText}>Try again</Text>
            </Pressable>
          </View>
        </View>
      ) : response?.kind === 'choose' ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentPad}>
            <Text style={styles.h1}>Which one?</Text>
            <Text style={styles.sub}>{response.message}</Text>

            <View style={styles.searchWrap}>
              <SearchAndPasteBar
                popular={homeData?.popular ?? []}
                country={effectiveCc}
                recentSearches={recentSearches}
                initialValue={query}
                onSubmitQuery={navigateToQuery}
                onOpenScanner={() => router.navigate('/(tabs)/scan')}
                onClearRecent={clearRecentSearches}
              />
            </View>

            <View style={styles.choiceList}>
              {response.choices.map((choice) => (
                <Pressable
                  key={choice.name}
                  onPress={() => navigateToQuery(choice.q)}
                  style={({ pressed }) => [
                    styles.choiceRow,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <ProductTubImage
                    photo={choice.photo}
                    size={56}
                    caps={choice.caps}
                    sort={choice.sort}
                  />
                  <View style={styles.choiceInfo}>
                    <Text style={styles.choiceBrand}>{choice.brand}</Text>
                    <Text style={styles.choiceName}>{choice.name}</Text>
                    <Text style={styles.choiceMeta}>
                      from {formatMoney(choice.from, effectiveCc)} ·{' '}
                      {choice.stores}{' '}
                      {choice.stores === 1 ? 'store' : 'stores'}
                    </Text>
                  </View>
                  <ChevronRightIcon size={18} color={COLORS.soft} />
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : response?.kind === 'error' || !resultData ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentPad}>
            <Text style={styles.h1}>No price found</Text>
            <Text style={styles.sub}>
              {response?.kind === 'error'
                ? response.message
                : 'Search for a supplement or paste a store product URL.'}
            </Text>

            <View style={styles.searchWrap}>
              <SearchAndPasteBar
                popular={homeData?.popular ?? []}
                country={effectiveCc}
                recentSearches={recentSearches}
                initialValue={query}
                onSubmitQuery={navigateToQuery}
                onOpenScanner={() => router.navigate('/(tabs)/scan')}
                onClearRecent={clearRecentSearches}
              />
            </View>

            {homeData?.popular && homeData.popular.length > 0 ? (
              <View style={styles.fallbackSection}>
                <Text style={styles.sectionTitle}>Popular products</Text>
                {homeData.popular.slice(0, 6).map((item) => (
                  <Pressable
                    key={item.name}
                    onPress={() => navigateToQuery(item.q)}
                    style={({ pressed }) => [
                      styles.choiceRow,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <ProductTubImage
                      photo={item.photo}
                      size={48}
                      caps={item.caps}
                      sort={item.sort}
                    />
                    <View style={styles.choiceInfo}>
                      <Text style={styles.choiceBrand}>{item.brand}</Text>
                      <Text style={styles.choiceName}>{item.name}</Text>
                      <Text style={styles.choiceMeta}>
                        from {formatMoney(item.from, effectiveCc)}
                      </Text>
                    </View>
                    <ChevronRightIcon size={18} color={COLORS.soft} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.contentPad}>
            {/* Product Header */}
            <View style={styles.productHero}>
              <View style={styles.heroImgBox}>
                <ProductTubImage
                  photo={resultData.label.photo}
                  size={130}
                  caps={resultData.label.caps}
                  sort={resultData.label.sort}
                />
                {resultData.label.photo?.store ? (
                  <Text style={styles.photoCredit}>
                    Photo: {resultData.label.photo.store}
                  </Text>
                ) : null}
              </View>

              <Text style={styles.brandLabel}>{resultData.label.brand}</Text>
              <Text style={styles.productTitle}>{resultData.name}</Text>

              <View style={styles.watchRow}>
                <Pressable
                  onPress={handleToggleSave}
                  style={({ pressed }) => [
                    styles.watchPill,
                    saved && styles.watchPillSaved,
                    pressed && styles.pressed,
                  ]}
                >
                  <WatchlistIcon
                    size={15}
                    color={saved ? COLORS.paper : COLORS.ink}
                    filled={saved}
                  />
                  <Text
                    style={[
                      styles.watchPillText,
                      saved && styles.watchPillTextSaved,
                    ]}
                  >
                    {saved ? 'Saved in watchlist' : 'Save to watchlist'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Paste-link savings / Missing size notice */}
            {resultData.missing && activeSize ? (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  No store lists {resultData.missing}, so this shows{' '}
                  {activeSize.label}.
                </Text>
              </View>
            ) : null}

            {mineSavings ? (
              <View
                style={[
                  styles.savingsBox,
                  mineSavings.tone === 'ok'
                    ? styles.savingsOkBox
                    : styles.noticeBox,
                ]}
              >
                <Text
                  style={[
                    styles.savingsText,
                    mineSavings.tone === 'ok' && styles.savingsOkText,
                  ]}
                >
                  {mineSavings.text}
                </Text>
              </View>
            ) : null}

            {/* Choose a size */}
            {resultData.sizes.length > 0 ? (
              <View style={styles.sizeSection}>
                <Text style={styles.smallLabel}>Choose a size</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sizeChips}
                >
                  {resultData.sizes.map((size, idx) => {
                    const active = idx === sizeIndex;
                    return (
                      <Pressable
                        key={size.key}
                        onPress={() => {
                          setSizeIndex(idx);
                          setShowAllOther(false);
                          setShowSoldOut(false);
                        }}
                        style={[
                          styles.sizeChip,
                          active ? styles.sizeChipActive : styles.sizeChipIdle,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sizeChipText,
                            active
                              ? styles.sizeChipTextActive
                              : styles.sizeChipTextIdle,
                          ]}
                        >
                          {size.label}
                          {size.also ? ` · ${size.also}` : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Lowest Price Hero Card */}
            {cheapest ? (
              <View style={styles.lowestCard}>
                <View style={styles.lowestBadgeRow}>
                  <Text style={styles.lowestKicker}>Lowest price</Text>
                  <Text style={styles.lowestChecked}>
                    Checked {formatEpochMsDate(resultData.at, effectiveCc)}
                  </Text>
                </View>

                <Text style={styles.lowestPrice}>
                  {formatTotal(cheapest.total, cheapest.ship, effectiveCc)}
                </Text>

                <Text style={styles.lowestBreakdown}>
                  {formatMoney(cheapest.price, effectiveCc)} item ·{' '}
                  {cheapest.ship === 0
                    ? 'Free delivery'
                    : cheapest.ship != null
                      ? `+ ${formatMoney(cheapest.ship, effectiveCc)} delivery`
                      : 'Delivery added at checkout'}
                </Text>

                {effectiveCc === 'US' ? (
                  <Text style={styles.taxNote}>
                    Before sales tax, which depends on the state.
                  </Text>
                ) : null}

                {activeSize?.serves ? (
                  <Text style={styles.perServeLine}>
                    {formatPerServe(
                      cheapest.total,
                      activeSize.serves,
                      effectiveCc
                    )}
                    {activeSize.also ? ` · ${activeSize.also}` : ''}
                  </Text>
                ) : activeSize?.also ? (
                  <Text style={styles.perServeLine}>{activeSize.also}</Text>
                ) : null}

                {cheapestBestCode ? (
                  <View style={styles.bestCodeBox}>
                    <Text style={styles.bestCodeText}>
                      With code {cheapestBestCode.code.code} (
                      {describeDiscountCode(
                        cheapestBestCode.code,
                        effectiveCc === 'US' ? '$' : 'A$'
                      )}
                      ):{' '}
                      {formatTotal(
                        cheapestBestCode.evaluation.discountedTotal,
                        cheapest.ship,
                        effectiveCc
                      )}
                    </Text>
                  </View>
                ) : null}

                {showKnownTotalNote && cheapestKnownTotal ? (
                  <Text style={styles.knownTotalNote}>
                    Cheapest with a known total:{' '}
                    {formatMoney(cheapestKnownTotal.total, effectiveCc)} at{' '}
                    {cheapestKnownTotal.store}
                  </Text>
                ) : null}

                {cheapest.guessed ? (
                  <Text style={styles.warnBox}>
                    The store does not state the size. Drop matched it by price,
                    so check before you buy.
                  </Text>
                ) : null}

                {cheapest.best ? (
                  <Text style={styles.warnBox}>
                    Best before {cheapest.best}
                  </Text>
                ) : null}

                {cheapestHistory?.latestChangeText ||
                cheapestHistory?.lowestSeenText ? (
                  <Text
                    style={[
                      styles.lowestHistory,
                      cheapestHistory.isDrop && styles.historyDrop,
                    ]}
                  >
                    {[
                      cheapestHistory.latestChangeText,
                      cheapestHistory.lowestSeenText,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                ) : null}

                {cheapest.flavours && cheapest.flavours.length > 0 ? (
                  <Text style={styles.lowestFlavours}>
                    Flavours in stock: {cheapest.flavours.join(' · ')}
                  </Text>
                ) : null}

                <Pressable
                  onPress={() => void Linking.openURL(cheapest.url)}
                  style={({ pressed }) => [
                    styles.openStoreBtn,
                    pressed && styles.openStoreBtnPressed,
                  ]}
                >
                  <Text style={styles.openStoreBtnText}>
                    Open {cheapest.store}
                  </Text>
                  <ExternalLinkIcon size={15} color={COLORS.paper} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>
                  Currently sold out in this size
                </Text>
                <Text style={styles.calloutText}>
                  Try another size chip above or check sold out stores below.
                </Text>
              </View>
            )}

            {/* Other stores */}
            {otherStores.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>
                  Other stores ({otherStores.length})
                </Text>
                <View style={styles.offersList}>
                  {visibleOtherStores.map((offer) => (
                    <StoreOfferRow
                      key={`${offer.host}-${offer.url}`}
                      offer={offer}
                      country={effectiveCc}
                      serves={activeSize?.serves ?? null}
                      bestCode={getBestCodeForOffer(codes, offer)}
                    />
                  ))}
                </View>

                {otherStores.length > 4 ? (
                  <Pressable
                    onPress={() => setShowAllOther((v) => !v)}
                    style={styles.expandBtn}
                  >
                    <Text style={styles.expandBtnText}>
                      {showAllOther
                        ? 'Show fewer stores'
                        : `Show ${otherStores.length - 4} more stores`}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Sold out stores */}
            {soldOutOffers.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Pressable
                  onPress={() => setShowSoldOut((v) => !v)}
                  style={styles.expandBtn}
                >
                  <Text style={styles.expandBtnText}>
                    {showSoldOut ? 'Hide' : 'Show'} sold out at{' '}
                    {soldOutOffers.length}{' '}
                    {soldOutOffers.length === 1 ? 'store' : 'stores'}
                  </Text>
                </Pressable>

                {showSoldOut ? (
                  <View style={styles.soldOutList}>
                    {soldOutOffers.map((offer) => (
                      <Pressable
                        key={`sold-${offer.host}-${offer.url}`}
                        onPress={() => void Linking.openURL(offer.url)}
                        style={styles.soldOutRow}
                      >
                        <Text style={styles.soldOutStore}>{offer.store}</Text>
                        <Text style={styles.soldOutPrice}>
                          {formatMoney(offer.price, effectiveCc)} · Sold out
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Discount codes */}
            <CodesSection
              relevantHosts={allResultHosts}
              defaultHost={cheapest?.host ?? allResultHosts[0] ?? ''}
            />

            {/* Similar products */}
            {resultData.similar && resultData.similar.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>Similar products</Text>
                <View style={styles.choiceList}>
                  {resultData.similar.map((item) => (
                    <Pressable
                      key={item.name}
                      onPress={() => navigateToQuery(item.q)}
                      style={({ pressed }) => [
                        styles.choiceRow,
                        pressed && styles.rowPressed,
                      ]}
                    >
                      <ProductTubImage
                        photo={item.photo}
                        size={48}
                        caps={item.caps}
                        sort={item.sort}
                      />
                      <View style={styles.choiceInfo}>
                        <Text style={styles.choiceBrand}>{item.brand}</Text>
                        <Text style={styles.choiceName}>{item.name}</Text>
                        <Text style={styles.choiceMeta}>
                          from {formatMoney(item.from, effectiveCc)} ·{' '}
                          {item.stores}{' '}
                          {item.stores === 1 ? 'store' : 'stores'}
                        </Text>
                      </View>
                      <ChevronRightIcon size={18} color={COLORS.soft} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Popular in category */}
            {popularInCategory.length > 0 && resultData.label.sort ? (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>
                  Popular in {CATEGORY_LABELS[resultData.label.sort]}
                </Text>
                <View style={styles.choiceList}>
                  {popularInCategory.map((item) => (
                    <Pressable
                      key={item.name}
                      onPress={() => navigateToQuery(item.q)}
                      style={({ pressed }) => [
                        styles.choiceRow,
                        pressed && styles.rowPressed,
                      ]}
                    >
                      <ProductTubImage
                        photo={item.photo}
                        size={48}
                        caps={item.caps}
                        sort={item.sort}
                      />
                      <View style={styles.choiceInfo}>
                        <Text style={styles.choiceBrand}>{item.brand}</Text>
                        <Text style={styles.choiceName}>{item.name}</Text>
                        <Text style={styles.choiceMeta}>
                          from {formatMoney(item.from, effectiveCc)} ·{' '}
                          {item.stores}{' '}
                          {item.stores === 1 ? 'store' : 'stores'}
                        </Text>
                      </View>
                      <ChevronRightIcon size={18} color={COLORS.soft} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  navBtn: {
    padding: 6,
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.ink,
    marginHorizontal: 8,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 64,
    justifyContent: 'flex-end',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  contentPad: {
    padding: SPACING.md,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.soft,
  },
  h1: {
    fontFamily: FONTS.regular,
    fontSize: 36,
    letterSpacing: -1.1,
    color: COLORS.ink,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.soft,
    marginTop: 6,
  },
  searchWrap: {
    marginTop: SPACING.md,
    zIndex: 20,
  },
  fallbackSection: {
    marginTop: SPACING.lg,
  },
  productHero: {
    alignItems: 'center',
  },
  heroImgBox: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.mist,
    borderRadius: RADII.lg,
    paddingVertical: 18,
    paddingHorizontal: 12,
  },
  photoCredit: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.soft,
    marginTop: 8,
  },
  brandLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: 14,
    alignSelf: 'flex-start',
  },
  productTitle: {
    fontFamily: FONTS.bold,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.6,
    color: COLORS.ink,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  watchRow: {
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  watchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.mist,
  },
  watchPillSaved: {
    backgroundColor: COLORS.ink,
  },
  watchPillText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
  },
  watchPillTextSaved: {
    color: COLORS.paper,
  },
  pressed: {
    opacity: 0.78,
  },
  noticeBox: {
    marginTop: 12,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    padding: 12,
  },
  noticeText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.ink,
  },
  savingsBox: {
    marginTop: 12,
    borderRadius: RADII.sm,
    padding: 12,
  },
  savingsOkBox: {
    backgroundColor: COLORS.okBg,
  },
  savingsText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  savingsOkText: {
    color: COLORS.ok,
  },
  sizeSection: {
    marginTop: SPACING.md,
  },
  smallLabel: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.soft,
    marginBottom: 8,
  },
  sizeChips: {
    gap: 8,
  },
  sizeChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
  },
  sizeChipActive: {
    backgroundColor: COLORS.ink,
  },
  sizeChipIdle: {
    backgroundColor: COLORS.mist,
  },
  sizeChipText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  sizeChipTextActive: {
    color: COLORS.paper,
  },
  sizeChipTextIdle: {
    color: COLORS.ink,
  },
  lowestCard: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.mist,
  },
  lowestBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lowestKicker: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  lowestChecked: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
  },
  lowestPrice: {
    fontFamily: FONTS.bold,
    fontSize: 44,
    letterSpacing: -1.4,
    color: COLORS.ink,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  lowestBreakdown: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.ink,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  taxNote: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 3,
  },
  perServeLine: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.soft,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  bestCodeBox: {
    marginTop: 10,
    backgroundColor: COLORS.okBg,
    borderRadius: RADII.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  bestCodeText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ok,
    fontVariant: ['tabular-nums'],
  },
  knownTotalNote: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 8,
  },
  warnBox: {
    marginTop: 10,
    backgroundColor: COLORS.warnBg,
    borderRadius: RADII.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.warn,
  },
  lowestHistory: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 10,
    fontVariant: ['tabular-nums'],
  },
  lowestFlavours: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.soft,
    marginTop: 8,
  },
  openStoreBtn: {
    marginTop: 16,
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  openStoreBtnPressed: {
    backgroundColor: COLORS.inkHover,
  },
  openStoreBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.paper,
  },
  sectionBlock: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    letterSpacing: -0.4,
    color: COLORS.ink,
    marginBottom: 8,
  },
  offersList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  offerRow: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
    gap: 4,
  },
  rowPressed: {
    backgroundColor: COLORS.mist,
  },
  offerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  offerLeft: {
    flex: 1,
  },
  offerStore: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.ink,
  },
  offerShip: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 2,
  },
  offerRight: {
    alignItems: 'flex-end',
  },
  offerTotal: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  offerPer: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    fontVariant: ['tabular-nums'],
  },
  offerCodeHint: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.ok,
    fontVariant: ['tabular-nums'],
  },
  warnInline: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.warn,
  },
  historyLine: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    fontVariant: ['tabular-nums'],
  },
  historyDrop: {
    color: COLORS.ok,
    fontFamily: FONTS.medium,
  },
  flavoursLine: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.mutedText,
  },
  expandBtn: {
    marginTop: 10,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  expandBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  soldOutList: {
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  soldOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  soldOutStore: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.soft,
  },
  soldOutPrice: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.mutedText,
    fontVariant: ['tabular-nums'],
  },
  choiceList: {
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  choiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  choiceInfo: {
    flex: 1,
  },
  choiceBrand: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  choiceName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.ink,
    marginTop: 1,
  },
  choiceMeta: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  callout: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: 8,
  },
  calloutTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.ink,
  },
  calloutText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.soft,
  },
  blackBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  blackBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.paper,
  },
});
