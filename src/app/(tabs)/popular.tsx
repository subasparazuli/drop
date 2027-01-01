import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { ChevronRightIcon } from '@/components/DropIcons';
import { ProductTubImage } from '@/components/ProductTubImage';
import { SearchAndPasteBar } from '@/components/SearchAndPasteBar';
import { useDrop } from '@/context/DropContext';
import {
  CATEGORY_LABELS,
  filterByCategory,
  formatMoney,
} from '@/lib/format';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';
import type { CategoryKey } from '@/lib/types';

export default function PopularScreen() {
  const router = useRouter();
  const {
    country,
    setCountry,
    homeData,
    homeLoading,
    refreshAll,
    recentSearches,
    recordSearch,
    clearRecentSearches,
  } = useDrop();

  const [category, setCategory] = useState<CategoryKey>('all');
  const [refreshing, setRefreshing] = useState(false);

  const popularAll = useMemo(() => homeData?.popular ?? [], [homeData]);
  const ranked = useMemo(
    () => filterByCategory(popularAll, category, 10),
    [category, popularAll]
  );

  const openQuery = (query: string) => {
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DropHeader subtitle="Popular" />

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
        <View style={styles.top}>
          <Text style={styles.h1}>Popular</Text>
          <Text style={styles.sub}>
            Most stocked supplements across {homeData?.stores ?? 19} stores.
          </Text>
          <View style={styles.countryWrap}>
            <CountrySelector country={country} onSelect={setCountry} />
          </View>
        </View>

        <View style={styles.searchWrap}>
          <SearchAndPasteBar
            popular={popularAll}
            country={country}
            recentSearches={recentSearches}
            onSubmitQuery={openQuery}
            onOpenScanner={() => router.navigate('/(tabs)/scan')}
            onClearRecent={clearRecentSearches}
          />
        </View>

        <View style={styles.tabsWrap}>
          <CategoryTabs selected={category} onSelect={setCategory} />
        </View>

        {homeLoading && !homeData ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.ink} />
          </View>
        ) : (
          <View style={styles.list}>
            {ranked.map((item, idx) => (
              <Pressable
                key={item.name}
                onPress={() => openQuery(item.q)}
                style={({ pressed }) => [
                  styles.row,
                  pressed && styles.rowPressed,
                ]}
              >
                <Text style={styles.rank}>{idx + 1}</Text>
                <ProductTubImage
                  photo={item.photo}
                  size={56}
                  caps={item.caps}
                  sort={item.sort}
                />
                <View style={styles.info}>
                  <Text style={styles.brand} numberOfLines={1}>
                    {item.brand}
                    {item.sort ? ` · ${CATEGORY_LABELS[item.sort]}` : ''}
                  </Text>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.short || item.name}
                  </Text>
                  <Text style={styles.meta}>
                    from {formatMoney(item.from, country)} · {item.stores}{' '}
                    {item.stores === 1 ? 'store' : 'stores'}
                  </Text>
                </View>
                <ChevronRightIcon size={18} color={COLORS.soft} />
              </Pressable>
            ))}
          </View>
        )}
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
  top: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  h1: {
    fontFamily: FONTS.regular,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.4,
    color: COLORS.ink,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.soft,
    marginTop: 6,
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
  },
  list: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  rowPressed: {
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
  },
  rank: {
    width: 24,
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.soft,
    fontVariant: ['tabular-nums'],
  },
  info: {
    flex: 1,
  },
  brand: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.ink,
    marginTop: 2,
  },
  meta: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
});
