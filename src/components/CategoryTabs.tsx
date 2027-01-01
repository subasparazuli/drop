import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { CATEGORY_OPTIONS } from '@/lib/format';
import { COLORS, FONTS, RADII } from '@/lib/theme';
import type { CategoryKey } from '@/lib/types';

interface CategoryTabsProps {
  selected: CategoryKey;
  onSelect: (category: CategoryKey) => void;
}

export function CategoryTabs({ selected, onSelect }: CategoryTabsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {CATEGORY_OPTIONS.map((cat) => {
        const active = cat.key === selected;
        return (
          <Pressable
            key={cat.key}
            onPress={() => onSelect(cat.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.tab,
              active ? styles.tabActive : styles.tabIdle,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, active ? styles.labelActive : styles.labelIdle]}>
              {cat.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    paddingVertical: 4,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  tabActive: {
    backgroundColor: COLORS.ink,
  },
  tabIdle: {
    backgroundColor: COLORS.mist,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  labelActive: {
    color: COLORS.paper,
  },
  labelIdle: {
    color: COLORS.inactiveTab,
  },
  pressed: {
    opacity: 0.78,
  },
});
