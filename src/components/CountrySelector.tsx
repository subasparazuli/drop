import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COUNTRY_META } from '@/lib/format';
import { COLORS, FONTS, RADII } from '@/lib/theme';
import type { CountryCode } from '@/lib/types';

interface CountrySelectorProps {
  country: CountryCode;
  onSelect: (cc: CountryCode) => void;
  compact?: boolean;
}

export function CountrySelector({
  country,
  onSelect,
  compact = false,
}: CountrySelectorProps) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {(['AU', 'US'] as CountryCode[]).map((cc) => {
        const active = cc === country;
        return (
          <Pressable
            key={cc}
            onPress={() => onSelect(cc)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.pill,
              compact && styles.pillCompact,
              active ? styles.pillActive : styles.pillIdle,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.label,
                compact && styles.labelCompact,
                active ? styles.labelActive : styles.labelIdle,
              ]}
            >
              {compact ? cc : COUNTRY_META[cc].name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  pillCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillActive: {
    backgroundColor: COLORS.ink,
  },
  pillIdle: {
    backgroundColor: COLORS.mist,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  labelCompact: {
    fontSize: 12,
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
