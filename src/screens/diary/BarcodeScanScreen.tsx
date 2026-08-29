import React, { useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { lookupBarcode } from '../../services/openFoodFacts';

// Scans a packaged product's barcode and hands the matched food straight to
// the normal portion screen, so a scan lands in the diary the same way a
// search result does.
//
// The lookup itself has existed in openFoodFacts.ts since the start -- there
// was simply no way for a user to reach it, which made barcode support real
// in the codebase and absent in the product.

const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'] as const;

export function BarcodeScanScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { date, mealType } = route.params ?? {};

  const [permission, requestPermission] = useCameraPermissions();
  const [looking, setLooking] = useState(false);
  const [notFound, setNotFound] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The camera fires this repeatedly for the same barcode; without a latch
  // a single product triggers a burst of network lookups.
  const handledRef = useRef(false);

  const onScanned = async ({ data }: { data: string }) => {
    if (handledRef.current || looking) return;
    handledRef.current = true;

    setLooking(true);
    setNotFound(null);
    setError(null);

    try {
      const food = await lookupBarcode(data);
      if (food) {
        navigation.replace('FoodPortion', { date, mealType, food });
        return;
      }
      // Open Food Facts is crowd-sourced, so plenty of real products simply
      // aren't in it -- especially outside Europe. Offer the manual route
      // rather than leaving the user staring at a camera that does nothing.
      setNotFound(data);
    } catch {
      setError('Could not reach the food database. Check your connection and try again.');
    } finally {
      setLooking(false);
    }
  };

  const scanAgain = () => {
    handledRef.current = false;
    setNotFound(null);
    setError(null);
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="Scan barcode" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <Ionicons name="camera-outline" size={40} color={colors.textTertiary} />
          <Text style={styles.permTitle}>Camera access needed</Text>
          <Text style={styles.permBody}>
            PulseFit uses the camera only to read the barcode. No photo is taken, kept, or sent anywhere.
          </Text>
          {permission.canAskAgain ? (
            <Button title="Allow camera" onPress={requestPermission} style={{ marginTop: spacing.lg }} />
          ) : (
            <Button
              title="Open settings"
              variant="outline"
              onPress={() => Linking.openSettings()}
              style={{ marginTop: spacing.lg }}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Scan barcode" onBack={() => navigation.goBack()} />

      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
          onBarcodeScanned={handledRef.current ? undefined : onScanned}
        />
        <View style={styles.reticle} pointerEvents="none" />
        {looking && (
          <View style={styles.overlay}>
            <ActivityIndicator color={colors.white} />
            <Text style={styles.overlayText}>Looking up product…</Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        {notFound ? (
          <>
            <Text style={styles.resultTitle}>Not in the database</Text>
            <Text style={styles.resultBody}>
              Barcode {notFound} isn't in Open Food Facts. You can enter its nutrition once and it'll be saved for
              next time.
            </Text>
            <View style={styles.footerRow}>
              <Button title="Scan again" variant="outline" onPress={scanAgain} style={{ flex: 1 }} />
              <Button
                title="Enter manually"
                onPress={() => navigation.replace('CustomFood', { date, mealType })}
                style={{ flex: 1 }}
              />
            </View>
          </>
        ) : error ? (
          <>
            <Text style={styles.resultTitle}>Lookup failed</Text>
            <Text style={styles.resultBody}>{error}</Text>
            <Button title="Try again" onPress={scanAgain} fullWidth style={{ marginTop: spacing.md }} />
          </>
        ) : (
          <Text style={styles.hint}>Point the camera at the barcode on the packet.</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.backBtn} />
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
    permTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md, textAlign: 'center' },
    permBody: {
      ...typography.small,
      color: colors.textSecondary,
      marginTop: spacing.sm,
      textAlign: 'center',
      lineHeight: 19,
    },
    cameraWrap: {
      flex: 1,
      margin: spacing.lg,
      borderRadius: radius.lg,
      overflow: 'hidden',
      backgroundColor: colors.surfaceAlt,
    },
    reticle: {
      position: 'absolute',
      left: '10%',
      right: '10%',
      top: '32%',
      bottom: '32%',
      borderWidth: 2,
      borderColor: colors.white,
      borderRadius: radius.md,
      opacity: 0.85,
    },
    overlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.55)',
      gap: spacing.sm,
    },
    overlayText: { ...typography.smallMedium, color: colors.white },
    footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
    footerRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    hint: { ...typography.small, color: colors.textSecondary, textAlign: 'center' },
    resultTitle: { ...typography.bodyMedium, color: colors.textPrimary },
    resultBody: { ...typography.small, color: colors.textSecondary, marginTop: 4, lineHeight: 19 },
  });
}
