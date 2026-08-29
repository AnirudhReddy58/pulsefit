import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { WorkoutSession } from '../../types';
import { getWorkoutSessions } from '../../storage/workoutRepo';
import { useActiveWorkout, ActiveWorkout } from '../../hooks/useActiveWorkout';
import { useAppData } from '../../context/AppDataContext';
import { friendlyDateLabel } from '../../utils/dates';

export function WorkoutHomeScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion } = useAppData();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [active, setActive] = useState<ActiveWorkout | null>(null);
  const [loading, setLoading] = useState(true);
  const { getActiveWorkout, startWorkout } = useActiveWorkout();

  const load = useCallback(async () => {
    setLoading(true);
    const [s, a] = await Promise.all([getWorkoutSessions(), getActiveWorkout()]);
    setSessions(s);
    setActive(a);
    setLoading(false);
  }, [getActiveWorkout]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  const start = async () => {
    if (!active) await startWorkout('Workout');
    navigation.navigate('WorkoutActive');
  };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <View style={styles.header}>
        <Text style={styles.title}>Workouts</Text>
      </View>

      <View style={styles.toolsRow}>
        <ToolTile
          icon="bookmark"
          label="Templates"
          color={colors.purple}
          bg={colors.purpleLight}
          onPress={() => navigation.navigate('WorkoutTemplates')}
        />
        <ToolTile
          icon="trophy"
          label="Records"
          color={colors.amber}
          bg={colors.amberLight}
          onPress={() => navigation.navigate('PersonalRecords')}
        />
        <ToolTile
          icon="flash"
          label="Circuit"
          color={colors.accent}
          bg={colors.accentLight ?? colors.purpleLight}
          onPress={() => navigation.navigate('BuildCircuit')}
        />
      </View>

      {active && active.exercises.length > 0 && (
        <Card style={styles.activeCard} raised>
          <View style={styles.activeRow}>
            <View style={styles.activeDot} />
            <Text style={styles.activeText}>Workout in progress · {active.exercises.length} exercises</Text>
          </View>
          <Button title="Resume" size="sm" onPress={() => navigation.navigate('WorkoutActive')} />
        </Card>
      )}

      <Button
        title="Start new workout"
        icon={<Ionicons name="play" size={16} color={colors.white} />}
        fullWidth
        size="lg"
        onPress={start}
        style={{ marginBottom: spacing.xl }}
      />

      <Text style={styles.sectionTitle}>History</Text>
      {sessions.length === 0 ? (
        <EmptyState
          icon="barbell-outline"
          title="No workouts logged yet"
          subtitle="Start a workout and add exercises from the library to begin tracking."
        />
      ) : (
        sessions.map((session) => (
          <TouchableOpacity
            key={session.id}
            style={styles.sessionCard}
            onPress={() => navigation.navigate('WorkoutDetail', { session })}
          >
            <View style={styles.sessionIcon}>
              <Ionicons name="barbell" size={18} color={colors.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sessionTitle}>{session.name}</Text>
              <Text style={styles.sessionSubtitle}>
                {friendlyDateLabel(session.date)} • {session.exercises.length} exercises • {session.durationMin} min
              </Text>
            </View>
            <Text style={styles.sessionCals}>{session.caloriesBurned} kcal</Text>
          </TouchableOpacity>
        ))
      )}
    </Screen>
  );
}

function ToolTile({
  icon,
  label,
  color,
  bg,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  bg: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <TouchableOpacity style={styles.toolTile} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.toolIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.toolLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  toolsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  toolTile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    gap: 6,
  },
  toolIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolLabel: { ...typography.tiny, color: colors.textSecondary, fontWeight: '600' },
  activeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.purpleLight,
  },
  activeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  activeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.purple },
  activeText: { ...typography.smallMedium, color: colors.purple, flex: 1 },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  sessionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.purpleLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionTitle: { ...typography.bodyMedium, color: colors.textPrimary },
  sessionSubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 1 },
  sessionCals: { ...typography.smallMedium, color: colors.textPrimary },
  });
}
