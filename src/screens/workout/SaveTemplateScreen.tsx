import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { WorkoutExercise } from '../../types';
import { saveWorkoutTemplate } from '../../storage/workoutRepo';

export function SaveTemplateScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const exercises: WorkoutExercise[] = route.params.exercises;
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const valid = name.trim().length > 0;

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    await saveWorkoutTemplate(name.trim(), exercises);
    setSaving(false);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Save as template</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.content}>
        <Text style={styles.label}>Template name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Push day"
          placeholderTextColor={colors.textTertiary}
          autoFocus
        />

        <Text style={styles.summary}>
          {exercises.length} exercise{exercises.length === 1 ? '' : 's'} will be saved, with each exercise's target
          reps and weight. You can start a new workout from this template any time from Workouts → Templates.
        </Text>
      </View>

      <View style={styles.footer}>
        <Button title="Save template" fullWidth size="lg" loading={saving} disabled={!valid} onPress={save} />
      </View>
    </SafeAreaView>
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
    content: { padding: spacing.lg },
    label: { ...typography.smallMedium, color: colors.textSecondary, marginBottom: spacing.sm },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingVertical: 12,
      paddingHorizontal: spacing.md,
      color: colors.textPrimary,
      ...typography.body,
      backgroundColor: colors.surface,
    },
    summary: { ...typography.small, color: colors.textTertiary, marginTop: spacing.lg, lineHeight: 19 },
    footer: {
      padding: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  });
}
