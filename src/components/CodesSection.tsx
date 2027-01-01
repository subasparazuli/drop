import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { makeVoteKey, useDrop } from '@/context/DropContext';
import { COUNTRY_META } from '@/lib/format';
import {
  describeDiscountCode,
  formatStoreNameFromHost,
  normalizeHost,
} from '@/lib/stores';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';
import type { DiscountCode } from '@/lib/types';
import { CheckIcon, CopyIcon } from './DropIcons';

interface CodesSectionProps {
  relevantHosts?: string[];
  defaultHost?: string;
}

export function CodesSection({
  relevantHosts = [],
  defaultHost = '',
}: CodesSectionProps) {
  const {
    country,
    codes,
    votedCodes,
    handleVoteCode,
    handleSubmitCode,
    observedHosts,
  } = useDrop();

  const [showAllStores, setShowAllStores] = useState(relevantHosts.length === 0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [votingKey, setVotingKey] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [selectedHost, setSelectedHost] = useState(
    defaultHost || relevantHosts[0] || observedHosts[0] || ''
  );
  const [customHost, setCustomHost] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [kind, setKind] = useState<'pct' | 'off'>('pct');
  const [whoInput, setWhoInput] = useState('');
  const [minInput, setMinInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<{
    text: string;
    tone: 'ok' | 'warn';
  } | null>(null);

  const currencySymbol = COUNTRY_META[country].currencySymbol;

  const displayedCodes = useMemo(() => {
    if (showAllStores || relevantHosts.length === 0) return codes;
    const hostSet = new Set(relevantHosts.map(normalizeHost));
    return codes.filter((c) => hostSet.has(normalizeHost(c.host)));
  }, [codes, relevantHosts, showAllStores]);

  const storeChoices = useMemo(() => {
    const merged = [...relevantHosts, ...observedHosts];
    const map = new Map<string, string>();
    for (const h of merged) {
      if (h) map.set(normalizeHost(h), h);
    }
    return Array.from(map.values());
  }, [observedHosts, relevantHosts]);

  const handleCopy = async (item: DiscountCode) => {
    await Clipboard.setStringAsync(item.code);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const key = makeVoteKey(item.host, item.code);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  };

  const handleVote = async (item: DiscountCode, worked: boolean) => {
    const key = makeVoteKey(item.host, item.code);
    setVotingKey(key);
    try {
      await handleVoteCode(item.host, item.code, worked);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // Voting silently fails if offline
    } finally {
      setVotingKey(null);
    }
  };

  const onSubmit = async () => {
    const host = (selectedHost === '__custom__' ? customHost : selectedHost).trim();
    const code = codeInput.trim().toUpperCase();
    const amount = amountInput.trim();

    if (!host || !code || !amount) {
      setFormMessage({
        text: 'Pick a store, enter the code, and enter the discount amount.',
        tone: 'warn',
      });
      return;
    }

    setSubmitting(true);
    setFormMessage(null);
    try {
      const msg = await handleSubmitCode({
        host,
        code,
        amount,
        kind,
        who: whoInput.trim(),
        min: minInput.trim(),
      });
      setFormMessage({ text: msg, tone: 'ok' });
      setCodeInput('');
      setAmountInput('');
      setWhoInput('');
      setMinInput('');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      setFormMessage({
        text: err instanceof Error ? err.message : 'Could not add code.',
        tone: 'warn',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.heading}>Discount codes</Text>
          <Text style={styles.sub}>
            Submitted by shoppers. Drop cannot test codes at checkout.
          </Text>
        </View>
        {relevantHosts.length > 0 ? (
          <Pressable
            onPress={() => setShowAllStores((v) => !v)}
            style={styles.toggleBtn}
          >
            <Text style={styles.toggleBtnText}>
              {showAllStores ? 'This product' : `All (${codes.length})`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {displayedCodes.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No codes listed for these stores yet.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {displayedCodes.map((item) => {
            const key = makeVoteKey(item.host, item.code);
            const copied = copiedKey === key;
            const vote = votedCodes[key];
            const isVoting = votingKey === key;

            return (
              <View key={key} style={styles.codeCard}>
                <View style={styles.codeTopRow}>
                  <View style={styles.codeInfo}>
                    <Text style={styles.storeName}>
                      {formatStoreNameFromHost(item.host)}
                    </Text>
                    <Text style={styles.discountMeta}>
                      {describeDiscountCode(item, currencySymbol)}
                      {item.min != null
                        ? ` · min ${currencySymbol}${item.min.toFixed(0)}`
                        : ''}
                      {item.who ? ` · ${item.who}` : ''}
                    </Text>
                    {item.note ? (
                      <Text style={styles.codeNote}>{item.note}</Text>
                    ) : item.from === 'store' ? (
                      <Text style={styles.codeNote}>
                        Printed on the store’s page
                      </Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={() => handleCopy(item)}
                    style={({ pressed }) => [
                      styles.copyChip,
                      copied && styles.copyChipDone,
                      pressed && styles.pressed,
                    ]}
                  >
                    {copied ? (
                      <CheckIcon size={14} color={COLORS.ok} />
                    ) : (
                      <CopyIcon size={14} color={COLORS.ink} />
                    )}
                    <Text
                      style={[
                        styles.copyChipText,
                        copied && styles.copyChipTextDone,
                      ]}
                    >
                      {copied ? 'Copied' : item.code}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.voteRow}>
                  <Pressable
                    onPress={() => handleVote(item, true)}
                    disabled={isVoting}
                    style={[
                      styles.voteBtn,
                      vote === 'yes' && styles.voteBtnYes,
                    ]}
                  >
                    <Text
                      style={[
                        styles.voteText,
                        vote === 'yes' && styles.voteTextYes,
                      ]}
                    >
                      It worked ({item.yes})
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleVote(item, false)}
                    disabled={isVoting}
                    style={[
                      styles.voteBtn,
                      vote === 'no' && styles.voteBtnNo,
                    ]}
                  >
                    <Text
                      style={[
                        styles.voteText,
                        vote === 'no' && styles.voteTextNo,
                      ]}
                    >
                      Didn’t work ({item.no})
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Pressable
        onPress={() => setShowForm((v) => !v)}
        style={({ pressed }) => [styles.addToggle, pressed && styles.pressed]}
      >
        <Text style={styles.addToggleText}>
          {showForm ? 'Hide code form' : '+ Add a code'}
        </Text>
      </Pressable>

      {showForm ? (
        <View style={styles.form}>
          <Text style={styles.fieldLabel}>Store</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hostChips}
          >
            {storeChoices.map((host) => {
              const active = selectedHost === host;
              return (
                <Pressable
                  key={host}
                  onPress={() => setSelectedHost(host)}
                  style={[styles.hostChip, active && styles.hostChipActive]}
                >
                  <Text
                    style={[
                      styles.hostChipText,
                      active && styles.hostChipTextActive,
                    ]}
                  >
                    {formatStoreNameFromHost(host)}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setSelectedHost('__custom__')}
              style={[
                styles.hostChip,
                selectedHost === '__custom__' && styles.hostChipActive,
              ]}
            >
              <Text
                style={[
                  styles.hostChipText,
                  selectedHost === '__custom__' && styles.hostChipTextActive,
                ]}
              >
                Other store…
              </Text>
            </Pressable>
          </ScrollView>

          {selectedHost === '__custom__' ? (
            <TextInput
              value={customHost}
              onChangeText={setCustomHost}
              placeholder="Store domain (e.g. supps247.com.au)"
              placeholderTextColor={COLORS.mutedText}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          ) : null}

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>Code</Text>
              <TextInput
                value={codeInput}
                onChangeText={setCodeInput}
                placeholder="SAVE10"
                placeholderTextColor={COLORS.mutedText}
                maxLength={20}
                autoCapitalize="characters"
                autoCorrect={false}
                style={styles.input}
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>Takes off</Text>
              <TextInput
                value={amountInput}
                onChangeText={setAmountInput}
                placeholder="10"
                placeholderTextColor={COLORS.mutedText}
                keyboardType="decimal-pad"
                maxLength={6}
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Type</Text>
          <View style={styles.kindRow}>
            {(
              [
                { key: 'pct', label: 'Percent (%)' },
                { key: 'off', label: `Dollars (${currencySymbol})` },
              ] as const
            ).map((opt) => {
              const active = kind === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setKind(opt.key)}
                  style={[styles.kindBtn, active && styles.kindBtnActive]}
                >
                  <Text
                    style={[
                      styles.kindText,
                      active && styles.kindTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>Influencer (optional)</Text>
              <TextInput
                value={whoInput}
                onChangeText={setWhoInput}
                placeholder="Name"
                placeholderTextColor={COLORS.mutedText}
                maxLength={30}
                style={styles.input}
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>Minimum spend</Text>
              <TextInput
                value={minInput}
                onChangeText={setMinInput}
                placeholder="Optional"
                placeholderTextColor={COLORS.mutedText}
                keyboardType="decimal-pad"
                maxLength={6}
                style={styles.input}
              />
            </View>
          </View>

          {formMessage ? (
            <Text
              style={[
                styles.formMsg,
                formMessage.tone === 'ok' ? styles.msgOk : styles.msgWarn,
              ]}
            >
              {formMessage.text}
            </Text>
          ) : null}

          <Pressable
            onPress={onSubmit}
            disabled={submitting}
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && styles.submitBtnPressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.paper} />
            ) : (
              <Text style={styles.submitBtnText}>Submit code</Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  titleBlock: {
    flex: 1,
  },
  heading: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.4,
    color: COLORS.ink,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.soft,
    marginTop: 2,
  },
  toggleBtn: {
    backgroundColor: COLORS.mist,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  toggleBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.ink,
  },
  emptyBox: {
    backgroundColor: COLORS.mist,
    borderRadius: RADII.md,
    padding: 14,
  },
  emptyText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.soft,
  },
  list: {
    gap: 10,
  },
  codeCard: {
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADII.md,
    padding: 14,
    backgroundColor: COLORS.paper,
  },
  codeTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  codeInfo: {
    flex: 1,
  },
  storeName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.ink,
  },
  discountMeta: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
    marginTop: 2,
  },
  codeNote: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 3,
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.mist,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  copyChipDone: {
    backgroundColor: COLORS.okBg,
  },
  copyChipText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.ink,
    letterSpacing: 0.4,
  },
  copyChipTextDone: {
    color: COLORS.ok,
  },
  voteRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  voteBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.mist,
  },
  voteBtnYes: {
    backgroundColor: COLORS.okBg,
  },
  voteBtnNo: {
    backgroundColor: COLORS.warnBg,
  },
  voteText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
    fontVariant: ['tabular-nums'],
  },
  voteTextYes: {
    color: COLORS.ok,
  },
  voteTextNo: {
    color: COLORS.warn,
  },
  addToggle: {
    marginTop: 12,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.mist,
  },
  addToggleText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
  },
  pressed: {
    opacity: 0.78,
  },
  form: {
    marginTop: 12,
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.mist,
    gap: 10,
  },
  fieldLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
  },
  hostChips: {
    gap: 6,
    paddingVertical: 2,
  },
  hostChip: {
    backgroundColor: COLORS.paper,
    borderRadius: RADII.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  hostChipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  hostChipText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.ink,
  },
  hostChipTextActive: {
    color: COLORS.paper,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 4,
  },
  input: {
    backgroundColor: COLORS.paper,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 11,
    paddingVertical: 10,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.ink,
  },
  kindRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kindBtn: {
    flex: 1,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADII.sm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  kindBtnActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  kindText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.ink,
  },
  kindTextActive: {
    color: COLORS.paper,
  },
  formMsg: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  msgOk: {
    color: COLORS.ok,
  },
  msgWarn: {
    color: COLORS.warn,
  },
  submitBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnPressed: {
    backgroundColor: COLORS.inkHover,
  },
  submitBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.paper,
  },
});
