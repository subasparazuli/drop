import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryTabs } from '@/components/CategoryTabs';
import { CountrySelector } from '@/components/CountrySelector';
import { DropHeader } from '@/components/DropHeader';
import { FeaturedCarousel } from '@/components/FeaturedCarousel';
import { ProductTubImage } from '@/components/ProductTubImage';
import { SearchAndPasteBar } from '@/components/SearchAndPasteBar';
import { useDrop } from '@/context/DropContext';
import {
  COUNTRY_META,
  filterByCategory,
  formatEpochDayDate,
  formatEpochMsDate,
  formatMoney,
} from '@/lib/format';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';
import type { CategoryKey } from '@/lib/types';

export default function HomeScreen() {
  const router = useRouter();
  const {
    country,
    setCountry,
    homeData,
    homeLoading,
    homeError,
    refreshAll,
    recentSearches,
    recordSearch,
    clearRecentSearches,
  } = useDrop();

  const [category, setCategory] = useState<CategoryKey>('all');
  const [refreshing, setRefreshing] = useState(false);

  const meta = COUNTRY_META[country];
  const popularAll = useMemo(() => homeData?.popular ?? [], [homeData]);

  const featuredItems = useMemo(
    () => filterByCategory(popularAll, category, 10),
    [category, popularAll]
  );

  const popularPreview = useMemo(
    () => popularAll.slice(0, 6),
    [popularAll]
  );

  const openSearchOrProduct = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    recordSearch(trimmed);
    router.push({
      pathname: '/product',
      params: { q: trimmed, cc: country },
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const storeCount = homeData?.stores ?? meta.defaultStores;
  const productCount = homeData?.products
    ? homeData.products.toLocaleString()
    : '27,000+';
  const lastChecked = homeData?.at
    ? formatEpochMsDate(homeData.at, country)
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DropHeader subtitle={`${storeCount} stores`} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.ink}
          />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.h1}>Supplements</Text>
          <Text style={styles.heroSub}>
            Compare {productCount} products across {storeCount} stores in{' '}
            {meta.label}, by exact size.
          </Text>
          <View style={styles.countryWrap}>
            <CountrySelector country={country} onSelect={setCountry} />
          </View>
        </View>

        {/* Search / Paste / Scan */}
        <View style={styles.searchWrap}>
          <SearchAndPasteBar
            popular={popularAll}
            country={country}
            recentSearches={recentSearches}
            onSubmitQuery={openSearchOrProduct}
            onOpenScanner={() => router.navigate('/(tabs)/scan')}
            onClearRecent={clearRecentSearches}
          />
        </View>

        {/* Category Tabs */}
        <View style={styles.tabsWrap}>
          <CategoryTabs selected={category} onSelect={setCategory} />
        </View>

        {/* Loading / Error State */}
        {homeLoading && !homeData ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.ink} />
            <Text style={styles.loadingText}>Loading today’s prices…</Text>
          </View>
        ) : homeError && !homeData ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Could not load today’s prices</Text>
            <Text style={styles.errorMsg}>{homeError}</Text>
            <Pressable onPress={refreshAll} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Featured Carousel */}
            <FeaturedCarousel
              items={featuredItems}
              country={country}
              onSelectProduct={(item) => openSearchOrProduct(item.q)}
            />

            {/* Popular Products Preview */}
            {popularPreview.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.h2}>Popular products</Text>
                <View style={styles.grid}>
                  {popularPreview.map((item) => (
                    <Pressable
                      key={item.name}
                      onPress={() => openSearchOrProduct(item.q)}
                      style={({ pressed }) => [
                        styles.gridCard,
                        pressed && styles.cardPressed,
                      ]}
                    >
                      <View style={styles.gridImgBox}>
                        <ProductTubImage
                          photo={item.photo}
                          size={76}
                          caps={item.caps}
                          sort={item.sort}
                        />
                      </View>
                      <Text style={styles.gridBrand} numberOfLines={1}>
                        {item.brand}
                      </Text>
                      <Text style={styles.gridTitle} numberOfLines={2}>
                        {item.short || item.name}
                      </Text>
                      <Text style={styles.gridPrice}>
                        from {formatMoney(item.from, country)}
                      </Text>
                      <Text style={styles.gridStores}>
                        {item.stores} {item.stores === 1 ? 'store' : 'stores'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={() => router.navigate('/(tabs)/popular')}
                  style={({ pressed }) => [
                    styles.seeAllBtn,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <Text style={styles.seeAllText}>
                    See all popular products →
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {/* Biggest Price Drops This Week */}
            {homeData?.drops && homeData.drops.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.h2}>Biggest price drops this week</Text>
                <View style={styles.dropsList}>
                  {homeData.drops.map((drop) => {
                    const pct =
                      drop.before > 0
                        ? Math.round(
                          ((drop.before - drop.price) / drop.before) * 100
                        )
                        : 0;

                    return (
                      <Pressable
                        key={`${drop.store}-${drop.name}-${drop.day}`}
                        onPress={() => void Linking.openURL(drop.url)}
                        style={({ pressed }) => [
                          styles.dropRow,
                          pressed && styles.rowPressed,
                        ]}
                      >
                        <View style={styles.dropLeft}>
                          <Text style={styles.dropName} numberOfLines={2}>
                            {drop.name}
                          </Text>
                          <Text style={styles.dropMeta}>
                            {drop.store} · was{' '}
                            <Text style={styles.strike}>
                              {formatMoney(drop.before, country)}
                            </Text>{' '}
                            on {formatEpochDayDate(drop.day, country)}
                          </Text>
                        </View>
                        <View style={styles.dropRight}>
                          <Text style={styles.dropPrice}>
                            {formatMoney(drop.price, country)}
                          </Text>
                          {pct > 0 ? (
                            <Text style={styles.dropPct}>−{pct}%</Text>
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerLine}>
            Checked once daily across {storeCount} stores ({productCount}{' '}
            products).
            {lastChecked ? ` Last checked ${lastChecked}.` : ''}
          </Text>
          <Text style={styles.footerNote}>
            Prices and stock are read from each store’s website. Delivery and
            promo codes may change at checkout.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  hero: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  h1: {
    fontFamily: FONTS.regular,
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: -1.6,
    color: COLORS.ink,
  },
  heroSub: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.soft,
    marginTop: 8,
  },
  countryWrap: {
    marginTop: 12,
  },
  searchWrap: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
    zIndex: 30,
  },
  tabsWrap: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  centerBox: {
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.soft,
  },
  errorBox: {
    margin: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.mist,
    gap: 8,
  },
  errorTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.ink,
  },
  errorMsg: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.soft,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    marginTop: 4,
  },
  retryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.paper,
  },
  section: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.xl,
  },
  h2: {
    fontFamily: FONTS.regular,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.9,
    color: COLORS.ink,
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCard: {
    width: '48.4%',
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADII.md,
    padding: 12,
  },
  cardPressed: {
    backgroundColor: COLORS.mist,
  },
  gridImgBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    paddingVertical: 10,
    marginBottom: 10,
  },
  gridBrand: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  gridTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.ink,
    marginTop: 2,
    minHeight: 36,
  },
  gridPrice: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.ink,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  gridStores: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 2,
  },
  seeAllBtn: {
    marginTop: 12,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    paddingVertical: 13,
    alignItems: 'center',
  },
  seeAllText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  dropsList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  dropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  rowPressed: {
    backgroundColor: COLORS.mist,
  },
  dropLeft: {
    flex: 1,
  },
  dropName: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.ink,
  },
  dropMeta: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  dropRight: {
    alignItems: 'flex-end',
  },
  dropPrice: {
    fontFamily: FONTS.bold,
    fontSize: 17,
    color: COLORS.ok,
    fontVariant: ['tabular-nums'],
  },
  dropPct: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.ok,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    marginTop: SPACING.xl,
    paddingHorizontal: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
    gap: 6,
  },
  footerLine: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
  },
  footerNote: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.mutedText,
  },
});
