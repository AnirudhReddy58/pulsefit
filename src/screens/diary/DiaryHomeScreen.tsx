import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { useAppData } from '../../context/AppDataContext';
import { friendlyDateLabel, isFutureDate, shiftDate, todayStr } from '../../utils/dates';
import { deleteFoodEntry, getFoodEntriesForDate } from '../../storage/foodRepo';
import { addWaterEntry, deleteWaterEntry, getWaterEntriesForDate } from '../../storage/waterRepo';
import { FoodEntry, MealType, WaterEntry } from '../../types';

const MEAL_TYPES: { key: MealType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: 'sunny-outline' },
  { key: 'lunch', label: 'Lunch', icon: 'partly-sunny-outline' },
  { key: 'dinner', label: 'Dinner', icon: 'moon-outline' },
  { key: 'snack', label: 'Snacks', icon: 'cafe-outline' },
];

const QUICK_WATER_OPTIONS = [150, 250, 500];

export function DiaryHomeScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, dataVersion, bumpDataVersion } = useAppData();
  const [date, setDate] = useState(todayStr());
  const [foods, setFoods] = useState<FoodEntry[]>([]);
  const [water, setWater] = useState<WaterEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [f, w] = await Promise.all([getFoodEntriesForDate(date), getWaterEntriesForDate(date)]);
    setFoods(f);
    setWater(w);
    setLoading(false);
  }, [date]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  if (!profile) return null;

  const totalCalories = foods.reduce((s, f) => s + f.calories, 0);
  const totalWater = water.reduce((s, w) => s + w.amountMl, 0);

  const removeFood = (id: string) => {
    Alert.alert('Remove entry', 'Delete this food entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteFoodEntry(id);
          bumpDataVersion();
        },
      },
    ]);
  };

  const quickAddWater = async (ml: number) => {
    await addWaterEntry(date, ml);
    bumpDataVersion();
  };

  const removeWater = async (id: string) => {
    await deleteWaterEntry(id);
    bumpDataVersion();
  };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <View style={styles.header}>
        <Text style={styles.title}>Diary</Text>
        <View style={styles.dateArrows}>
          <TouchableOpacity style={styles.arrowBtn} onPress={() => setDate((d) => shiftDate(d, -1))}>
            <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.dateLabel}>{friendlyDateLabel(date)}</Text>
          <TouchableOpacity
            style={styles.arrowBtn}
            disabled={isFutureDate(shiftDate(date, 1))}
            onPress={() => setDate((d) => shiftDate(d, 1))}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isFutureDate(shiftDate(date, 1)) ? colors.textTertiary : colors.textPrimary}
            />
          </TouchableOpacity>
        </View>
      </View>

      <Card style={styles.calorieSummary}>
        <View>
          <Text style={styles.calorieValue}>{totalCalories}</Text>
          <Text style={styles.calorieLabel}>of {profile.calorieGoal} kcal</Text>
        </View>
        <View style={{ flex: 1, marginLeft: spacing.lg }}>
          <ProgressBar progress={totalCalories / profile.calorieGoal} color={colors.calorie} height={10} />
        </View>
      </Card>

      {MEAL_TYPES.map((meal) => {
        const entries = foods.filter((f) => f.mealType === meal.key);
        const mealCals = entries.reduce((s, f) => s + f.calories, 0);
        return (
          <Card key={meal.key} style={styles.mealCard}>
            <View style={styles.mealHeader}>
              <View style={styles.mealHeaderLeft}>
                <Ionicons name={meal.icon} size={18} color={colors.textSecondary} />
                <Text style={styles.mealTitle}>{meal.label}</Text>
              </View>
              <View style={styles.mealHeaderRight}>
                {mealCals > 0 && <Text style={styles.mealCals}>{mealCals} kcal</Text>}
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => navigation.navigate('FoodSearch', { date, mealType: meal.key })}
                >
                  <Ionicons name="add" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
            {entries.length === 0 ? (
              <Text style={styles.emptyMeal}>No items logged</Text>
            ) : (
              entries.map((entry) => (
                <TouchableOpacity
                  key={entry.id}
                  style={styles.foodRow}
                  onLongPress={() => removeFood(entry.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.foodName} numberOfLines={1}>
                      {entry.name}
                    </Text>
                    <Text style={styles.foodMeta}>
                      {entry.quantity !== 1 ? `${entry.quantity}x ` : ''}
                      {entry.servingLabel}
                    </Text>
                  </View>
                  <Text style={styles.foodCals}>{Math.round(entry.calories)} kcal</Text>
                  <TouchableOpacity onPress={() => removeFood(entry.id)} style={styles.deleteBtn}>
                    <Ionicons name="close" size={16} color={colors.textTertiary} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))
            )}
          </Card>
        );
      })}

      <Card style={styles.mealCard}>
        <View style={styles.mealHeader}>
          <View style={styles.mealHeaderLeft}>
            <Ionicons name="water" size={18} color={colors.water} />
            <Text style={styles.mealTitle}>Water</Text>
          </View>
          <Text style={styles.mealCals}>
            {(totalWater / 1000).toFixed(2)} / {(profile.waterGoalMl / 1000).toFixed(1)} L
          </Text>
        </View>
        <ProgressBar progress={totalWater / profile.waterGoalMl} color={colors.water} />
        <View style={styles.waterQuickRow}>
          {QUICK_WATER_OPTIONS.map((ml) => (
            <TouchableOpacity key={ml} style={styles.waterQuickBtn} onPress={() => quickAddWater(ml)}>
              <Text style={styles.waterQuickText}>+{ml} ml</Text>
            </TouchableOpacity>
          ))}
        </View>
        {water.length > 0 && (
          <View style={{ marginTop: spacing.md }}>
            {water.map((w) => (
              <View key={w.id} style={styles.waterRow}>
                <Text style={styles.waterRowText}>{w.amountMl} ml</Text>
                <TouchableOpacity onPress={() => removeWater(w.id)}>
                  <Ionicons name="close" size={14} color={colors.textTertiary} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </Card>
    </Screen>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  title: { ...typography.h1, color: colors.textPrimary },
  dateArrows: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dateLabel: { ...typography.smallMedium, color: colors.textSecondary, minWidth: 84, textAlign: 'center' },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  calorieSummary: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  calorieValue: { ...typography.h1, color: colors.textPrimary },
  calorieLabel: { ...typography.small, color: colors.textSecondary },
  mealCard: { marginBottom: spacing.md },
  mealHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mealHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  mealHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mealTitle: { ...typography.h3, color: colors.textPrimary },
  mealCals: { ...typography.smallMedium, color: colors.textSecondary },
  addBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMeal: { ...typography.small, color: colors.textTertiary, marginTop: spacing.md },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  foodName: { ...typography.bodyMedium, color: colors.textPrimary },
  foodMeta: { ...typography.small, color: colors.textTertiary, marginTop: 1 },
  foodCals: { ...typography.smallMedium, color: colors.textPrimary, marginLeft: spacing.sm },
  deleteBtn: { marginLeft: spacing.sm, padding: 4 },
  waterQuickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  waterQuickBtn: {
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.blueLight,
  },
  waterQuickText: { ...typography.smallMedium, color: colors.blue },
  waterRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  waterRowText: { ...typography.small, color: colors.textSecondary },
  });
}
