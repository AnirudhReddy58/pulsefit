import React, { useCallback, useState } from 'react';
import { Alert, Dimensions, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { LineChart } from '../components/LineChart';
import { EmptyState } from '../components/EmptyState';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { getWeightLogs, addWeightLog, deleteWeightLog } from '../storage/weightRepo';
import { getWorkoutSessions } from '../storage/workoutRepo';
import { WeightLog, WorkoutSession } from '../types';
import { format, parseISO } from 'date-fns';
import { todayStr } from '../utils/dates';
import { calculateCalorieGoal, calculateMacroGoals, calculateWaterGoalMl } from '../utils/calorieMath';

const { width } = Dimensions.get('window');

export function ProgressScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, dataVersion, bumpDataVersion, setProfile } = useAppData();
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [newWeight, setNewWeight] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [l, s] = await Promise.all([getWeightLogs(), getWorkoutSessions()]);
    setLogs(l);
    setSessions(s);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  if (!profile) return null;

  const chartData = logs.slice(-14).map((l) => ({
    label: format(parseISO(l.date), 'MMM d'),
    value: l.weightKg,
  }));

  const latest = logs[logs.length - 1]?.weightKg;
  const first = logs[0]?.weightKg;
  const change = latest !== undefined && first !== undefined ? latest - first : 0;

  const saveWeight = async () => {
    const w = parseFloat(newWeight);
    if (!w || w <= 0) return;
    setSaving(true);
    await addWeightLog(todayStr(), w);
    setNewWeight('');
    bumpDataVersion();
    setSaving(false);

    // Every daily target is derived from profile weight, so logging a weigh-in
    // without updating it leaves someone who has lost 10 kg still eating and
    // drinking to the numbers they started with. Offer rather than impose:
    // a one-off weigh-in at a friend's house shouldn't silently rewrite goals.
    if (profile && Math.abs(w - profile.weightKg) >= 0.5) {
      Alert.alert(
        'Update your profile weight?',
        `Your profile says ${profile.weightKg} kg. Update it to ${w} kg and recalculate your calorie, macro and water targets?`,
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Update targets',
            onPress: async () => {
              const calorieGoal = calculateCalorieGoal(
                profile.gender,
                w,
                profile.heightCm,
                profile.age,
                profile.activityLevel,
                profile.goal,
                profile.goalRateKgPerWeek
              );
              const macros = calculateMacroGoals(calorieGoal, w, profile.goal);
              await setProfile({
                ...profile,
                weightKg: w,
                calorieGoal,
                proteinGoalG: macros.proteinG,
                carbGoalG: macros.carbG,
                fatGoalG: macros.fatG,
                waterGoalMl: calculateWaterGoalMl(w),
              });
              bumpDataVersion();
            },
          },
        ]
      );
    }
  };

  const workoutsThisWeek = sessions.filter((s) => {
    const d = parseISO(s.date);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    return d >= weekAgo;
  }).length;

  return (
    <Screen>
      <Text style={styles.title}>Progress</Text>

      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{latest?.toFixed(1) ?? '—'}</Text>
          <Text style={styles.statLabel}>Current (kg)</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: change <= 0 ? colors.primary : colors.accent }]}>
            {change === 0 ? '0' : `${change > 0 ? '+' : ''}${change.toFixed(1)}`}
          </Text>
          <Text style={styles.statLabel}>Total change</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{workoutsThisWeek}</Text>
          <Text style={styles.statLabel}>Workouts / wk</Text>
        </Card>
      </View>

      <Card style={{ marginTop: spacing.lg }}>
        <Text style={styles.sectionTitle}>Weight trend</Text>
        {chartData.length > 0 ? (
          <LineChart data={chartData} width={width - spacing.lg * 4} />
        ) : (
          <EmptyState icon="trending-up-outline" title="No entries yet" subtitle="Log your weight to see a trend." />
        )}
        <View style={styles.addRow}>
          <TextInput
            value={newWeight}
            onChangeText={setNewWeight}
            keyboardType="decimal-pad"
            placeholder={`Today's weight (kg)`}
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
          />
          <Button title="Log" onPress={saveWeight} loading={saving} disabled={!newWeight} />
        </View>
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <Text style={styles.sectionTitle}>History</Text>
        {logs.length === 0 ? (
          <Text style={styles.emptyText}>No weigh-ins logged yet.</Text>
        ) : (
          [...logs]
            .reverse()
            .slice(0, 10)
            .map((log) => (
              <View key={log.id} style={styles.historyRow}>
                <Text style={styles.historyDate}>{format(parseISO(log.date), 'EEE, MMM d')}</Text>
                <Text style={styles.historyValue}>{log.weightKg} kg</Text>
                <TouchableOpacity
                  onPress={async () => {
                    await deleteWeightLog(log.id);
                    bumpDataVersion();
                  }}
                >
                  <Ionicons name="close" size={16} color={colors.textTertiary} />
                </TouchableOpacity>
              </View>
            ))
        )}
      </Card>
    </Screen>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.lg },
  statRow: { flexDirection: 'row', gap: spacing.md },
  statCard: { flex: 1, alignItems: 'center' },
  statValue: { ...typography.h2, color: colors.textPrimary },
  statLabel: { ...typography.small, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  addRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, alignItems: 'center' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  emptyText: { ...typography.small, color: colors.textTertiary },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyDate: { ...typography.small, color: colors.textSecondary, flex: 1 },
  historyValue: { ...typography.smallMedium, color: colors.textPrimary, marginRight: spacing.md },
  });
}
