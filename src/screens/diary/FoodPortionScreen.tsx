import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { MealType } from '../../types';
import { addFoodEntry } from '../../storage/foodRepo';
import { useAppData } from '../../context/AppDataContext';

const MEAL_OPTIONS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

const QUICK_QTY = [0.5, 1, 1.5, 2, 3];

export function FoodPortionScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { date, mealType: initialMealType, food } = route.params;
  const { bumpDataVersion } = useAppData();
  const [quantity, setQuantity] = useState(1);
  const [mealType, setMealType] = useState<MealType>(initialMealType ?? 'breakfast');
  const [saving, setSaving] = useState(false);

  const scaled = {
    calories: Math.round(food.calories * quantity),
    proteinG: Math.round(food.proteinG * quantity * 10) / 10,
    carbG: Math.round(food.carbG * quantity * 10) / 10,
    fatG: Math.round(food.fatG * quantity * 10) / 10,
  };

  const save = async () => {
    setSaving(true);
    await addFoodEntry({
      date,
      mealType,
      name: food.name,
      brand: food.brand,
      quantity,
      servingLabel: food.servingLabel,
      source: food.source,
      sourceId: food.sourceId ?? food.id,
      ...scaled,
    });
    bumpDataVersion();
    setSaving(false);
    navigation.pop(2);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add food</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.content}>
        <Text style={styles.foodName}>{food.name}</Text>
        {food.brand ? <Text style={styles.foodBrand}>{food.brand}</Text> : null}

        <Text style={styles.label}>Meal</Text>
        <View style={styles.row}>
          {MEAL_OPTIONS.map((m) => (
            <TouchableOpacity
              key={m.key}
              style={[styles.pill, mealType === m.key && styles.pillActive]}
              onPress={() => setMealType(m.key)}
            >
              <Text style={[styles.pillText, mealType === m.key && styles.pillTextActive]}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Servings ({food.servingLabel})</Text>
        <View style={styles.qtyRow}>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => setQuantity((q) => Math.max(0.25, q - 0.25))}>
            <Ionicons name="remove" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.qtyValue}>{quantity}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => setQuantity((q) => q + 0.25)}>
            <Ionicons name="add" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <View style={styles.row}>
          {QUICK_QTY.map((q) => (
            <TouchableOpacity key={q} style={[styles.pill, quantity === q && styles.pillActive]} onPress={() => setQuantity(q)}>
              <Text style={[styles.pillText, quantity === q && styles.pillTextActive]}>{q}x</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Card style={styles.macroCard}>
          <MacroCell label="Calories" value={`${scaled.calories}`} unit="kcal" color={colors.calorie} />
          <MacroCell label="Protein" value={`${scaled.proteinG}`} unit="g" color={colors.protein} />
          <MacroCell label="Carbs" value={`${scaled.carbG}`} unit="g" color={colors.carb} />
          <MacroCell label="Fat" value={`${scaled.fatG}`} unit="g" color={colors.fat} />
        </Card>
      </View>

      <View style={styles.footer}>
        <Button title="Add to diary" fullWidth size="lg" loading={saving} onPress={save} />
      </View>
    </SafeAreaView>
  );
}

function MacroCell({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.macroCell}>
      <View style={[styles.macroDot, { backgroundColor: color }]} />
      <Text style={styles.macroValue}>{value}</Text>
      <Text style={styles.macroUnit}>{unit}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h3, color: colors.textPrimary },
  content: { flex: 1, padding: spacing.lg },
  foodName: { ...typography.h1, color: colors.textPrimary },
  foodBrand: { ...typography.body, color: colors.textSecondary, marginTop: 2 },
  label: { ...typography.smallMedium, color: colors.textSecondary, marginTop: spacing.xl, marginBottom: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  pillText: { ...typography.smallMedium, color: colors.textSecondary },
  pillTextActive: { color: colors.primaryDark },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginBottom: spacing.md },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: { ...typography.h2, color: colors.textPrimary, minWidth: 50, textAlign: 'center' },
  macroCard: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl },
  macroCell: { alignItems: 'center', flex: 1 },
  macroDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 6 },
  macroValue: { ...typography.h3, color: colors.textPrimary },
  macroUnit: { ...typography.small, color: colors.textTertiary },
  macroLabel: { ...typography.small, color: colors.textSecondary, marginTop: 4 },
  footer: { padding: spacing.lg },
  });
}
