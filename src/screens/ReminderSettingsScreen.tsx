import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { ReminderSettings } from '../types';
import { getReminderSettings, requestNotificationPermission, saveReminderSettings } from '../services/notifications';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ReminderSettingsScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [permissionNote, setPermissionNote] = useState<string | null>(null);

  useEffect(() => {
    getReminderSettings().then(setSettings);
  }, []);

  if (!settings) return null;

  const update = (patch: Partial<ReminderSettings>) => setSettings({ ...settings, ...patch });

  // Only bothers the user for permission when they're actually turning a
  // reminder on -- flipping something off never needs it, and once we've
  // shown the denial note there's no point asking again this session.
  const handleToggle = async (field: keyof ReminderSettings, value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        setPermissionNote('Notifications are turned off for PulseFit in system settings, so reminders won’t appear until you enable them there.');
        return;
      }
      setPermissionNote(null);
    }
    update({ [field]: value } as Partial<ReminderSettings>);
  };

  const setWaterTime = (index: number, value: string) => {
    const next = [...settings.waterTimes];
    next[index] = value;
    update({ waterTimes: next });
  };

  const setMealTime = (index: number, value: string) => {
    const next = [...settings.mealTimes];
    next[index] = value;
    update({ mealTimes: next });
  };

  const toggleDay = (day: number) => {
    const has = settings.workoutReminderDays.includes(day);
    const next = has
      ? settings.workoutReminderDays.filter((d) => d !== day)
      : [...settings.workoutReminderDays, day].sort((a, b) => a - b);
    update({ workoutReminderDays: next });
  };

  const timesValid = (times: string[]) => times.every((t) => TIME_PATTERN.test(t));
  const isValid =
    (!settings.waterEnabled || timesValid(settings.waterTimes)) &&
    (!settings.mealRemindersEnabled || timesValid(settings.mealTimes)) &&
    (!settings.workoutReminderEnabled || TIME_PATTERN.test(settings.workoutReminderTime));

  const save = async () => {
    if (!isValid) return;
    setSaving(true);
    await saveReminderSettings(settings);
    setSaving(false);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reminders</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {permissionNote && (
          <View style={styles.noteBox}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
            <Text style={styles.noteText}>{permissionNote}</Text>
          </View>
        )}

        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Water reminders</Text>
            <Switch
              value={settings.waterEnabled}
              onValueChange={(v) => handleToggle('waterEnabled', v)}
              trackColor={{ true: colors.primary }}
            />
          </View>
          {settings.waterEnabled && (
            <View style={styles.timesRow}>
              {settings.waterTimes.map((t, i) => (
                <TimeField key={i} value={t} onChange={(v) => setWaterTime(i, v)} />
              ))}
            </View>
          )}
        </Card>

        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Meal reminders</Text>
            <Switch
              value={settings.mealRemindersEnabled}
              onValueChange={(v) => handleToggle('mealRemindersEnabled', v)}
              trackColor={{ true: colors.primary }}
            />
          </View>
          {settings.mealRemindersEnabled && (
            <View style={styles.timesRow}>
              {settings.mealTimes.map((t, i) => (
                <TimeField key={i} value={t} onChange={(v) => setMealTime(i, v)} />
              ))}
            </View>
          )}
        </Card>

        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Workout reminder</Text>
            <Switch
              value={settings.workoutReminderEnabled}
              onValueChange={(v) => handleToggle('workoutReminderEnabled', v)}
              trackColor={{ true: colors.primary }}
            />
          </View>
          {settings.workoutReminderEnabled && (
            <>
              <View style={styles.timesRow}>
                <TimeField
                  value={settings.workoutReminderTime}
                  onChange={(v) => update({ workoutReminderTime: v })}
                />
              </View>
              <View style={styles.dayRow}>
                {DAY_LABELS.map((label, day) => {
                  const active = settings.workoutReminderDays.includes(day);
                  return (
                    <TouchableOpacity
                      key={day}
                      style={[styles.dayChip, active && styles.dayChipActive]}
                      onPress={() => toggleDay(day)}
                    >
                      <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </Card>

        {!isValid && (
          <Text style={styles.errorText}>Fix any highlighted time (use 24h HH:mm, e.g. 07:30) before saving.</Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Save" fullWidth size="lg" loading={saving} disabled={!isValid} onPress={save} />
      </View>
    </SafeAreaView>
  );
}

function TimeField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const valid = TIME_PATTERN.test(value);
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder="HH:mm"
      placeholderTextColor={colors.textTertiary}
      keyboardType="numbers-and-punctuation"
      maxLength={5}
      style={[styles.timeInput, !valid && styles.timeInputInvalid]}
    />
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
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
    noteBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      backgroundColor: colors.accentLight,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    noteText: { ...typography.small, color: colors.textPrimary, flex: 1 },
    section: { marginBottom: spacing.lg },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sectionTitle: { ...typography.bodyMedium, color: colors.textPrimary },
    timesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
    timeInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
      color: colors.textPrimary,
      backgroundColor: colors.surfaceAlt,
      minWidth: 76,
      textAlign: 'center',
      ...typography.smallMedium,
    },
    timeInputInvalid: { borderColor: colors.danger },
    dayRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.md },
    dayChip: {
      width: 36,
      height: 36,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
    },
    dayChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    dayChipText: { ...typography.tiny, color: colors.textSecondary },
    dayChipTextActive: { color: colors.primaryDark },
    errorText: { ...typography.small, color: colors.danger, marginTop: spacing.sm },
    footer: { padding: spacing.lg },
  });
}
