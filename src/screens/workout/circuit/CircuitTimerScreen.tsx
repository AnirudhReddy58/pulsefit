import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { radius, spacing, typography } from '../../../theme/theme';
import { useTheme } from '../../../theme/ThemeContext';
import { Button } from '../../../components/Button';
import { ProgressBar } from '../../../components/ProgressBar';
import { CircuitExercise } from '../../../types';
import { saveCircuitSession } from '../../../storage/circuitRepo';
import { useAppData } from '../../../context/AppDataContext';
import { caloriesBurned } from '../../../utils/calorieMath';
import { todayStr } from '../../../utils/dates';
import { formatDuration } from '../../../utils/geo';

// Moderate-effort MET estimate for circuit-style training. We don't measure
// intensity per exercise here (no heart rate, no per-move MET lookup), so
// this single figure stands in for the whole session -- 6.0 sits in the
// "moderate calisthenics / circuit training" band most MET tables use, a
// reasonable middle ground between a light bodyweight round and an
// all-out HIIT effort.
const CIRCUIT_MET = 6.0;

interface Segment {
  type: 'work' | 'rest';
  round: number;
  exerciseIndex: number;
  duration: number;
}

function buildSegments(exercises: CircuitExercise[], rounds: number, restSec: number): Segment[] {
  const segments: Segment[] = [];
  for (let round = 1; round <= rounds; round++) {
    exercises.forEach((ex, exerciseIndex) => {
      segments.push({ type: 'work', round, exerciseIndex, duration: Math.max(1, ex.workSec) });
      const isLastInRound = exerciseIndex === exercises.length - 1;
      if (!isLastInRound && restSec > 0) {
        segments.push({ type: 'rest', round, exerciseIndex, duration: restSec });
      }
    });
  }
  return segments;
}

