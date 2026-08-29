import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ActivityLevel, Gender, Goal, UserProfile } from '../types';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { Button } from '../components/Button';
import {
  ACTIVITY_LABELS,
  calculateCalorieGoal,
  calculateMacroGoals,
  calculateWaterGoalMl,
  DEFAULT_STEP_GOAL,
} from '../utils/calorieMath';
import { useAppData } from '../context/AppDataContext';

const ACTIVITY_OPTIONS: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];
const STEPS = ['Basics', 'Body stats', 'Activity', 'Goal', 'Summary'];

export function OnboardingScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { setProfile } = useAppData();
  const [step, setStep] = useState(0);

  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('25');
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('70');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<Goal>('lose');
  const [rate, setRate] = useState(0.5);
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

  const canProceed = (): boolean => {
    if (step === 0) return name.trim().length > 0;
    if (step === 1) return ageNum > 0 && heightNum > 0 && weightNum > 0;
    return true;
  };

  const finish = async () => {
    if (!computed) return;
    setSaving(true);
    const profile: UserProfile = {
      name: name.trim(),
      gender,
      age: ageNum,
      heightCm: heightNum,
      weightKg: weightNum,
      activityLevel,
      goal,
      goalRateKgPerWeek: goal === 'maintain' ? 0 : rate,
      units: 'metric',
      calorieGoal: computed.calorieGoal,
      proteinGoalG: computed.proteinG,
      carbGoalG: computed.carbG,
      fatGoalG: computed.fatG,
      waterGoalMl: computed.waterGoalMl,
      stepGoal: DEFAULT_STEP_GOAL,
      onboarded: true,
      createdAt: new Date().toISOString(),
    };
    await setProfile(profile);
    setSaving(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          {step > 0 ? (
            <TouchableOpacity onPress={() => setStep((s) => s - 1)} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          ) : (
            <View style={styles.backBtn} />
          )}
          <View style={styles.dots}>
            {STEPS.map((_, i) => (
              <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
            ))}
          </View>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.content}>
          {step === 0 && (
            <View>
              <Text style={styles.title}>Welcome to PulseFit</Text>
              <Text style={styles.subtitle}>Let's set up your profile so we can personalize your goals.</Text>
              <Text style={styles.label}>What should we call you?</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.textTertiary}
                style={styles.input}
              />
              <Text style={styles.label}>Gender</Text>
              <View style={styles.row}>
                {(['male', 'female'] as Gender[]).map((g) => (
                  <SelectPill key={g} label={g === 'male' ? 'Male' : 'Female'} active={gender === g} onPress={() => setGender(g)} />
                ))}
              </View>
            </View>
          )}

          {step === 1 && (
            <View>
              <Text style={styles.title}>Your body stats</Text>
              <Text style={styles.subtitle}>Used to calculate your calorie and macro targets (Mifflin-St Jeor formula).</Text>
              <Text style={styles.label}>Age</Text>
              <TextInput value={age} onChangeText={setAge} keyboardType="number-pad" style={styles.input} />
              <Text style={styles.label}>Height (cm)</Text>
              <TextInput value={heightCm} onChangeText={setHeightCm} keyboardType="decimal-pad" style={styles.input} />
              <Text style={styles.label}>Current weight (kg)</Text>
              <TextInput value={weightKg} onChangeText={setWeightKg} keyboardType="decimal-pad" style={styles.input} />
            </View>
          )}

          {step === 2 && (
            <View>
              <Text style={styles.title}>Activity level</Text>
              <Text style={styles.subtitle}>How active are you outside of workouts you log?</Text>
              {ACTIVITY_OPTIONS.map((a) => (
                <TouchableOpacity
                  key={a}
                  style={[styles.optionRow, activityLevel === a && styles.optionRowActive]}
                  onPress={() => setActivityLevel(a)}
                >
                  <Text style={[styles.optionText, activityLevel === a && styles.optionTextActive]}>
                    {ACTIVITY_LABELS[a]}
                  </Text>
                  {activityLevel === a && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {step === 3 && (
            <View>
              <Text style={styles.title}>What's your goal?</Text>
              <View style={styles.row}>
                <SelectPill label="Lose fat" active={goal === 'lose'} onPress={() => setGoal('lose')} />
                <SelectPill label="Maintain" active={goal === 'maintain'} onPress={() => setGoal('maintain')} />
                <SelectPill label="Gain muscle" active={goal === 'gain'} onPress={() => setGoal('gain')} />
              </View>
              {goal !== 'maintain' && (
                <View style={{ marginTop: spacing.lg }}>
                  <Text style={styles.label}>
                    Target pace: {goal === 'lose' ? '-' : '+'}
                    {rate} kg / week
                  </Text>
                  <View style={styles.row}>
                    {[0.25, 0.5, 0.75].map((r) => (
                      <SelectPill key={r} label={`${r} kg/wk`} active={rate === r} onPress={() => setRate(r)} />
                    ))}
                  </View>
                  <Text style={styles.hint}>
                    {goal === 'lose' ? '0.5 kg/week is a sustainable, evidence-backed default.' : '0.25-0.5 kg/week minimizes fat gain while building muscle.'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {step === 4 && computed && (
            <View>
              <Text style={styles.title}>Your daily targets</Text>
              <Text style={styles.subtitle}>You can fine-tune these anytime in Profile.</Text>
              <View style={styles.summaryGrid}>
                <SummaryStat label="Calories" value={`${computed.calorieGoal}`} unit="kcal" color={colors.calorie} />
                <SummaryStat label="Protein" value={`${computed.proteinG}`} unit="g" color={colors.protein} />
                <SummaryStat label="Carbs" value={`${computed.carbG}`} unit="g" color={colors.carb} />
                <SummaryStat label="Fat" value={`${computed.fatG}`} unit="g" color={colors.fat} />
                <SummaryStat label="Water" value={`${(computed.waterGoalMl / 1000).toFixed(1)}`} unit="L" color={colors.water} />
              </View>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          {step < STEPS.length - 1 ? (
            <Button
              title="Continue"
              fullWidth
              size="lg"
              disabled={!canProceed()}
              onPress={() => setStep((s) => s + 1)}
            />
          ) : (
            <Button title="Start tracking" fullWidth size="lg" loading={saving} onPress={finish} />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SelectPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <TouchableOpacity style={[styles.pill, active && styles.pillActive]} onPress={onPress}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function SummaryStat({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.summaryCard}>
      <View style={[styles.summaryDot, { backgroundColor: color }]} />
      <Text style={styles.summaryValue}>
        {value}
        <Text style={styles.summaryUnit}> {unit}</Text>
      </Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.primary, width: 20 },
  content: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xl },
  label: { ...typography.smallMedium, color: colors.textSecondary, marginBottom: spacing.sm, marginTop: spacing.lg },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  pillText: { ...typography.bodyMedium, color: colors.textSecondary },
  pillTextActive: { color: colors.primaryDark },
  hint: { ...typography.small, color: colors.textTertiary, marginTop: spacing.md },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  optionRowActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionText: { ...typography.body, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  optionTextActive: { color: colors.primaryDark, fontWeight: '600' },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  summaryCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryDot: { width: 10, height: 10, borderRadius: 5, marginBottom: spacing.sm },
  summaryValue: { ...typography.h1, color: colors.textPrimary },
  summaryUnit: { ...typography.small, color: colors.textSecondary },
  summaryLabel: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  footer: { padding: spacing.lg },
  });
}
