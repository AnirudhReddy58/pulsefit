import React, { useCallback, useEffect, useState } from 'react';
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
import { colors, radius, spacing, typography } from '../../theme/theme';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useActiveWorkout, ActiveWorkout } from '../../hooks/useActiveWorkout';
import { useAppData } from '../../context/AppDataContext';
import { saveWorkoutSession } from '../../storage/workoutRepo';
import { caloriesBurned } from '../../utils/calorieMath';
import { todayStr } from '../../utils/dates';
import { SetEntry } from '../../types';

export function WorkoutActiveScreen({ navigation }: any) {
  const { profile, bumpDataVersion } = useAppData();
  const { getActiveWorkout, updateActiveWorkout, clearActiveWorkout } = useActiveWorkout();
  const [workout, setWorkout] = useState<ActiveWorkout | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [elapsedMin, setElapsedMin] = useState(0);

  const load = useCallback(async () => {
    const w = await getActiveWorkout();
    setWorkout(w);
  }, [getActiveWorkout]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    if (!workout) return;
    const started = new Date(workout.startedAt).getTime();
    const tick = () => setElapsedMin(Math.max(1, Math.round((Date.now() - started) / 60000)));
    tick();
    const interval = setInterval(tick, 15000);
    return () => clearInterval(interval);
  }, [workout?.startedAt]);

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
    const calBurned = caloriesBurned(avgMet, profile.weightKg, elapsedMin);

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
          <Text style={styles.subtitle}>{elapsedMin} min elapsed</Text>
        </View>
        <TouchableOpacity onPress={discardWorkout}>
          <Ionicons name="trash-outline" size={20} color={colors.danger} />
        </TouchableOpacity>
      </View>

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
                    onPress={() => updateSet(exIdx, setIdx, { completed: !set.completed })}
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
        <Button title="Finish workout" fullWidth size="lg" loading={finishing} onPress={finishWorkout} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
});