export function CircuitTimerScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, bumpDataVersion } = useAppData();

  const name: string = route.params.name;
  const rounds: number = route.params.rounds;
  const workSec: number = route.params.workSec;
  const restSec: number = route.params.restSec;
  const exercises: CircuitExercise[] = route.params.exercises;

  const [startedAt] = useState(() => new Date().toISOString());
  const [segments] = useState(() => buildSegments(exercises, rounds, restSec));
  const [segIndex, setSegIndex] = useState(0);
  const [remaining, setRemaining] = useState(() => segments[0]?.duration ?? 0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(segments.length === 0);
  const savedRef = useRef(false);

  // Per-second countdown for the current segment. Recreated whenever we
  // move to a new segment or toggle pause, same idea as the interval setup
  // in useRestTimer.
  useEffect(() => {
    if (paused || finished || segIndex >= segments.length) return;
    const interval = setInterval(() => {
      setRemaining((r) => (r <= 1 ? 0 : r - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [segIndex, paused, finished, segments.length]);

  // When a segment's countdown hits zero, advance to the next one (or
  // finish if that was the last). Buzzes on every transition: work -> rest,
  // rest -> next exercise, and the "no rest" case where the last exercise
  // of a round rolls straight into round + 1.
  useEffect(() => {
    if (remaining !== 0 || finished) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const next = segIndex + 1;
    if (next >= segments.length) {
      setFinished(true);
    } else {
      setSegIndex(next);
      setRemaining(segments[next].duration);
    }
  }, [remaining, segIndex, finished, segments]);

  useEffect(() => {
    if (!finished || savedRef.current) return;
    savedRef.current = true;
    completeCircuit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const completeCircuit = async () => {
    const finishedAt = new Date().toISOString();
    const durationSec = Math.max(
      0,
      Math.round((new Date(finishedAt).getTime() - new Date(startedAt).getTime()) / 1000)
    );

    if (profile) {
      const calBurned = caloriesBurned(CIRCUIT_MET, profile.weightKg, durationSec / 60);
      await saveCircuitSession({
        date: todayStr(),
        name,
        exercises,
        rounds,
        restSec,
        durationSec,
        caloriesBurned: calBurned,
        startedAt,
        finishedAt,
      });
      bumpDataVersion();
    }
    navigation.navigate('WorkoutHome');
  };

  const togglePause = () => setPaused((p) => !p);

  const skipSegment = () => {
    if (finished) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const next = segIndex + 1;
    if (next >= segments.length) {
      setFinished(true);
    } else {
      setSegIndex(next);
      setRemaining(segments[next].duration);
    }
  };

  const finishEarly = () => {
    if (finished) return;
    setFinished(true);
  };

  if (finished || segments.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.finishingText}>Saving circuit…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const segment = segments[segIndex];
  const currentExercise = exercises[segment.exerciseIndex];
  const progress = 1 - remaining / segment.duration;
  const isRest = segment.type === 'rest';
  const nextExercise = isRest ? exercises[segments[segIndex + 1]?.exerciseIndex ?? segment.exerciseIndex] : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.circuitName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.roundLabel}>
          Round {segment.round} of {rounds}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={[styles.phasePill, isRest ? styles.phasePillRest : styles.phasePillWork]}>
          <Text style={[styles.phasePillText, isRest ? styles.phasePillTextRest : styles.phasePillTextWork]}>
            {isRest ? 'REST' : 'WORK'}
          </Text>
        </View>

        {isRest ? (
          <>
            <Text style={styles.exerciseName}>Rest</Text>
            {nextExercise && (
              <Text style={styles.upNext} numberOfLines={1}>
                Up next: {nextExercise.exerciseName}
              </Text>
            )}
          </>
        ) : (
          <>
            {currentExercise.imageUrl ? (
              <Image source={{ uri: currentExercise.imageUrl }} style={styles.exerciseImage} resizeMode="cover" />
            ) : (
              <View style={[styles.exerciseImage, styles.exerciseImagePlaceholder]}>
                <Ionicons name="barbell-outline" size={32} color={colors.purple} />
              </View>
            )}
            <Text style={styles.exerciseName} numberOfLines={2}>
              {currentExercise.exerciseName}
            </Text>
          </>
        )}

        <Text style={styles.countdown}>{formatDuration(remaining)}</Text>

        <View style={styles.progressWrap}>
          <ProgressBar progress={progress} color={isRest ? colors.amber : colors.primary} height={8} />
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.controlsRow}>
          <Button
            title={paused ? 'Resume' : 'Pause'}
            variant="outline"
            style={{ flex: 1 }}
            onPress={togglePause}
          />
          <Button title="Skip" variant="outline" style={{ flex: 1 }} onPress={skipSegment} />
        </View>
        <Button title="Finish early" variant="ghost" fullWidth onPress={finishEarly} />
      </View>
    </SafeAreaView>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    finishingText: { ...typography.bodyMedium, color: colors.textSecondary },
    header: { alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
    circuitName: { ...typography.h3, color: colors.textPrimary },
    roundLabel: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
    phasePill: {
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      marginBottom: spacing.lg,
    },
    phasePillWork: { backgroundColor: colors.purpleLight },
    phasePillRest: { backgroundColor: colors.surfaceAlt },
    phasePillText: { ...typography.tiny, letterSpacing: 1 },
    phasePillTextWork: { color: colors.purple },
    phasePillTextRest: { color: colors.textSecondary },
    exerciseImage: { width: 96, height: 96, borderRadius: radius.lg, marginBottom: spacing.md },
    exerciseImagePlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purpleLight },
    exerciseName: {
      ...typography.h1,
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    upNext: { ...typography.small, color: colors.textSecondary, marginBottom: spacing.md, textAlign: 'center' },
    countdown: {
      ...typography.display,
      fontSize: 56,
      color: colors.textPrimary,
      marginTop: spacing.lg,
      marginBottom: spacing.lg,
    },
    progressWrap: { width: '100%' },
    footer: {
      padding: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: spacing.sm,
    },
    controlsRow: { flexDirection: 'row', gap: spacing.md },
  });
}
