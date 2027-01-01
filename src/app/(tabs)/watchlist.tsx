import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DropHeader } from '@/components/DropHeader';
import {
  BarcodeIcon,
  ClipboardIcon,
  CloseIcon,
} from '@/components/DropIcons';
import { ProductTubImage } from '@/components/ProductTubImage';
import { useDrop } from '@/context/DropContext';
import {
  COUNTRY_META,
  extractUrlFromText,
  formatEpochMsDate,
  formatMoney,
} from '@/lib/format';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';

export default function WatchlistScreen() {
  const router = useRouter();
  const {
    country,
    watchlist,
    removeWatchlistItem,
    refreshWatchlistPrices,
    watchlistRefreshing,
    scanHistory,
  } = useDrop();

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const onRefreshPrices = async () => {
    setStatusMessage(null);
    const drops = await refreshWatchlistPrices();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (watchlist.length > 0) {
      setStatusMessage(
        drops > 0
          ? `${drops} saved ${drops === 1 ? 'item' : 'items'} dropped in price.`
          : 'Checked live prices — all up to date.'
      );
    }
  };

  const handlePasteCompare = async () => {
    const raw = await Clipboard.getStringAsync();
    const url = extractUrlFromText(raw) ?? raw.trim();
    if (!url) {
      setStatusMessage('Copy a store product URL first, then tap Paste link.');
      return;
    }
    router.push({
      pathname: '/product',
      params: { q: url, cc: country },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DropHeader subtitle="Saved" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={watchlistRefreshing}
            onRefresh={onRefreshPrices}
            tintColor={COLORS.ink}
          />
        }
      >
        <View style={styles.top}>
          <Text style={styles.h1}>Saved</Text>
          <Text style={styles.sub}>
            Track your supplements on this device and pull to check for price
            drops.
          </Text>

          <View style={styles.quickActions}>
            <Pressable
              onPress={onRefreshPrices}
              disabled={watchlistRefreshing || watchlist.length === 0}
              style={({ pressed }) => [
                styles.actionBtn,
                watchlist.length === 0 && styles.actionBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              {watchlistRefreshing ? (
                <ActivityIndicator size="small" color={COLORS.paper} />
              ) : (
                <Text style={styles.actionBtnText}>Check prices</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handlePasteCompare}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.pressed,
              ]}
            >
              <ClipboardIcon size={15} color={COLORS.ink} />
              <Text style={styles.secondaryBtnText}>Paste store link</Text>
            </Pressable>
          </View>

          {statusMessage ? (
            <Text style={styles.statusMsg}>{statusMessage}</Text>
          ) : null}
        </View>

        {/* Watchlist */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Watchlist ({watchlist.length})
          </Text>

          {watchlist.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Nothing saved yet</Text>
              <Text style={styles.emptyText}>
                Open any supplement and tap “Save to watchlist” to track price
                changes over time.
              </Text>
              <Pressable
                onPress={() => router.navigate('/(tabs)')}
                style={styles.emptyCta}
              >
                <Text style={styles.emptyCtaText}>Browse supplements</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.list}>
              {watchlist.map((item) => {
                const diff = item.latestLowestPrice - item.savedLowestPrice;
                const dropped = diff < -0.01;
                const increased = diff > 0.01;

                return (
                  <Pressable
                    key={`${item.cc}-${item.name}`}
                    onPress={() =>
                      router.push({
                        pathname: '/product',
                        params: { q: item.q, cc: item.cc },
                      })
                    }
                    style={({ pressed }) => [
                      styles.watchCard,
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <ProductTubImage
                      photo={item.photo}
                      size={56}
                      sort={item.sort}
                    />
                    <View style={styles.watchInfo}>
                      <Text style={styles.watchBrand} numberOfLines={1}>
                        {item.brand} · {COUNTRY_META[item.cc].name}
                      </Text>
                      <Text style={styles.watchName} numberOfLines={2}>
                        {item.short || item.name}
                      </Text>
                      <View style={styles.priceLine}>
                        <Text style={styles.watchPrice}>
                          {formatMoney(item.latestLowestPrice, item.cc)}
                        </Text>
                        {dropped ? (
                          <Text style={styles.diffDrop}>
                            ↓ {formatMoney(Math.abs(diff), item.cc)} drop
                          </Text>
                        ) : increased ? (
                          <Text style={styles.diffUp}>
                            ↑ {formatMoney(diff, item.cc)}
                          </Text>
                        ) : (
                          <Text style={styles.diffSame}>
                            Checked {formatEpochMsDate(item.lastCheckedAt, item.cc)}
                          </Text>
                        )}
                      </View>
                    </View>

                    <Pressable
                      onPress={() => removeWatchlistItem(item.name, item.cc)}
                      hitSlop={10}
                      style={styles.removeBtn}
                      accessibilityLabel={`Remove ${item.name} from watchlist`}
                    >
                      <CloseIcon size={16} color={COLORS.soft} />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* Share-sheet / Link tip */}
        <View style={styles.section}>
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>Share-sheet & deep links</Text>
            <Text style={styles.tipText}>
              Copy any supplement link from your browser and tap “Paste” in
              Drop—or share a shopdrop.online link directly into Drop—to check if
              another store is cheaper.
            </Text>
          </View>
        </View>

        {/* Recent Barcode Scans */}
        {scanHistory.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent scans</Text>
            <View style={styles.scanList}>
              {scanHistory.slice(0, 6).map((scan) => (
                <Pressable
                  key={scan.barcode}
                  onPress={() =>
                    router.push({
                      pathname: '/product',
                      params: { q: scan.resolvedQuery, cc: country },
                    })
                  }
                  style={({ pressed }) => [
                    styles.scanRow,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <BarcodeIcon size={18} color={COLORS.soft} />
                  <View style={styles.scanInfo}>
                    <Text style={styles.scanTitle} numberOfLines={1}>
                      {scan.productTitle || scan.resolvedQuery}
                    </Text>
                    <Text style={styles.scanMeta}>
                      Barcode {scan.barcode} · {scan.resolvedQuery}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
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
    lineHeight: 21,
    color: COLORS.soft,
    marginTop: 6,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  actionBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingHorizontal: 16,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnDisabled: {
    opacity: 0.45,
  },
  actionBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.paper,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    height: 42,
  },
  secondaryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  pressed: {
    opacity: 0.78,
  },
  statusMsg: {
    marginTop: 10,
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ok,
  },
  section: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    letterSpacing: -0.4,
    color: COLORS.ink,
    marginBottom: 10,
  },
  emptyBox: {
    backgroundColor: COLORS.mist,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.ink,
  },
  emptyText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.soft,
  },
  emptyCta: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  emptyCtaText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.paper,
  },
  list: {
    gap: 10,
  },
  watchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADII.md,
    padding: 12,
    backgroundColor: COLORS.paper,
  },
  cardPressed: {
    backgroundColor: COLORS.mist,
  },
  watchInfo: {
    flex: 1,
  },
  watchBrand: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  watchName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.ink,
    marginTop: 2,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 4,
  },
  watchPrice: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  diffDrop: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.ok,
    fontVariant: ['tabular-nums'],
  },
  diffUp: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.warn,
    fontVariant: ['tabular-nums'],
  },
  diffSame: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
  },
  removeBtn: {
    padding: 6,
  },
  tipCard: {
    backgroundColor: COLORS.mist,
    borderRadius: RADII.md,
    padding: 14,
    gap: 4,
  },
  tipTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.ink,
  },
  tipText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.soft,
  },
  scanList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  scanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  scanInfo: {
    flex: 1,
  },
  scanTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  scanMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 2,
  },
});
