import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useActiveWorkout, ActiveWorkout } from '../../hooks/useActiveWorkout';
import { useRestTimer, REST_PRESETS } from '../../hooks/useRestTimer';
import { useAppData } from '../../context/AppDataContext';
import { getWorkoutSessions, saveWorkoutSession, saveWorkoutTemplate } from '../../storage/workoutRepo';
import { computePersonalRecords, isNewPersonalRecord } from '../../utils/personalRecords';
import { strengthSessionCalories } from '../../utils/calorieMath';
import { formatDuration } from '../../utils/geo';
import { todayStr } from '../../utils/dates';
import { PersonalRecord, SetEntry } from '../../types';

export function WorkoutActiveScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, bumpDataVersion } = useAppData();
  const { getActiveWorkout, updateActiveWorkout, clearActiveWorkout } = useActiveWorkout();
  const restTimer = useRestTimer();
  const [workout, setWorkout] = useState<ActiveWorkout | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [elapsedMin, setElapsedMin] = useState(0);
  const [priorRecords, setPriorRecords] = useState<Record<string, PersonalRecord>>({});
  const [newPr, setNewPr] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);

  // Time the workout spent paused, so leaving it open over lunch doesn't get
  // counted as training. Mirrors how cardio tracking already handles it.
  const pausedMsRef = useRef(0);
  const pauseStartRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    const w = await getActiveWorkout();
    setWorkout(w);
  }, [getActiveWorkout]);

  useFocusEffect(
    useCallback(() => {
      load();
      // Snapshot personal records from completed history when the screen
      // gains focus, so a set finished during THIS session compares against
      // what was true before it started (not a moving target).
      getWorkoutSessions().then((sessions) => setPriorRecords(computePersonalRecords(sessions)));
    }, [load])
  );

  useEffect(() => {
    if (!newPr) return;
    const t = setTimeout(() => setNewPr(null), 2800);
    return () => clearTimeout(t);
  }, [newPr]);

  useEffect(() => {
    if (!workout || paused) return;
    const started = new Date(workout.startedAt).getTime();
    const tick = () =>
      setElapsedMin(Math.max(1, Math.round((Date.now() - started - pausedMsRef.current) / 60000)));
    tick();
    const interval = setInterval(tick, 15000);
    return () => clearInterval(interval);
  }, [workout?.startedAt, paused]);

  if (!workout) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <EmptyState icon="barbell-outline" title="No active workout" subtitle="Start one from the Workouts tab." />
      </SafeAreaView>
    );
  }

  const persist = async (next: ActiveWorkout) => {
    setWorkout(next);
    await updateActiveWorkout(next);
  };

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<SetEntry>) => {
    const exercises = [...workout.exercises];
    const sets = [...exercises[exIdx].sets];
    sets[setIdx] = { ...sets[setIdx], ...patch };
    exercises[exIdx] = { ...exercises[exIdx], sets };
    persist({ ...workout, exercises });
  };

  // Marking a set complete kicks off the rest timer and checks it against
  // your history for that exercise; un-marking it does neither (nothing to
  // rest from, and we don't want to falsely "un-PR" anything already saved).
  const toggleSetComplete = (exIdx: number, setIdx: number) => {
    const exercise = workout.exercises[exIdx];
    const set = exercise.sets[setIdx];
    const nowCompleted = !set.completed;
    updateSet(exIdx, setIdx, { completed: nowCompleted });
    if (nowCompleted) {
      restTimer.start();
      if (isNewPersonalRecord(priorRecords, exercise.exerciseId, set.weightKg, set.reps)) {
        setNewPr(exercise.exerciseName);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
  };

  const togglePause = () => {
    if (paused) {
      if (pauseStartRef.current != null) {
        pausedMsRef.current += Date.now() - pauseStartRef.current;
        pauseStartRef.current = null;
      }
      setPaused(false);
    } else {
      pauseStartRef.current = Date.now();
      setPaused(true);
    }
  };

  const cycleRestPreset = () => {
    const idx = REST_PRESETS.indexOf(restTimer.defaultSeconds);
    const next = REST_PRESETS[(idx + 1) % REST_PRESETS.length];
    restTimer.setDefault(next);
  };

  const saveAsTemplate = () => {
    if (workout.exercises.length === 0) {
      Alert.alert('Add an exercise first', 'Add at least one exercise before saving a template.');
      return;
    }
    navigation.navigate('SaveTemplate', { exercises: workout.exercises });
  };

  const addSet = (exIdx: number) => {
    const exercises = [...workout.exercises];
    const lastSet = exercises[exIdx].sets[exercises[exIdx].sets.length - 1];
    exercises[exIdx] = {
      ...exercises[exIdx],
      sets: [...exercises[exIdx].sets, { ...lastSet, completed: false }],
    };
    persist({ ...workout, exercises });
  };

  const removeExercise = (exIdx: number) => {
    const exercises = workout.exercises.filter((_, i) => i !== exIdx);
    persist({ ...workout, exercises });
  };

  const discardWorkout = () => {
    Alert.alert('Discard workout?', 'This will delete all progress in this session.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: async () => {
          await clearActiveWorkout();
          navigation.navigate('WorkoutHome');
        },
      },
    ]);
  };

  const finishWorkout = async () => {
    if (!profile) return;
    if (workout.exercises.length === 0) {
      Alert.alert('Add an exercise first', 'Add at least one exercise before finishing.');
      return;
    }
    setFinishing(true);
    const mets = workout.exercises.map((e) => e.met);
    const avgMet = mets.reduce((a, b) => a + b, 0) / mets.length;
    const completedSets = workout.exercises.reduce(
      (n, e) => n + e.sets.filter((s) => s.completed).length,
      0
    );
    const calBurned = strengthSessionCalories(avgMet, profile.weightKg, elapsedMin, completedSets);

    await saveWorkoutSession({
      date: todayStr(),
      name: workout.name,
      startedAt: workout.startedAt,
      finishedAt: new Date().toISOString(),
      exercises: workout.exercises,
      caloriesBurned: calBurned,
      durationMin: elapsedMin,
    });
    await clearActiveWorkout();
    bumpDataVersion();
    setFinishing(false);
    navigation.navigate('WorkoutHome');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{workout.name}</Text>
          <Text style={styles.subtitle}>
            {elapsedMin} min elapsed{paused ? ' · paused' : ''}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={togglePause} style={styles.headerIconBtn}>
            <Ionicons
              name={paused ? 'play-circle-outline' : 'pause-circle-outline'}
              size={22}
              color={paused ? colors.primary : colors.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.restPresetPill} onPress={cycleRestPreset}>
            <Ionicons name="timer-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.restPresetText}>{restTimer.defaultSeconds}s</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={saveAsTemplate} style={styles.headerIconBtn}>
            <Ionicons name="bookmark-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={discardWorkout} style={styles.headerIconBtn}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>

      {newPr && (
        <View style={styles.prBanner}>
          <Ionicons name="trophy" size={18} color={colors.white} />
          <Text style={styles.prBannerText}>New personal record — {newPr}!</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        {workout.exercises.length === 0 ? (
          <EmptyState
            icon="add-circle-outline"
            title="No exercises yet"
            subtitle="Browse the exercise library and tap 'Add to workout'."
          />
        ) : (
          workout.exercises.map((exercise, exIdx) => (
            <View key={`${exercise.exerciseId}-${exIdx}`} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                {exercise.imageUrl ? (
                  <Image source={{ uri: exercise.imageUrl }} style={styles.exerciseThumb} />
                ) : (
                  <View style={[styles.exerciseThumb, styles.exerciseThumbPlaceholder]}>
                    <Ionicons name="barbell-outline" size={16} color={colors.purple} />
                  </View>
                )}
                <Text style={styles.exerciseName} numberOfLines={1}>
                  {exercise.exerciseName}
                </Text>
                <TouchableOpacity onPress={() => removeExercise(exIdx)}>
                  <Ionicons name="close" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              </View>

              <View style={styles.setHeaderRow}>
                <Text style={[styles.setHeaderText, { flex: 0.6 }]}>Set</Text>
                <Text style={[styles.setHeaderText, { flex: 1 }]}>Reps</Text>
                <Text style={[styles.setHeaderText, { flex: 1 }]}>Weight (kg)</Text>
                <Text style={[styles.setHeaderText, { flex: 0.6, textAlign: 'right' }]}>Done</Text>
              </View>
              {exercise.sets.map((set, setIdx) => (
                <View key={setIdx} style={styles.setRow}>
                  <Text style={[styles.setIndex, { flex: 0.6 }]}>{setIdx + 1}</Text>
                  <TextInput
                    style={[styles.setInput, { flex: 1 }]}
                    keyboardType="number-pad"
                    value={String(set.reps)}
                    onChangeText={(v) => updateSet(exIdx, setIdx, { reps: parseInt(v, 10) || 0 })}
                  />
                  <TextInput
                    style={[styles.setInput, { flex: 1 }]}
                    keyboardType="decimal-pad"
                    value={String(set.weightKg)}
                    onChangeText={(v) => updateSet(exIdx, setIdx, { weightKg: parseFloat(v) || 0 })}
                  />
                  <TouchableOpacity
                    style={{ flex: 0.6, alignItems: 'flex-end' }}
                    onPress={() => toggleSetComplete(exIdx, setIdx)}
                  >
                    <Ionicons
                      name={set.completed ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={set.completed ? colors.primary : colors.textTertiary}
                    />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={styles.addSetBtn} onPress={() => addSet(exIdx)}>
                <Ionicons name="add" size={16} color={colors.purple} />
                <Text style={styles.addSetText}>Add set</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <Button
          title="Add exercise"
          variant="outline"
          fullWidth
          icon={<Ionicons name="add" size={16} color={colors.primary} />}
          onPress={() => navigation.navigate('ExerciseTab', { screen: 'ExerciseLibrary' })}
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>

      <View style={styles.footer}>
        {restTimer.remaining !== null && (
          <View style={styles.restBar}>
            <View style={styles.restInfo}>
              <Ionicons name="timer" size={16} color={colors.primary} />
              <Text style={styles.restTime}>{formatDuration(restTimer.remaining)}</Text>
              <Text style={styles.restLabel}>rest</Text>
            </View>
            <View style={styles.restActions}>
              <TouchableOpacity style={styles.restBtn} onPress={() => restTimer.addTime(-15)}>
                <Text style={styles.restBtnText}>-15s</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.restBtn} onPress={() => restTimer.addTime(15)}>
                <Text style={styles.restBtnText}>+15s</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.restSkipBtn} onPress={restTimer.skip}>
                <Text style={styles.restSkipText}>Skip</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        <Button title="Finish workout" fullWidth size="lg" loading={finishing} onPress={finishWorkout} />
      </View>
    </SafeAreaView>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerIconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  restPresetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  restPresetText: { ...typography.tiny, color: colors.textSecondary, fontWeight: '600' },
  prBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.amber,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  prBannerText: { ...typography.smallMedium, color: colors.white, fontWeight: '700' },
  content: { padding: spacing.lg, paddingBottom: 140 },
  exerciseCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  exerciseThumb: { width: 32, height: 32, borderRadius: 8 },
  exerciseThumbPlaceholder: { backgroundColor: colors.purpleLight, alignItems: 'center', justifyContent: 'center' },
  exerciseName: { ...typography.bodyMedium, color: colors.textPrimary, flex: 1 },
  setHeaderRow: { flexDirection: 'row', marginBottom: spacing.xs },
  setHeaderText: { ...typography.tiny, color: colors.textTertiary, textTransform: 'uppercase' },
  setRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, gap: spacing.sm },
  setIndex: { ...typography.smallMedium, color: colors.textSecondary },
  setInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    textAlign: 'center',
    color: colors.textPrimary,
  },
  addSetBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
  addSetText: { ...typography.smallMedium, color: colors.purple },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  restBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  restInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  restTime: { ...typography.h3, color: colors.textPrimary },
  restLabel: { ...typography.small, color: colors.textTertiary },
  restActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  restBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  restBtnText: { ...typography.tiny, color: colors.textSecondary, fontWeight: '600' },
  restSkipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  restSkipText: { ...typography.tiny, color: colors.white, fontWeight: '700' },
  });
}
