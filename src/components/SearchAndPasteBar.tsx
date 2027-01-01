import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  extractUrlFromText,
  filterHomeMatches,
  formatMoney,
  looksLikeUrl,
} from '@/lib/format';
import { COLORS, FONTS, RADII } from '@/lib/theme';
import type { CountryCode, HomeProduct } from '@/lib/types';
import {
  BarcodeIcon,
  ClipboardIcon,
  CloseIcon,
  SearchIcon,
} from './DropIcons';
import { ProductTubImage } from './ProductTubImage';

interface SearchAndPasteBarProps {
  popular: HomeProduct[];
  country: CountryCode;
  recentSearches: string[];
  initialValue?: string;
  onSubmitQuery: (query: string) => void;
  onOpenScanner: () => void;
  onClearRecent?: () => void;
}

export function SearchAndPasteBar({
  popular,
  country,
  recentSearches,
  initialValue = '',
  onSubmitQuery,
  onOpenScanner,
  onClearRecent,
}: SearchAndPasteBarProps) {
  const [value, setValue] = useState(initialValue);
  const [focused, setFocused] = useState(false);
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);

  const matches = useMemo(
    () => filterHomeMatches(popular, value, 5),
    [popular, value]
  );

  const isUrl = useMemo(() => looksLikeUrl(value), [value]);

  const handleSubmit = (raw?: string) => {
    const target = (raw ?? value).trim();
    if (!target) return;
    Keyboard.dismiss();
    setFocused(false);
    onSubmitQuery(target);
  };

  const handlePasteLink = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      const trimmed = text.trim();
      if (!trimmed) {
        setPasteFeedback('Clipboard is empty.');
        setTimeout(() => setPasteFeedback(null), 2200);
        return;
      }
      const extracted = extractUrlFromText(trimmed) ?? trimmed;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setValue(extracted);
      setFocused(false);
      Keyboard.dismiss();
      onSubmitQuery(extracted);
    } catch {
      setPasteFeedback('Could not read clipboard.');
      setTimeout(() => setPasteFeedback(null), 2200);
    }
  };

  const showDropdown =
    focused &&
    (isUrl ||
      matches.length > 0 ||
      (value.trim().length === 0 && recentSearches.length > 0));

  return (
    <View style={styles.wrapper}>
      <View style={styles.bar}>
        <SearchIcon size={18} color={COLORS.soft} />
        <TextInput
          value={value}
          onChangeText={setValue}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 160)}
          onSubmitEditing={() => handleSubmit()}
          placeholder="Search or paste a link"
          placeholderTextColor={COLORS.mutedText}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          accessibilityLabel="Search supplements or paste a store link"
        />

        {value.length > 0 ? (
          <Pressable
            onPress={() => setValue('')}
            hitSlop={8}
            accessibilityLabel="Clear search"
            style={styles.iconBtn}
          >
            <CloseIcon size={16} color={COLORS.soft} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handlePasteLink}
            hitSlop={6}
            accessibilityLabel="Paste store link from clipboard"
            style={({ pressed }) => [styles.pastePill, pressed && styles.pressed]}
          >
            <ClipboardIcon size={13} color={COLORS.ink} />
            <Text style={styles.pasteText}>Paste</Text>
          </Pressable>
        )}

        <View style={styles.divider} />

        <Pressable
          onPress={onOpenScanner}
          hitSlop={8}
          accessibilityLabel="Scan supplement barcode"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <BarcodeIcon size={20} color={COLORS.ink} />
        </Pressable>
      </View>

      {pasteFeedback ? (
        <Text style={styles.feedbackText}>{pasteFeedback}</Text>
      ) : null}

      {showDropdown ? (
        <View style={styles.dropdown}>
          {isUrl ? (
            <Pressable
              onPress={() => handleSubmit(value)}
              style={({ pressed }) => [
                styles.urlActionRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.urlActionCopy}>
                <Text style={styles.urlActionTitle}>Check this store link</Text>
                <Text style={styles.urlActionSub} numberOfLines={1}>
                  {value.trim()}
                </Text>
              </View>
              <Text style={styles.urlActionArrow}>Compare →</Text>
            </Pressable>
          ) : null}

          {matches.length > 0 ? (
            <>
              <Text style={styles.dropdownHeading}>Matches</Text>
              {matches.map((item) => (
                <Pressable
                  key={item.name}
                  onPress={() => handleSubmit(item.q)}
                  style={({ pressed }) => [
                    styles.matchRow,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <ProductTubImage
                    photo={item.photo}
                    size={38}
                    caps={item.caps}
                    sort={item.sort}
                  />
                  <View style={styles.matchText}>
                    <Text style={styles.matchName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.matchMeta}>
                      from {formatMoney(item.from, country)} · {item.stores}{' '}
                      {item.stores === 1 ? 'store' : 'stores'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </>
          ) : null}

          {value.trim().length === 0 && recentSearches.length > 0 ? (
            <>
              <View style={styles.recentHeader}>
                <Text style={styles.dropdownHeading}>Recent</Text>
                {onClearRecent ? (
                  <Pressable onPress={onClearRecent} hitSlop={8}>
                    <Text style={styles.clearRecentText}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>
              {recentSearches.slice(0, 5).map((q) => (
                <Pressable
                  key={q}
                  onPress={() => handleSubmit(q)}
                  style={({ pressed }) => [
                    styles.recentRow,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <SearchIcon size={14} color={COLORS.soft} />
                  <Text style={styles.recentText} numberOfLines={1}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    zIndex: 20,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.mist,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.ink,
    paddingVertical: 8,
  },
  iconBtn: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  pasteText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.ink,
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.key,
  },
  pressed: {
    opacity: 0.72,
  },
  feedbackText: {
    marginTop: 6,
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
  },
  dropdown: {
    marginTop: 6,
    backgroundColor: COLORS.paper,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  dropdownHeading: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  rowPressed: {
    backgroundColor: COLORS.mist,
  },
  matchText: {
    flex: 1,
  },
  matchName: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  matchMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  urlActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  urlActionCopy: {
    flex: 1,
  },
  urlActionTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  urlActionSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 1,
  },
  urlActionArrow: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 14,
  },
  clearRecentText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  recentText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.ink,
  },
});
