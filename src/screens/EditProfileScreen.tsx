import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { Button } from '../components/Button';
import { useAppData } from '../context/AppDataContext';
import { ActivityLevel, Gender, Goal } from '../types';
import {
  ACTIVITY_LABELS,
  calculateCalorieGoal,
  calculateMacroGoals,
  calculateWaterGoalMl,
  DEFAULT_STEP_GOAL,
  STEP_GOAL_PRESETS,
} from '../utils/calorieMath';

const ACTIVITY_OPTIONS: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];

export function EditProfileScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile, setProfile } = useAppData();
  if (!profile) return null;

  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [age, setAge] = useState(String(profile.age));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [goal, setGoal] = useState<Goal>(profile.goal);
  const [rate, setRate] = useState(profile.goalRateKgPerWeek || 0.5);
  const [stepGoal, setStepGoal] = useState(String(profile.stepGoal ?? DEFAULT_STEP_GOAL));
  const [saving, setSaving] = useState(false);

  const ageNum = parseInt(age, 10) || 0;
  const heightNum = parseFloat(heightCm) || 0;
  const weightNum = parseFloat(weightKg) || 0;

  const computed = useMemo(() => {
    if (!ageNum || !heightNum || !weightNum) return null;
    const calorieGoal = calculateCalorieGoal(gender, weightNum, heightNum, ageNum, activityLevel, goal, rate);
    const macros = calculateMacroGoals(calorieGoal, weightNum, goal);
    const waterGoalMl = calculateWaterGoalMl(weightNum);
    return { calorieGoal, ...macros, waterGoalMl };
  }, [gender, weightNum, heightNum, ageNum, activityLevel, goal, rate]);

  const save = async () => {
    if (!computed) return;
    setSaving(true);
    await setProfile({
      ...profile,
      name: name.trim() || profile.name,
      gender,
      age: ageNum,
      heightCm: heightNum,
      weightKg: weightNum,
      activityLevel,
      goal,
      goalRateKgPerWeek: goal === 'maintain' ? 0 : rate,
      calorieGoal: computed.calorieGoal,
      proteinGoalG: computed.proteinG,
      carbGoalG: computed.carbG,
      fatGoalG: computed.fatG,
      waterGoalMl: computed.waterGoalMl,
      // Unlike the other targets this one isn't derived from body stats --
      // it's whatever the user decides to aim for.
      stepGoal: Math.max(0, parseInt(stepGoal, 10) || DEFAULT_STEP_GOAL),
    });
    setSaving(false);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit profile</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Name</Text>
        <TextInput value={name} onChangeText={setName} style={styles.input} />

        <Text style={styles.label}>Gender</Text>
        <View style={styles.row}>
          {(['male', 'female'] as Gender[]).map((g) => (
            <Pill key={g} label={g === 'male' ? 'Male' : 'Female'} active={gender === g} onPress={() => setGender(g)} />
          ))}
        </View>

        <View style={styles.threeCol}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Age</Text>
            <TextInput value={age} onChangeText={setAge} keyboardType="number-pad" style={styles.input} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Height (cm)</Text>
            <TextInput value={heightCm} onChangeText={setHeightCm} keyboardType="decimal-pad" style={styles.input} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Weight (kg)</Text>
            <TextInput value={weightKg} onChangeText={setWeightKg} keyboardType="decimal-pad" style={styles.input} />
          </View>
        </View>

        <Text style={styles.label}>Activity level</Text>
        {ACTIVITY_OPTIONS.map((a) => (
          <TouchableOpacity
            key={a}
            style={[styles.optionRow, activityLevel === a && styles.optionRowActive]}
            onPress={() => setActivityLevel(a)}
          >
            <Text style={[styles.optionText, activityLevel === a && styles.optionTextActive]}>{ACTIVITY_LABELS[a]}</Text>
            {activityLevel === a && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>Goal</Text>
        <View style={styles.row}>
          <Pill label="Lose fat" active={goal === 'lose'} onPress={() => setGoal('lose')} />
          <Pill label="Maintain" active={goal === 'maintain'} onPress={() => setGoal('maintain')} />
          <Pill label="Gain muscle" active={goal === 'gain'} onPress={() => setGoal('gain')} />
        </View>

        {goal !== 'maintain' && (
          <>
            <Text style={styles.label}>Target pace ({goal === 'lose' ? '-' : '+'}{rate} kg/week)</Text>
            <View style={styles.row}>
              {[0.25, 0.5, 0.75].map((r) => (
                <Pill key={r} label={`${r} kg/wk`} active={rate === r} onPress={() => setRate(r)} />
              ))}
            </View>
          </>
        )}

        <Text style={styles.label}>Daily step goal</Text>
        <View style={styles.row}>
          {STEP_GOAL_PRESETS.map((preset) => (
            <Pill
              key={preset}
              label={preset.toLocaleString()}
              active={parseInt(stepGoal, 10) === preset}
              onPress={() => setStepGoal(String(preset))}
            />
          ))}
        </View>
        <TextInput
          style={styles.input}
          value={stepGoal}
          onChangeText={setStepGoal}
          keyboardType="number-pad"
          placeholder="e.g. 10000"
          placeholderTextColor={colors.textTertiary}
        />

        {computed && (
          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>Updated targets</Text>
            <Text style={styles.previewText}>
              {computed.calorieGoal} kcal · P {computed.proteinG}g · C {computed.carbG}g · F {computed.fatG}g · Water{' '}
              {(computed.waterGoalMl / 1000).toFixed(1)}L
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Save changes" fullWidth size="lg" loading={saving} onPress={save} />
      </View>
    </SafeAreaView>
  );
}

function Pill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <TouchableOpacity style={[styles.pill, active && styles.pillActive]} onPress={onPress}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h3, color: colors.textPrimary },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  label: { ...typography.smallMedium, color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  threeCol: { flexDirection: 'row', gap: spacing.md },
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
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  optionRowActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionText: { ...typography.small, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  optionTextActive: { color: colors.primaryDark, fontWeight: '600' },
  previewCard: { backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: spacing.lg, marginTop: spacing.xl },
  previewTitle: { ...typography.smallMedium, color: colors.primaryDark, marginBottom: spacing.xs },
  previewText: { ...typography.small, color: colors.primaryDark },
  footer: { padding: spacing.lg },
  });
}
