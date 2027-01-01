import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDrop } from '@/context/DropContext';
import { COLORS, FONTS, SPACING } from '@/lib/theme';
import { CountrySelector } from './CountrySelector';

interface DropHeaderProps {
  subtitle?: string;
}

export function DropHeader({ subtitle }: DropHeaderProps) {
  const { country, setCountry } = useDrop();

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        <Text style={styles.wordmark}>Drop</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <CountrySelector country={country} onSelect={setCountry} compact />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    backgroundColor: COLORS.paper,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  wordmark: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: COLORS.ink,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
  },
});
