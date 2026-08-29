import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { WorkoutSession } from '../../types';
import { deleteWorkoutSession } from '../../storage/workoutRepo';
import { useAppData } from '../../context/AppDataContext';
import { friendlyDateLabel } from '../../utils/dates';
import { ShareCard } from '../../components/ShareCard';
import { shareViewAsImage } from '../../utils/shareImage';

export function WorkoutDetailScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const session: WorkoutSession = route.params.session;
  const { bumpDataVersion } = useAppData();
  const shareRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    setSharing(true);
    await shareViewAsImage(shareRef, 'Share workout');
    setSharing(false);
  };

  const remove = () => {
    Alert.alert('Delete workout', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkoutSession(session.id);
          bumpDataVersion();
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{friendlyDateLabel(session.date)}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={share} style={styles.backBtn} disabled={sharing}>
            {sharing ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : (
              <Ionicons name="share-outline" size={20} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={remove} style={styles.backBtn}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Rendered off-screen purely to be captured as a shareable image. */}
      <View style={styles.offscreen} pointerEvents="none">
        <ShareCard
          ref={shareRef}
          title={session.name}
          subtitle="via PulseFit"
          stats={[
            { label: 'Duration', value: `${session.durationMin} min` },
            { label: 'Calories', value: `${session.caloriesBurned} kcal` },
            { label: 'Exercises', value: String(session.exercises.length) },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{session.name}</Text>
        <View style={styles.statsRow}>
          <Stat icon="time-outline" label={`${session.durationMin} min`} />
          <Stat icon="flame-outline" label={`${session.caloriesBurned} kcal`} />
          <Stat icon="barbell-outline" label={`${session.exercises.length} exercises`} />
        </View>

        {session.exercises.map((exercise, i) => (
          <View key={i} style={styles.exerciseCard}>
            <View style={styles.exerciseHeader}>
              {exercise.imageUrl ? (
                <Image source={{ uri: exercise.imageUrl }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbPlaceholder]}>
                  <Ionicons name="barbell-outline" size={16} color={colors.purple} />
                </View>
              )}
              <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
            </View>
            {exercise.sets.map((set, si) => (
              <Text key={si} style={styles.setLine}>
                Set {si + 1}: {set.reps} reps{set.weightKg > 0 ? ` × ${set.weightKg} kg` : ''}{' '}
                {set.completed ? '✓' : ''}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ icon, label }: { icon: any; label: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={16} color={colors.textSecondary} />
      <Text style={styles.statText}>{label}</Text>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  offscreen: { position: 'absolute', top: -9999, left: 0 },
  headerTitle: { ...typography.h3, color: colors.textPrimary },
  content: { padding: spacing.lg },
  title: { ...typography.h1, color: colors.textPrimary },
  statsRow: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md, marginBottom: spacing.xl },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { ...typography.small, color: colors.textSecondary },
  exerciseCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  thumb: { width: 32, height: 32, borderRadius: 8 },
  thumbPlaceholder: { backgroundColor: colors.purpleLight, alignItems: 'center', justifyContent: 'center' },
  exerciseName: { ...typography.bodyMedium, color: colors.textPrimary },
  setLine: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  });
}
