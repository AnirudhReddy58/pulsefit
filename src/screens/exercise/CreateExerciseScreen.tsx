import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { addCustomExercise } from '../../storage/customExerciseRepo';

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function CreateExerciseScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [name, setName] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [muscleNames, setMuscleNames] = useState('');
  const [secondaryMuscleNames, setSecondaryMuscleNames] = useState('');
  const [equipmentNames, setEquipmentNames] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const valid = name.trim().length > 0 && description.trim().length > 0;

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    await addCustomExercise({
      name: name.trim(),
      categoryName: categoryName.trim(),
      muscleNames: splitList(muscleNames),
      secondaryMuscleNames: splitList(secondaryMuscleNames),
      equipmentNames: splitList(equipmentNames),
      description: description.trim(),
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
        <Text style={styles.headerTitle}>New exercise</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Bulgarian split squat" />
        <Field label="Category" value={categoryName} onChangeText={setCategoryName} placeholder="e.g. Legs" />
        <Field
          label="Target muscles"
          value={muscleNames}
          onChangeText={setMuscleNames}
          placeholder="e.g. Quadriceps, Glutes"
        />
        <Field
          label="Secondary muscles"
          value={secondaryMuscleNames}
          onChangeText={setSecondaryMuscleNames}
          placeholder="e.g. Hamstrings, Calves"
        />
        <Field
          label="Equipment"
          value={equipmentNames}
          onChangeText={setEquipmentNames}
          placeholder="e.g. Dumbbell, Bench"
        />
        <Field
          label="Instructions"
          value={description}
          onChangeText={setDescription}
          placeholder={'One step per line, e.g.\nStand with the rear foot elevated behind you\nLower until the front thigh is parallel to the floor\nDrive back up through the front heel'}
          multiline
          numberOfLines={6}
          style={{ marginBottom: spacing.xl }}
          inputStyle={styles.multilineInput}
        />
        <Button title="Save exercise" fullWidth size="lg" disabled={!valid} loading={saving} onPress={save} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, style, inputStyle, ...rest }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={[{ marginBottom: spacing.lg }, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...rest}
        placeholderTextColor={colors.textTertiary}
        style={[styles.input, inputStyle]}
      />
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
    multilineInput: {
      minHeight: 120,
      textAlignVertical: 'top',
    },
  });
}
