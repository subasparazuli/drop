import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  type BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useIsFocused, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DropHeader } from '@/components/DropHeader';
import { BarcodeIcon, TorchIcon } from '@/components/DropIcons';
import { useDrop } from '@/context/DropContext';
import { lookupBarcode } from '@/lib/api';
import { COLORS, FONTS, RADII, SPACING } from '@/lib/theme';
import type { BarcodeLookupResult } from '@/lib/types';

export default function ScanScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { country, recordScan, recordSearch } = useDrop();
  const [permission, requestPermission] = useCameraPermissions();

  const [torch, setTorch] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [lookupResult, setLookupResult] = useState<BarcodeLookupResult | null>(
    null
  );
  const [queryOverride, setQueryOverride] = useState('');

  const handleBarcodeLookup = async (barcode: string) => {
    const clean = barcode.trim();
    if (!clean || lookingUp) return;

    setLookingUp(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const result = await lookupBarcode(clean);
      setLookupResult(result);
      setQueryOverride(result.suggestedQuery);
    } finally {
      setLookingUp(false);
    }
  };

  const onBarcodeScanned = (event: BarcodeScanningResult) => {
    if (lookingUp || lookupResult) return;
    if (event.data) {
      void handleBarcodeLookup(event.data);
    }
  };

  const compareOnDrop = () => {
    const q = queryOverride.trim();
    if (!q) return;
    if (lookupResult) {
      recordScan({
        barcode: lookupResult.barcode,
        resolvedQuery: q,
        productTitle: lookupResult.title || q,
        brand: lookupResult.brand,
        scannedAt: Date.now(),
      });
    }
    recordSearch(q);
    router.push({
      pathname: '/product',
      params: { q, cc: country },
    });
  };

  const resetScanner = () => {
    setLookupResult(null);
    setQueryOverride('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DropHeader subtitle="Scan" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.top}>
            <Text style={styles.h1}>Scan tub</Text>
            <Text style={styles.sub}>
              Point at a supplement barcode in-store to compare online prices on
              Drop.
            </Text>
          </View>

          {/* Camera Viewport or Lookup Result */}
          <View style={styles.cameraSection}>
            {lookupResult ? (
              <View style={styles.resultCard}>
                <Text style={styles.resultKicker}>
                  Barcode {lookupResult.barcode}
                </Text>
                {lookupResult.found ? (
                  <>
                    <Text style={styles.resultTitle}>
                      {lookupResult.title || lookupResult.suggestedQuery}
                    </Text>
                    {lookupResult.brand ? (
                      <Text style={styles.resultBrand}>
                        Brand: {lookupResult.brand}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Text style={styles.resultMissing}>
                    Barcode not found in public product databases. Type the
                    supplement name below to compare it on Drop.
                  </Text>
                )}

                <Text style={styles.fieldLabel}>Search query for Drop</Text>
                <TextInput
                  value={queryOverride}
                  onChangeText={setQueryOverride}
                  placeholder="e.g. Optimum Nutrition Gold Standard Whey"
                  placeholderTextColor={COLORS.mutedText}
                  style={styles.input}
                  returnKeyType="search"
                  onSubmitEditing={compareOnDrop}
                />

                <View style={styles.resultActions}>
                  <Pressable
                    onPress={compareOnDrop}
                    disabled={!queryOverride.trim()}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      !queryOverride.trim() && styles.btnDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>
                      Compare prices on Drop
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={resetScanner}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryBtnText}>Scan another</Text>
                  </Pressable>
                </View>
              </View>
            ) : !permission ? (
              <View style={styles.permissionBox}>
                <ActivityIndicator color={COLORS.ink} />
              </View>
            ) : !permission.granted ? (
              <View style={styles.permissionBox}>
                <BarcodeIcon size={34} color={COLORS.ink} />
                <Text style={styles.permTitle}>Camera access needed</Text>
                <Text style={styles.permText}>
                  Allow camera access to scan UPC/EAN barcodes on supplement
                  tubs, or enter a barcode manually below.
                </Text>
                <Pressable
                  onPress={requestPermission}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>Enable camera</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.cameraBox}>
                {isFocused ? (
                  <CameraView
                    style={styles.camera}
                    facing="back"
                    enableTorch={torch}
                    barcodeScannerSettings={{
                      barcodeTypes: [
                        'ean13',
                        'ean8',
                        'upc_a',
                        'upc_e',
                        'code128',
                      ],
                    }}
                    onBarcodeScanned={onBarcodeScanned}
                  />
                ) : null}

                <View style={styles.overlay}>
                  <View style={styles.reticle} />
                  <Pressable
                    onPress={() => setTorch((t) => !t)}
                    style={[styles.torchBtn, torch && styles.torchBtnActive]}
                    accessibilityLabel="Toggle flashlight"
                  >
                    <TorchIcon
                      size={18}
                      color={torch ? COLORS.ink : COLORS.paper}
                    />
                  </Pressable>
                </View>

                {lookingUp ? (
                  <View style={styles.lookupOverlay}>
                    <ActivityIndicator size="large" color={COLORS.paper} />
                    <Text style={styles.lookupOverlayText}>
                      Looking up product…
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {/* Manual Barcode Entry */}
          <View style={styles.manualSection}>
            <Text style={styles.manualTitle}>Or enter barcode manually</Text>
            <View style={styles.manualRow}>
              <TextInput
                value={manualBarcode}
                onChangeText={setManualBarcode}
                placeholder="e.g. 748927024043"
                placeholderTextColor={COLORS.mutedText}
                keyboardType="number-pad"
                style={styles.manualInput}
                onSubmitEditing={() => void handleBarcodeLookup(manualBarcode)}
              />
              <Pressable
                onPress={() => void handleBarcodeLookup(manualBarcode)}
                disabled={!manualBarcode.trim() || lookingUp}
                style={({ pressed }) => [
                  styles.lookupBtn,
                  (!manualBarcode.trim() || lookingUp) && styles.btnDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.lookupBtnText}>Look up</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  flex: {
    flex: 1,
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
  cameraSection: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
  },
  cameraBox: {
    height: 320,
    borderRadius: RADII.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.ink,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticle: {
    width: 240,
    height: 120,
    borderRadius: RADII.md,
    borderWidth: 2,
    borderColor: COLORS.paper,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  torchBtn: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  torchBtnActive: {
    backgroundColor: COLORS.paper,
  },
  lookupOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  lookupOverlayText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.paper,
  },
  permissionBox: {
    backgroundColor: COLORS.mist,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: 10,
  },
  permTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.ink,
  },
  permText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.soft,
    textAlign: 'center',
  },
  resultCard: {
    backgroundColor: COLORS.mist,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    gap: 10,
  },
  resultKicker: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultTitle: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    color: COLORS.ink,
  },
  resultBrand: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.soft,
  },
  resultMissing: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.warn,
  },
  fieldLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.soft,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.paper,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.ink,
  },
  resultActions: {
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    height: 46,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.paper,
  },
  secondaryBtn: {
    backgroundColor: COLORS.paper,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.78,
  },
  manualSection: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.lg,
    gap: 8,
  },
  manualTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.ink,
  },
  manualRow: {
    flexDirection: 'row',
    gap: 8,
  },
  manualInput: {
    flex: 1,
    backgroundColor: COLORS.mist,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    height: 46,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.ink,
  },
  lookupBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingHorizontal: 16,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookupBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.paper,
  },
});
