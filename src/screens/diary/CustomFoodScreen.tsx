import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { addCustomFood } from '../../storage/foodRepo';

export function CustomFoodScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { date, mealType, prefillName } = route.params ?? {};
  const [name, setName] = useState(prefillName ?? '');
  const [servingLabel, setServingLabel] = useState('1 serving');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [saving, setSaving] = useState(false);

  const valid = name.trim().length > 0 && parseFloat(calories) >= 0;

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    const food = await addCustomFood({
      name: name.trim(),
      servingLabel: servingLabel.trim() || '1 serving',
      calories: parseFloat(calories) || 0,
      proteinG: parseFloat(protein) || 0,
      carbG: parseFloat(carbs) || 0,
      fatG: parseFloat(fat) || 0,
    });
    setSaving(false);
    navigation.replace('FoodPortion', { date, mealType, food });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom food</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label="Food name" value={name} onChangeText={setName} placeholder="e.g. Mom's chicken curry" />
        <Field label="Serving size label" value={servingLabel} onChangeText={setServingLabel} placeholder="e.g. 1 bowl (250 g)" />
        <Field label="Calories (per serving)" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" placeholder="0" />
        <View style={styles.macroRow}>
          <Field label="Protein (g)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="0" style={{ flex: 1 }} />
          <Field label="Carbs (g)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="0" style={{ flex: 1 }} />
          <Field label="Fat (g)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="0" style={{ flex: 1 }} />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button title="Save & continue" fullWidth size="lg" disabled={!valid} loading={saving} onPress={save} />
      </View>
    </SafeAreaView>
  );
}

function Field({ label, style, ...rest }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={[{ marginBottom: spacing.lg }, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...rest} placeholderTextColor={colors.textTertiary} style={styles.input} />
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h3, color: colors.textPrimary },
  content: { padding: spacing.lg },
  label: { ...typography.smallMedium, color: colors.textSecondary, marginBottom: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  macroRow: { flexDirection: 'row', gap: spacing.md },
  footer: { padding: spacing.lg },
  });
}
