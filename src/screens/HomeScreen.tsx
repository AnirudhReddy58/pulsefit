import React, { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { ProgressRing } from '../components/ProgressRing';
import { ProgressBar } from '../components/ProgressBar';
import { spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { friendlyDateLabel, shiftDate, todayStr, isFutureDate } from '../utils/dates';
import { getFoodEntriesForDate, getFoodEntriesInRange } from '../storage/foodRepo';
import { getWaterTotalForDate, addWaterEntry } from '../storage/waterRepo';
import { getDailyEnergy } from '../services/dailyEnergy';
import { computeLoggingStreak, computeGoalStreak } from '../utils/streaks';
import { useDailySteps } from '../hooks/useDailySteps';
import { getRecentStepDays } from '../storage/stepsRepo';
import { DEFAULT_STEP_GOAL } from '../utils/calorieMath';
import { FoodEntry } from '../types';

interface Props {
  navigation: any;
}

const QUICK_WATER_ML = 250;

export function HomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, dataVersion, bumpDataVersion } = useAppData();
  const [date, setDate] = useState(todayStr());
  const [foods, setFoods] = useState<FoodEntry[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);
  const [stepStreak, setStepStreak] = useState(0);

  const stepGoal = profile?.stepGoal ?? DEFAULT_STEP_GOAL;
  const daily = useDailySteps(stepGoal);

  const load = useCallback(async () => {
    setLoading(true);
    const [f, w, energy] = await Promise.all([
      getFoodEntriesForDate(date),
      getWaterTotalForDate(date),
      // Strength + cardio + circuits, so a run doesn't read as zero here
      // while showing up everywhere else in the app.
      getDailyEnergy(date),
    ]);
    setFoods(f);
    setWaterMl(w);
    setCaloriesBurned(energy.total);
    setLoading(false);
  }, [date]);

  useFocusEffect(
    useCallback(() => {
      load();
      // Streak always reflects today's actual logging history, independent
      // of whatever day the user has scrolled back to view above.
      getFoodEntriesInRange(shiftDate(todayStr(), -60), todayStr()).then((entries) => {
        setStreak(computeLoggingStreak(entries.map((e) => e.date)));
      });
      getRecentStepDays(60).then((days) => {
        setStepStreak(computeGoalStreak(days.map((d) => ({ date: d.date, value: d.steps })), stepGoal));
      });
    }, [load, dataVersion, stepGoal, daily.steps])
  );

  if (!profile) return null;

  const caloriesIn = foods.reduce((s, f) => s + f.calories, 0);
  const proteinG = foods.reduce((s, f) => s + f.proteinG, 0);
  const carbG = foods.reduce((s, f) => s + f.carbG, 0);
  const fatG = foods.reduce((s, f) => s + f.fatG, 0);
  const netCalories = caloriesIn - caloriesBurned;
  const remaining = profile.calorieGoal - netCalories;

  const quickAddWater = async () => {
    await addWaterEntry(date, QUICK_WATER_ML);
    bumpDataVersion();
  };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <View style={styles.header}>
        <View>
          <View style={styles.greetingRow}>
            <Text style={styles.greeting}>Hi {profile.name.split(' ')[0]} 👋</Text>
            {streak > 0 && (
              <TouchableOpacity
                style={styles.streakPill}
                onPress={() => navigation.navigate('ProfileTab', { screen: 'Achievements' })}
              >
                <Ionicons name="flame" size={13} color={colors.accent} />
                <Text style={styles.streakText}>{streak}</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.dateNav}>{friendlyDateLabel(date)}</Text>
        </View>
        <View style={styles.dateArrows}>
          <TouchableOpacity style={styles.arrowBtn} onPress={() => setDate((d) => shiftDate(d, -1))}>
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.arrowBtn}
            disabled={isFutureDate(shiftDate(date, 1))}
            onPress={() => setDate((d) => shiftDate(d, 1))}
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color={isFutureDate(shiftDate(date, 1)) ? colors.textTertiary : colors.textPrimary}
            />
          </TouchableOpacity>
        </View>
      </View>

      <Card style={styles.heroCard}>
        <View style={styles.heroRow}>
          <ProgressRing size={132} strokeWidth={12} progress={netCalories / profile.calorieGoal} color={colors.calorie}>
            <Text style={styles.ringValue}>{Math.max(remaining, 0)}</Text>
            <Text style={styles.ringLabel}>{remaining >= 0 ? 'kcal left' : 'kcal over'}</Text>
          </ProgressRing>
          <View style={styles.heroStats}>
            <HeroStatRow icon="restaurant" label="Food" value={`${caloriesIn} kcal`} color={colors.calorie} />
            <HeroStatRow icon="flame" label="Burned" value={`${caloriesBurned} kcal`} color={colors.accent} />
            <HeroStatRow icon="trophy" label="Goal" value={`${profile.calorieGoal} kcal`} color={colors.textSecondary} />
          </View>
        </View>
      </Card>

      <Card style={styles.stepsCard}>
        <View style={styles.stepsHeader}>
          <View style={styles.stepsTitleRow}>
            <Ionicons name="footsteps" size={18} color={colors.blue} />
            <Text style={styles.cardHeaderText}>Steps</Text>
          </View>
          {stepStreak > 0 && (
            <View style={styles.stepStreakPill}>
              <Ionicons name="flame" size={12} color={colors.accent} />
              <Text style={styles.stepStreakText}>{stepStreak} day{stepStreak === 1 ? '' : 's'}</Text>
            </View>
          )}
        </View>

        <View style={styles.stepsRow}>
          <ProgressRing
            size={104}
            strokeWidth={10}
            progress={daily.steps / stepGoal}
            color={daily.goalMet ? colors.primary : colors.blue}
          >
            <Text style={styles.stepsValue}>{daily.steps.toLocaleString()}</Text>
            <Text style={styles.stepsUnit}>steps</Text>
          </ProgressRing>

          <View style={styles.stepsMeta}>
            <Text style={styles.stepsGoalLabel}>Daily goal</Text>
            <Text style={styles.stepsGoalValue}>{stepGoal.toLocaleString()}</Text>
            <Text style={styles.stepsRemaining}>
              {daily.goalMet
                ? 'Goal reached — nice one'
                : `${Math.max(stepGoal - daily.steps, 0).toLocaleString()} to go`}
            </Text>
            <TouchableOpacity
              style={styles.stepsGoalBtn}
              onPress={() => navigation.navigate('ProfileTab', { screen: 'EditProfile' })}
            >
              <Ionicons name="options-outline" size={13} color={colors.blue} />
              <Text style={styles.stepsGoalBtnText}>Change goal</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Say plainly what the number does and doesn't cover, rather than
            letting a zero or an undercount pass for the truth. */}
        {daily.available === false ? (
          <Text style={styles.stepsNote}>This device has no step sensor, so steps can't be counted here.</Text>
        ) : daily.permission === 'denied' ? (
          <View style={styles.stepsPermRow}>
            <Text style={styles.stepsNote}>
              PulseFit needs activity access to count your steps. Without it this stays at zero.
            </Text>
            <TouchableOpacity style={styles.stepsPermBtn} onPress={() => Linking.openSettings()}>
              <Text style={styles.stepsPermBtnText}>Open settings</Text>
            </TouchableOpacity>
          </View>
        ) : daily.permission === 'granted' && !daily.isComplete ? (
          <Text style={styles.stepsNote}>
            Counts steps while PulseFit is open. Android can't report steps taken with the app closed.
          </Text>
        ) : null}
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <Text style={styles.sectionTitle}>Macros</Text>
        <MacroRow label="Protein" value={proteinG} goal={profile.proteinGoalG} color={colors.protein} />
        <MacroRow label="Carbs" value={carbG} goal={profile.carbGoalG} color={colors.carb} />
        <MacroRow label="Fat" value={fatG} goal={profile.fatGoalG} color={colors.fat} />
      </Card>

      <View style={styles.twoCol}>
        <Card style={styles.halfCard}>
          <View style={styles.cardHeaderRow}>
            <Ionicons name="water" size={18} color={colors.water} />
            <Text style={styles.cardHeaderText}>Water</Text>
          </View>
          <Text style={styles.bigNumber}>
            {(waterMl / 1000).toFixed(2)}
            <Text style={styles.bigNumberUnit}> / {(profile.waterGoalMl / 1000).toFixed(1)} L</Text>
          </Text>
          <ProgressBar progress={waterMl / profile.waterGoalMl} color={colors.water} />
          <TouchableOpacity style={styles.smallAddBtn} onPress={quickAddWater}>
            <Ionicons name="add" size={16} color={colors.blue} />
            <Text style={styles.smallAddText}>{QUICK_WATER_ML} ml</Text>
          </TouchableOpacity>
        </Card>

        <Card style={styles.halfCard}>
          <View style={styles.cardHeaderRow}>
            <Ionicons name="barbell" size={18} color={colors.purple} />
            <Text style={styles.cardHeaderText}>Workout</Text>
          </View>
          <Text style={styles.bigNumber}>{caloriesBurned}</Text>
          <Text style={styles.bigNumberUnit}>kcal burned today</Text>
          <TouchableOpacity
            style={[styles.smallAddBtn, { marginTop: spacing.md }]}
            onPress={() => navigation.navigate('WorkoutsTab', { screen: 'WorkoutHome' })}
          >
            <Ionicons name="play" size={14} color={colors.purple} />
            <Text style={[styles.smallAddText, { color: colors.purple }]}>Start</Text>
          </TouchableOpacity>
        </Card>
      </View>

      <View style={styles.quickActions}>
        <QuickAction
          icon="add-circle"
          label="Log food"
          color={colors.calorie}
          onPress={() => navigation.navigate('DiaryTab', { screen: 'FoodSearch', params: { date } })}
        />
        <QuickAction
          icon="walk-outline"
          label="Track run"
          color={colors.primary}
          onPress={() => navigation.navigate('ActivityTab')}
        />
        <QuickAction
          icon="barbell-outline"
          label="Exercises"
          color={colors.purple}
          onPress={() => navigation.navigate('ExerciseTab')}
        />
        <QuickAction
          icon="scale-outline"
          label="Log weight"
          color={colors.amber}
          onPress={() => navigation.navigate('ProfileTab', { screen: 'ProgressHome' })}
        />
      </View>
    </Screen>
  );
}

