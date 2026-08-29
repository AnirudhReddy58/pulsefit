import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { PersonalRecord } from '../../types';
import { getWorkoutSessions } from '../../storage/workoutRepo';
import { computePersonalRecords } from '../../utils/personalRecords';
import { useAppData } from '../../context/AppDataContext';
import { friendlyDateLabel } from '../../utils/dates';

export function PersonalRecordsScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion } = useAppData();
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const sessions = await getWorkoutSessions();
    const byExercise = computePersonalRecords(sessions);
    const sorted = Object.values(byExercise).sort((a, b) => a.exerciseName.localeCompare(b.exerciseName));
    setRecords(sorted);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Personal records</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!loading && records.length === 0 ? (
          <EmptyState
            icon="trophy-outline"
            title="No personal records yet"
            subtitle="Complete a set with weight during a workout to start tracking your PRs."
          />
        ) : (
          records.map((record) => (
            <Card key={record.exerciseId} style={styles.recordCard}>
              <View style={styles.recordHeader}>
                <Text style={styles.exerciseName}>{record.exerciseName}</Text>
                <Text style={styles.oneRepMax}>{record.estOneRepMaxKg} kg 1RM</Text>
              </View>
              <View style={styles.recordFooter}>
                <Text style={styles.recordDetail}>
                  {record.bestWeightKg > 0
                    ? `${record.bestWeightKg} kg × ${record.bestReps}`
                    : `${record.bestReps} reps`}
                </Text>
                <Text style={styles.recordDate}>{friendlyDateLabel(record.achievedDate)}</Text>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg },
    recordCard: { marginBottom: spacing.md },
    recordHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    exerciseName: { ...typography.bodyMedium, color: colors.textPrimary, flex: 1 },
    oneRepMax: { ...typography.smallMedium, color: colors.purple },
    recordFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    recordDetail: { ...typography.small, color: colors.textSecondary },
    recordDate: { ...typography.small, color: colors.textTertiary },
  });
}
