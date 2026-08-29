import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Dimensions, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { CardioActivityType } from '../../types';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { isPedometerAvailable, requestPedometerPermission, watchStepCount } from '../../services/pedometer';
import { addCardioActivity } from '../../storage/cardioRepo';
import { useAppData } from '../../context/AppDataContext';
import { caloriesBurned } from '../../utils/calorieMath';
import { estimateActivityMet } from '../../utils/metEstimation';
import { todayStr } from '../../utils/dates';
import { formatDistance, formatDuration, formatPace, totalRouteDistanceM } from '../../utils/geo';
import { RouteMap } from './RouteMap';

const ACTIVITY_LABEL: Record<CardioActivityType, string> = {
  run: 'Run',
  walk: 'Walk',
  cycle: 'Cycle',
};

// MET now comes from the pace actually achieved rather than one fixed value
// per activity -- see utils/metEstimation.ts. A fixed value meant a gentle
// amble and a brisk march burned identically, which is the single biggest
// avoidable error in the estimate.

export function ActivityTrackingScreen({ navigation, route }: any) {
  const type: CardioActivityType = route.params.type;
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, bumpDataVersion } = useAppData();
  const tracking = useLocationTracking();

  const [startedAt] = useState(() => new Date().toISOString());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [steps, setSteps] = useState(0);
  const [pedometerAvailable, setPedometerAvailable] = useState<boolean | null>(null);
  const [finishing, setFinishing] = useState(false);

  const pausedMsRef = useRef(0);
  const pauseStartRef = useRef<number | null>(null);
  const pedometerSubRef = useRef<{ remove: () => void } | null>(null);
  const startedRef = useRef(false);

  // Kick off GPS + step tracking once on mount.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    tracking.start();

    // Android reports the sensor as available but streams nothing until
    // ACTIVITY_RECOGNITION is granted, so ask before subscribing.
    (async () => {
      const available = await isPedometerAvailable();
      if (!available) {
        setPedometerAvailable(false);
        return;
      }
      const grant = await requestPedometerPermission();
      const usable = grant === 'granted';
      setPedometerAvailable(usable);
      if (usable) {
        pedometerSubRef.current = watchStepCount((count) => setSteps(count));
      }
    })();

    return () => {
      pedometerSubRef.current?.remove();
      pedometerSubRef.current = null;
      tracking.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live elapsed-time ticker, same setInterval pattern as
  // WorkoutActiveScreen's elapsedMin, but at 1s resolution since this is a
  // glanceable live stat rather than a minutes-only summary.
  useEffect(() => {
    if (paused) return;
    const startedMs = new Date(startedAt).getTime();
    const tick = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startedMs - pausedMsRef.current) / 1000)));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [paused, startedAt]);

  const maxSpeedMs = type === 'cycle' ? 20 : 8;
  const distanceM = totalRouteDistanceM(tracking.route, maxSpeedMs);
  const avgPaceSecPerKm = distanceM > 0 ? elapsedSec / (distanceM / 1000) : null;

  const togglePause = useCallback(() => {
    if (paused) {
      if (pauseStartRef.current != null) {
        pausedMsRef.current += Date.now() - pauseStartRef.current;
        pauseStartRef.current = null;
      }
      tracking.resume();
      setPaused(false);
    } else {
      pauseStartRef.current = Date.now();
      tracking.pause();
      setPaused(true);
    }
  }, [paused, tracking]);

  const finish = async () => {
    if (!profile || finishing) return;
    setFinishing(true);

    pedometerSubRef.current?.remove();
    pedometerSubRef.current = null;
    const finalRoute = await tracking.stop();

    const finishedAt = new Date().toISOString();
    const finalDurationSec = Math.max(
      0,
      Math.floor((new Date(finishedAt).getTime() - new Date(startedAt).getTime() - pausedMsRef.current) / 1000)
    );
    const finalDistanceM = totalRouteDistanceM(finalRoute, maxSpeedMs);
    const finalAvgPace = finalDistanceM > 0 ? finalDurationSec / (finalDistanceM / 1000) : null;
    const met = estimateActivityMet(type, finalDistanceM, finalDurationSec);
    const calBurned = caloriesBurned(met, profile.weightKg, finalDurationSec / 60);

    await addCardioActivity({
      type,
      date: todayStr(),
      startedAt,
      finishedAt,
      durationSec: finalDurationSec,
      distanceM: finalDistanceM,
      avgPaceSecPerKm: finalAvgPace,
      caloriesBurned: calBurned,
      route: finalRoute,
      steps: pedometerAvailable ? steps : null,
    });

    bumpDataVersion();
    setFinishing(false);
    navigation.navigate('ActivityHome');
  };

  // Closing used to walk straight out and let the unmount cleanup stop
  // tracking, silently binning the run. Anything already recorded now has to
  // be explicitly saved or explicitly thrown away.
  const requestClose = () => {
    const nothingRecorded = elapsedSec < 5 && distanceM < 10;
    if (nothingRecorded) {
      navigation.navigate('ActivityHome');
      return;
    }

    Alert.alert(
      'Finish this activity?',
      `You've tracked ${formatDuration(elapsedSec)} and ${formatDistance(distanceM)}. Discarding can't be undone.`,
      [
        { text: 'Keep tracking', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.navigate('ActivityHome') },
        { text: 'Save', onPress: finish },
      ]
    );
  };

  if (tracking.permissionDenied) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <EmptyState
            icon="location-outline"
            title="Location access needed"
            subtitle="PulseFit needs foreground location permission to track your route. Enable it in Settings to continue."
          />
          <Button
            title="Open Settings"
            onPress={() => Linking.openSettings()}
            style={{ marginTop: spacing.md }}
          />
          <TouchableOpacity onPress={() => navigation.navigate('ActivityHome')} style={{ marginTop: spacing.lg }}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const width = Dimensions.get('window').width - spacing.lg * 2 - spacing.lg * 2;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{ACTIVITY_LABEL[type]}</Text>
        <TouchableOpacity onPress={requestClose}>
          <Ionicons name="close" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Card style={styles.heroCard} raised>
          <Text style={styles.heroLabel}>DURATION</Text>
          <Text style={styles.heroValue}>{formatDuration(elapsedSec)}</Text>
        </Card>

        <View style={styles.statsGrid}>
          <StatTile
            colors={colors}
            icon="navigate-outline"
            label="Distance"
            value={formatDistance(distanceM)}
          />
          <StatTile
            colors={colors}
            icon="speedometer-outline"
            label={type === 'cycle' ? 'Speed' : 'Pace'}
            value={formatPace(avgPaceSecPerKm, type)}
          />
          <StatTile
            colors={colors}
            icon="footsteps-outline"
            label="Steps"
            value={pedometerAvailable === false ? '--' : String(steps)}
          />
        </View>

        {/* Without background permission the recording stops the moment the
            screen locks. Better to warn before the run than to explain a
            missing 8 km afterwards. */}
        {tracking.isTracking && !tracking.tracksInBackground && (
          <View style={styles.warnRow}>
            <Ionicons name="lock-open-outline" size={14} color={colors.amber} />
            <Text style={styles.warnText}>
              Keep this screen open — without background location access, tracking stops when the phone locks.
            </Text>
          </View>
        )}

        <Text style={styles.routeHeading}>Route</Text>
        <RouteMap route={tracking.route} width={width} />

        <View style={styles.actionsRow}>
          <Button
            title={paused ? 'Resume' : 'Pause'}
            variant="outline"
            style={{ flex: 1 }}
            onPress={togglePause}
          />
          <Button
            title="Finish"
            style={{ flex: 1 }}
            loading={finishing}
            onPress={finish}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function StatTile({
  colors,
  icon,
  label,
  value,
}: {
  colors: any;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const styles = getStyles(colors);
  return (
    <View style={styles.statTile}>
      <Ionicons name={icon} size={16} color={colors.textSecondary} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
    cancelText: { ...typography.smallMedium, color: colors.textSecondary },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md,
    },
    title: { ...typography.h1, color: colors.textPrimary },
    content: { flex: 1, paddingHorizontal: spacing.lg },
    heroCard: { alignItems: 'center', marginBottom: spacing.lg },
    heroLabel: { ...typography.tiny, color: colors.textTertiary, textTransform: 'uppercase' },
    heroValue: { ...typography.display, fontSize: 48, color: colors.textPrimary, marginTop: spacing.xs },
    statsGrid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
    statTile: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: spacing.md,
      alignItems: 'center',
      gap: 4,
    },
    statValue: { ...typography.h2, color: colors.textPrimary },
    statLabel: { ...typography.tiny, color: colors.textTertiary, textTransform: 'uppercase' },
    routeHeading: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
    warnRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 6,
      backgroundColor: colors.amberLight,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    warnText: { ...typography.tiny, color: colors.textSecondary, flex: 1, lineHeight: 16 },
    actionsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl, marginBottom: spacing.xl },
  });
}
