import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../../theme/theme';
import { useTheme } from '../../../theme/ThemeContext';
import { Button } from '../../../components/Button';
import { EmptyState } from '../../../components/EmptyState';
import { CircuitExercise, Exercise } from '../../../types';
import { getCachedExercises, searchExercises } from '../../../storage/exerciseRepo';
import { useAppData } from '../../../context/AppDataContext';

const MIN_ROUNDS = 1;
const MIN_WORK_SEC = 5;
const MIN_REST_SEC = 0;
const WORK_STEP = 5;
const REST_STEP = 5;

export function BuildCircuitScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { profile } = useAppData();

  const [name, setName] = useState('Circuit');
  const [rounds, setRounds] = useState(3);
  const [workSec, setWorkSec] = useState(30);
  const [restSec, setRestSec] = useState(15);

  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Exercise[]>([]);

  useEffect(() => {
    getCachedExercises().then(setAllExercises);
  }, []);

  const results = useMemo(() => searchExercises(allExercises, query, null, null), [allExercises, query]);
  const selectedIds = useMemo(() => new Set(selected.map((e) => e.id)), [selected]);

  const addExercise = (exercise: Exercise) => {
    setSelected((prev) => (prev.some((e) => e.id === exercise.id) ? prev : [...prev, exercise]));
  };

  const removeExercise = (id: string) => {
    setSelected((prev) => prev.filter((e) => e.id !== id));
  };

  const canStart = selected.length > 0 && !!profile;

  const startCircuit = () => {
    if (!canStart) return;
    const exercises: CircuitExercise[] = selected.map((e) => {
      const mainImage = e.images.find((i) => i.isMain) ?? e.images[0];
      return {
        exerciseId: e.id,
        exerciseName: e.name,
        imageUrl: mainImage?.url,
        workSec,
      };
    });
    navigation.navigate('CircuitTimer', {
      name: name.trim() || 'Circuit',
      rounds,
      workSec,
      restSec,
      exercises,
    });
  };

  const renderExerciseRow = ({ item }: { item: Exercise }) => {
    const mainImage = item.images.find((i) => i.isMain) ?? item.images[0];
    const isSelected = selectedIds.has(item.id);
    return (
      <TouchableOpacity style={styles.resultRow} onPress={() => addExercise(item)} activeOpacity={0.7}>
        {mainImage ? (
          <Image source={{ uri: mainImage.url }} style={styles.resultThumb} resizeMode="cover" />
        ) : (
          <View style={[styles.resultThumb, styles.resultThumbPlaceholder]}>
            <Ionicons name="barbell-outline" size={18} color={colors.purple} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.resultName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.resultSubtitle} numberOfLines={1}>
            {item.categoryName}
          </Text>
        </View>
        <Ionicons
          name={isSelected ? 'checkmark-circle' : 'add-circle-outline'}
          size={24}
          color={isSelected ? colors.primary : colors.textTertiary}
        />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Build circuit</Text>
        <View style={styles.backBtn} />
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={renderExerciseRow}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <Text style={styles.label}>Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Circuit"
              placeholderTextColor={colors.textTertiary}
              style={styles.nameInput}
            />

            <View style={styles.stepperGroup}>
              <Stepper
                label="Rounds"
                value={rounds}
                suffix=""
                onDecrement={() => setRounds((v) => Math.max(MIN_ROUNDS, v - 1))}
                onIncrement={() => setRounds((v) => v + 1)}
              />
              <Stepper
                label="Work"
                value={workSec}
                suffix="s"
                onDecrement={() => setWorkSec((v) => Math.max(MIN_WORK_SEC, v - WORK_STEP))}
                onIncrement={() => setWorkSec((v) => v + WORK_STEP)}
              />
              <Stepper
                label="Rest"
                value={restSec}
                suffix="s"
                onDecrement={() => setRestSec((v) => Math.max(MIN_REST_SEC, v - REST_STEP))}
                onIncrement={() => setRestSec((v) => v + REST_STEP)}
              />
            </View>

            <Text style={styles.sectionHeading}>
              Exercises {selected.length > 0 ? `(${selected.length})` : ''}
            </Text>
            {selected.length === 0 ? (
              <Text style={styles.emptySelectedText}>Search below and tap an exercise to add it.</Text>
            ) : (
              <View style={styles.selectedList}>
                {selected.map((e) => (
                  <View key={e.id} style={styles.selectedRow}>
                    <Text style={styles.selectedName} numberOfLines={1}>
                      {e.name}
                    </Text>
                    <TouchableOpacity onPress={() => removeExercise(e.id)} hitSlop={8}>
                      <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.searchWrap}>
              <Ionicons name="search" size={18} color={colors.textTertiary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search exercises to add"
                placeholderTextColor={colors.textTertiary}
                style={styles.searchInput}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          query.trim() ? (
            <EmptyState icon="barbell-outline" title="No exercises found" subtitle="Try a different search." />
          ) : null
        }
      />

      <View style={styles.footer}>
        <Button title="Start circuit" fullWidth size="lg" disabled={!canStart} onPress={startCircuit} />
      </View>
    </SafeAreaView>
  );
}

function Stepper({
  label,
  value,
  suffix,
  onDecrement,
  onIncrement,
}: {
  label: string;
  value: number;
  suffix: string;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <TouchableOpacity style={styles.stepperBtn} onPress={onDecrement} hitSlop={6}>
          <Ionicons name="remove" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.stepperValue}>
          {value}
          {suffix}
        </Text>
        <TouchableOpacity style={styles.stepperBtn} onPress={onIncrement} hitSlop={6}>
          <Ionicons name="add" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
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
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    listContent: { padding: spacing.lg, paddingBottom: 120 },
    label: { ...typography.tiny, color: colors.textTertiary, textTransform: 'uppercase', marginBottom: spacing.xs },
    nameInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingVertical: 10,
      paddingHorizontal: spacing.md,
      color: colors.textPrimary,
      ...typography.bodyMedium,
      marginBottom: spacing.lg,
    },
    stepperGroup: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.lg,
    },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    stepperLabel: { ...typography.body, color: colors.textPrimary },
    stepperControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    stepperBtn: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceAlt,
    },
    stepperValue: { ...typography.bodyMedium, color: colors.textPrimary, minWidth: 36, textAlign: 'center' },
    sectionHeading: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
    emptySelectedText: { ...typography.small, color: colors.textSecondary, marginBottom: spacing.lg },
    selectedList: { marginBottom: spacing.lg },
    selectedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.xs,
      gap: spacing.sm,
    },
    selectedName: { ...typography.smallMedium, color: colors.textPrimary, flex: 1 },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.textPrimary },
    resultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.sm,
      gap: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    resultThumb: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt },
    resultThumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purpleLight },
    resultName: { ...typography.bodyMedium, color: colors.textPrimary },
    resultSubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
    footer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      padding: spacing.lg,
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  });
}
