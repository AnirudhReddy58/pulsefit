import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { ProgressRing } from '../components/ProgressRing';
import { ProgressBar } from '../components/ProgressBar';
import { colors, spacing, typography } from '../theme/theme';
import { useAppData } from '../context/AppDataContext';
import { friendlyDateLabel, shiftDate, todayStr, isFutureDate } from '../utils/dates';
import { getFoodEntriesForDate } from '../storage/foodRepo';
import { getWaterTotalForDate, addWaterEntry } from '../storage/waterRepo';
import { getWorkoutSessionsForDate } from '../storage/workoutRepo';
import { FoodEntry } from '../types';

interface Props {
  navigation: any;
}

const QUICK_WATER_ML = 250;

export function HomeScreen({ navigation }: Props) {
  const { profile, dataVersion, bumpDataVersion } = useAppData();
  const [date, setDate] = useState(todayStr());
  const [foods, setFoods] = useState<FoodEntry[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [f, w, sessions] = await Promise.all([
      getFoodEntriesForDate(date),
      getWaterTotalForDate(date),
      getWorkoutSessionsForDate(date),
    ]);
    setFoods(f);
    setWaterMl(w);
    setCaloriesBurned(sessions.reduce((sum, s) => sum + s.caloriesBurned, 0));
    setLoading(false);
  }, [date]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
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
          <Text style={styles.greeting}>Hi {profile.name.split(' ')[0]} 👋</Text>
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
            onPress={() => navigation.navigate('WorkoutsTab', { screen: 'WorkoutStart' })}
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
  return (
    <View style={styles.heroStatRow}>
      <View style={[styles.heroStatDot, { backgroundColor: color }]} />
      <Text style={styles.heroStatLabel}>{label}</Text>
      <Text style={styles.heroStatValue}>{value}</Text>
    </View>
  );
}

function MacroRow({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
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
  return (
    <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.quickActionIcon, { backgroundColor: `${color}1A` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  greeting: { ...typography.h1, color: colors.textPrimary },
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
