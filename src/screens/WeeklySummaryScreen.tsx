import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { CardioActivity, FoodEntry, WorkoutSession } from '../types';
import { getFoodEntriesInRange } from '../storage/foodRepo';
import { getWorkoutSessions } from '../storage/workoutRepo';
import { getCardioActivities } from '../storage/cardioRepo';
import { shiftDate, todayStr } from '../utils/dates';

interface WeekStats {
  caloriesIn: number;
  caloriesOut: number;
  workoutsCount: number;
  activitiesCount: number;
  distanceKm: number;
}

// Pure aggregation over an already-fetched pool of sessions/activities plus
// a range-scoped batch of food entries -- kept outside the component so it's
// easy to reason about (and call twice, once per week) without re-fetching.
function buildWeekStats(
  start: string,
  end: string,
  foodEntries: FoodEntry[],
  allSessions: WorkoutSession[],
  allCardio: CardioActivity[]
): WeekStats {
  const sessions = allSessions.filter((s) => s.date >= start && s.date <= end);
  const cardio = allCardio.filter((a) => a.date >= start && a.date <= end);
  const caloriesIn = foodEntries.reduce((sum, e) => sum + e.calories, 0);
  const caloriesOut =
    sessions.reduce((sum, s) => sum + s.caloriesBurned, 0) +
    cardio.reduce((sum, a) => sum + a.caloriesBurned, 0);
  const distanceKm = cardio.reduce((sum, a) => sum + a.distanceM, 0) / 1000;

  return {
    caloriesIn,
    caloriesOut,
    workoutsCount: sessions.length,
    activitiesCount: cardio.length,
    distanceKm,
  };
}

function isWeekEmpty(w: WeekStats): boolean {
  return w.caloriesIn === 0 && w.caloriesOut === 0 && w.workoutsCount === 0 && w.activitiesCount === 0;
}

// A plain, non-judgmental delta -- "more calories logged" or "more distance
// covered" isn't inherently good or bad, so this just states the change and
// direction rather than coloring it as an improvement or a setback.
function describeDelta(current: number, previous: number): { text: string; icon: keyof typeof Ionicons.glyphMap } {
  if (previous === 0) {
    return current === 0
      ? { text: 'No data last week', icon: 'remove-outline' }
      : { text: 'No data last week to compare', icon: 'remove-outline' };
  }
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 1) return { text: 'About the same as last week', icon: 'remove-outline' };
  const icon: keyof typeof Ionicons.glyphMap = pct > 0 ? 'arrow-up-outline' : 'arrow-down-outline';
  return { text: `${pct > 0 ? '+' : ''}${pct.toFixed(0)}% vs last week`, icon };
}

export function WeeklySummaryScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion } = useAppData();
  const [thisWeek, setThisWeek] = useState<WeekStats | null>(null);
  const [lastWeek, setLastWeek] = useState<WeekStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const today = todayStr();
    const thisStart = shiftDate(today, -6);
    const lastEnd = shiftDate(today, -7);
    const lastStart = shiftDate(today, -13);

    const [thisFood, lastFood, sessions, cardio] = await Promise.all([
      getFoodEntriesInRange(thisStart, today),
      getFoodEntriesInRange(lastStart, lastEnd),
      getWorkoutSessions(),
      getCardioActivities(),
    ]);

    setThisWeek(buildWeekStats(thisStart, today, thisFood, sessions, cardio));
    setLastWeek(buildWeekStats(lastStart, lastEnd, lastFood, sessions, cardio));
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  const noData = thisWeek && lastWeek && isWeekEmpty(thisWeek) && isWeekEmpty(lastWeek);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Weekly summary</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!loading && noData ? (
          <EmptyState
            icon="calendar-outline"
            title="Not enough data yet"
            subtitle="Log a few more days to see your weekly summary."
          />
        ) : thisWeek && lastWeek ? (
          <>
            <SummaryCard
              icon="restaurant-outline"
              iconColor={colors.calorie}
              title="Calories logged"
              value={`${Math.round(thisWeek.caloriesIn)}`}
              unit="kcal"
              delta={describeDelta(thisWeek.caloriesIn, lastWeek.caloriesIn)}
            />
            <SummaryCard
              icon="flame-outline"
              iconColor={colors.accent}
              title="Calories burned"
              value={`${Math.round(thisWeek.caloriesOut)}`}
              unit="kcal"
              delta={describeDelta(thisWeek.caloriesOut, lastWeek.caloriesOut)}
            />
            <SummaryCard
              icon="barbell-outline"
              iconColor={colors.purple}
              title="Workouts + activities"
              value={`${thisWeek.workoutsCount + thisWeek.activitiesCount}`}
              unit="sessions"
              delta={describeDelta(
                thisWeek.workoutsCount + thisWeek.activitiesCount,
                lastWeek.workoutsCount + lastWeek.activitiesCount
              )}
            />
            <SummaryCard
              icon="navigate-outline"
              iconColor={colors.blue}
              title="Distance covered"
              value={thisWeek.distanceKm.toFixed(1)}
              unit="km"
              delta={describeDelta(thisWeek.distanceKm, lastWeek.distanceKm)}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCard({
  icon,
  iconColor,
  title,
  value,
  unit,
  delta,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  value: string;
  unit: string;
  delta: { text: string; icon: keyof typeof Ionicons.glyphMap };
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <Card style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <Ionicons name={icon} size={18} color={iconColor} />
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      <Text style={styles.value}>
        {value}
        <Text style={styles.unit}> {unit}</Text>
      </Text>
      <View style={styles.deltaRow}>
        <Ionicons name={delta.icon} size={14} color={colors.textSecondary} />
        <Text style={styles.deltaText}>{delta.text}</Text>
      </View>
    </Card>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
    card: { marginBottom: spacing.md },
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
    cardTitle: { ...typography.smallMedium, color: colors.textSecondary },
    value: { ...typography.h1, color: colors.textPrimary },
    unit: { ...typography.small, color: colors.textSecondary },
    deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm },
    deltaText: { ...typography.small, color: colors.textSecondary },
  });
}
