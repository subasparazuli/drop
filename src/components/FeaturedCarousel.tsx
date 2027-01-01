import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { formatMoney } from '@/lib/format';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';
import type { CountryCode, HomeProduct } from '@/lib/types';
import { ChevronLeftIcon, ChevronRightIcon } from './DropIcons';
import { ProductTubImage } from './ProductTubImage';

interface FeaturedCarouselProps {
  items: HomeProduct[];
  country: CountryCode;
  onSelectProduct: (item: HomeProduct) => void;
}

const CARD_WIDTH = Math.min(Dimensions.get('window').width - 48, 340);
const CARD_GAP = 12;

function FeaturedCard({
  item,
  country,
  onSelect,
}: {
  item: HomeProduct;
  country: CountryCode;
  onSelect: () => void;
}) {
  const sizes = item.sizes ?? [];
  const defaultIdx =
    item.pick >= 0 && item.pick < sizes.length ? item.pick : 0;
  const [sizeState, setSizeState] = useState<{ key: string; idx: number }>({
    key: item.name,
    idx: defaultIdx,
  });

  const sizeIdx = sizeState.key === item.name ? sizeState.idx : defaultIdx;
  const activeSize = sizes[sizeIdx];
  const displayPrice = activeSize ? activeSize.total : item.from;
  const displayPlus = activeSize ? activeSize.plus : false;
  const displayStores = activeSize ? activeSize.stores : item.stores;

  const canDecrement = sizeIdx > 0;
  const canIncrement = sizeIdx < sizes.length - 1;

  return (
    <View style={[styles.card, { width: CARD_WIDTH }]}>
      <Pressable onPress={onSelect} style={styles.imageArea}>
        <ProductTubImage
          photo={item.photo}
          size={146}
          caps={item.caps}
          sort={item.sort}
        />
      </Pressable>

      <Text style={styles.brand} numberOfLines={1}>
        {item.brand}
      </Text>
      <Text style={styles.title} numberOfLines={2}>
        {item.short || item.name}
      </Text>

      <View style={styles.priceRow}>
        <Text style={styles.price}>
          {formatMoney(displayPrice, country)}
          {displayPlus ? '+' : ''}
        </Text>
        <Text style={styles.priceNote}>lowest delivered</Text>
      </View>

      {sizes.length > 1 ? (
        <View style={styles.stepper}>
          <Pressable
            onPress={() =>
              canDecrement &&
              setSizeState({ key: item.name, idx: sizeIdx - 1 })
            }
            disabled={!canDecrement}
            style={[
              styles.stepBtn,
              !canDecrement && styles.stepBtnDisabled,
            ]}
            accessibilityLabel="Previous size"
          >
            <Text
              style={[
                styles.stepBtnText,
                !canDecrement && styles.stepBtnTextDisabled,
              ]}
            >
              −
            </Text>
          </Pressable>
          <Text style={styles.sizeLabel} numberOfLines={1}>
            {activeSize?.label}
          </Text>
          <Pressable
            onPress={() =>
              canIncrement &&
              setSizeState({ key: item.name, idx: sizeIdx + 1 })
            }
            disabled={!canIncrement}
            style={[
              styles.stepBtn,
              !canIncrement && styles.stepBtnDisabled,
            ]}
            accessibilityLabel="Next size"
          >
            <Text
              style={[
                styles.stepBtnText,
                !canIncrement && styles.stepBtnTextDisabled,
              ]}
            >
              +
            </Text>
          </Pressable>
        </View>
      ) : activeSize ? (
        <Text style={styles.singleSize}>{activeSize.label}</Text>
      ) : null}

      <Pressable
        onPress={onSelect}
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
      >
        <Text style={styles.ctaText}>
          Compare {displayStores} {displayStores === 1 ? 'store' : 'stores'}
        </Text>
      </Pressable>
    </View>
  );
}

export function FeaturedCarousel({
  items,
  country,
  onSelectProduct,
}: FeaturedCarouselProps) {
  const listRef = useRef<FlatList<HomeProduct>>(null);
  const [scrollState, setScrollState] = useState<{
    itemsRef: HomeProduct[];
    idx: number;
  }>({ itemsRef: items, idx: 0 });

  const activeIndex = scrollState.itemsRef === items ? scrollState.idx : 0;

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [items]);

  if (items.length === 0) return null;

  const snapInterval = CARD_WIDTH + CARD_GAP;

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, nextIdx));
    setScrollState({ itemsRef: items, idx: clamped });
    listRef.current?.scrollToOffset({
      offset: clamped * snapInterval,
      animated: true,
    });
  };

  return (
    <View style={styles.section}>
      <FlatList
        ref={listRef}
        data={items}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.name}
        snapToInterval={snapInterval}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / snapInterval);
          setScrollState({
            itemsRef: items,
            idx: Math.max(0, Math.min(items.length - 1, idx)),
          });
        }}
        renderItem={({ item }) => (
          <FeaturedCard
            item={item}
            country={country}
            onSelect={() => onSelectProduct(item)}
          />
        )}
      />

      {items.length > 1 ? (
        <View style={styles.controls}>
          <Pressable
            onPress={() => goTo(activeIndex - 1)}
            disabled={activeIndex === 0}
            style={[
              styles.arrowBtn,
              activeIndex === 0 && styles.arrowBtnDisabled,
            ]}
            accessibilityLabel="Previous featured product"
          >
            <ChevronLeftIcon
              size={16}
              color={activeIndex === 0 ? COLORS.disabledText : COLORS.ink}
            />
          </Pressable>

          <Text style={styles.counter}>
            {activeIndex + 1} / {items.length}
          </Text>

          <Pressable
            onPress={() => goTo(activeIndex + 1)}
            disabled={activeIndex === items.length - 1}
            style={[
              styles.arrowBtn,
              activeIndex === items.length - 1 && styles.arrowBtnDisabled,
            ]}
            accessibilityLabel="Next featured product"
          >
            <ChevronRightIcon
              size={16}
              color={
                activeIndex === items.length - 1
                  ? COLORS.disabledText
                  : COLORS.ink
              }
            />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: SPACING.sm,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADII.lg,
    padding: SPACING.md,
  },
  imageArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.md,
    marginBottom: 14,
  },
  brand: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    letterSpacing: -0.4,
    color: COLORS.ink,
    marginTop: 3,
    minHeight: 50,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 6,
  },
  price: {
    fontFamily: FONTS.bold,
    fontSize: 28,
    letterSpacing: -0.8,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  priceNote: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    padding: 4,
  },
  stepBtn: {
    width: 34,
    height: 30,
    borderRadius: 6,
    backgroundColor: COLORS.key,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    backgroundColor: 'transparent',
  },
  stepBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.ink,
  },
  stepBtnTextDisabled: {
    color: COLORS.disabledText,
  },
  sizeLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
    paddingHorizontal: 8,
  },
  singleSize: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 12,
    paddingVertical: 7,
  },
  cta: {
    marginTop: 14,
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPressed: {
    backgroundColor: COLORS.inkHover,
  },
  ctaText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.paper,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 12,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowBtnDisabled: {
    opacity: 0.5,
  },
  counter: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.soft,
    fontVariant: ['tabular-nums'],
  },
});