function HeroStatRow({ icon, label, value, color }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.heroStatRow}>
      <View style={[styles.heroStatDot, { backgroundColor: color }]} />
      <Text style={styles.heroStatLabel}>{label}</Text>
      <Text style={styles.heroStatValue}>{value}</Text>
    </View>
  );
}

function MacroRow({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={{ marginBottom: spacing.md }}>
      <View style={styles.macroLabelRow}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>
          {Math.round(value)}g <Text style={styles.macroGoal}>/ {goal}g</Text>
        </Text>
      </View>
      <ProgressBar progress={value / goal} color={color} height={7} />
    </View>
  );
}

function QuickAction({ icon, label, color, onPress }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.quickActionIcon, { backgroundColor: `${color}1A` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greeting: { ...typography.h1, color: colors.textPrimary },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: colors.accentLight,
  },
  streakText: { ...typography.tiny, color: colors.accent, fontWeight: '700' },
  dateNav: { ...typography.body, color: colors.textSecondary, marginTop: 2 },
  dateArrows: { flexDirection: 'row', gap: spacing.sm },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroCard: { paddingVertical: spacing.xl },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  ringValue: { ...typography.h1, color: colors.textPrimary },
  ringLabel: { ...typography.small, color: colors.textSecondary },
  heroStats: { flex: 1, marginLeft: spacing.xl, gap: spacing.md },
  heroStatRow: { flexDirection: 'row', alignItems: 'center' },
  heroStatDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
  heroStatLabel: { ...typography.small, color: colors.textSecondary, flex: 1 },
  heroStatValue: { ...typography.smallMedium, color: colors.textPrimary },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  stepsCard: { marginTop: spacing.lg },
  stepsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  stepsTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepStreakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: colors.accentLight,
  },
  stepStreakText: { ...typography.tiny, color: colors.accent, fontWeight: '700' },
  stepsRow: { flexDirection: 'row', alignItems: 'center' },
  stepsValue: { ...typography.h2, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  stepsUnit: { ...typography.small, color: colors.textSecondary },
  stepsMeta: { flex: 1, marginLeft: spacing.xl },
  stepsGoalLabel: { ...typography.tiny, color: colors.textTertiary, textTransform: 'uppercase' },
  stepsGoalValue: { ...typography.h3, color: colors.textPrimary, marginTop: 2, fontVariant: ['tabular-nums'] },
  stepsRemaining: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  stepsGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.blueLight,
  },
  stepsGoalBtnText: { ...typography.smallMedium, color: colors.blue },
  stepsNote: { ...typography.tiny, color: colors.textTertiary, marginTop: spacing.md, lineHeight: 16 },
  stepsPermRow: { alignItems: 'flex-start' },
  stepsPermBtn: {
    marginTop: spacing.sm,
    paddingVertical: 7,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    backgroundColor: colors.blueLight,
  },
  stepsPermBtnText: { ...typography.smallMedium, color: colors.blue },
  macroLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  macroLabel: { ...typography.small, color: colors.textSecondary },
  macroValue: { ...typography.smallMedium, color: colors.textPrimary },
  macroGoal: { color: colors.textTertiary, fontWeight: '400' },
  twoCol: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  halfCard: { flex: 1 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  cardHeaderText: { ...typography.smallMedium, color: colors.textSecondary },
  bigNumber: { ...typography.h1, color: colors.textPrimary, marginBottom: 2 },
  bigNumberUnit: { ...typography.small, color: colors.textSecondary },
  smallAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.blueLight,
    gap: 4,
  },
  smallAddText: { ...typography.smallMedium, color: colors.blue },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl },
  quickAction: { alignItems: 'center', gap: spacing.sm, flex: 1 },
  quickActionIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  quickActionLabel: { ...typography.small, color: colors.textSecondary },
  });
}
